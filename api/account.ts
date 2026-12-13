/// <reference types="node" />
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Comptes : un pseudo unique, et un code choisi par la personne pour se reconnecter.
 * Stockage Redis (Upstash) : seules l'empreinte du code et les préférences sont gardées.
 */
type Entry = { like?: boolean; state?: "teste" | "a-tester"; rating?: number; note?: string; t: number };
type Entries = Record<string, Entry>;
/** liked : enseignes de ce compte déjà comptées dans les likes publics */
type User = { name: string; hash: string; entries: Entries; liked?: string[] };

const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

type Command = (string | number)[];

async function redis<T>(...command: Command): Promise<T> {
  const res = await fetch(URL_!, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  const body = (await res.json()) as { result: T; error?: string };
  if (!res.ok || body.error) throw new Error(body.error ?? `Redis ${res.status}`);
  return body.result;
}

/** Plusieurs commandes en un seul aller-retour. */
async function pipeline(commands: Command[]): Promise<number[]> {
  if (!commands.length) return [];
  const res = await fetch(`${URL_!.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const body = (await res.json()) as { result?: number; error?: string }[];
  return body.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result ?? 0;
  });
}

/*
 * Likes publics : seul le total par enseigne sort d'ici, jamais les pseudos.
 * `likes:<enseigne>` (ensemble de comptes) garantit un like par compte ; `likes` garde les totaux.
 */
async function countLikes(key: string, user: Pick<User, "entries" | "liked">, after: string[]) {
  const counted = user.liked ?? [];
  // Un like enregistré mais pas encore noté comme compté doit aussi pouvoir être retiré
  const before = [...new Set([...counted, ...likedIn(user.entries)])];
  const changes = [
    ...after.filter((b) => !counted.includes(b)).map((b) => ["SADD", b, 1] as const),
    ...before.filter((b) => !after.includes(b)).map((b) => ["SREM", b, -1] as const),
  ];
  const done = await pipeline(changes.map(([cmd, b]) => [cmd, `likes:${b}`, key]));
  await pipeline(changes.filter((_, i) => done[i] === 1).map(([, b, n]) => ["HINCRBY", "likes", b, n]));
}

async function readLikes(): Promise<Record<string, number>> {
  const flat = (await redis<string[] | null>("HGETALL", "likes")) ?? [];
  const out: Record<string, number> = {};
  for (let i = 0; i < flat.length; i += 2) if (Number(flat[i + 1]) > 0) out[flat[i]] = Number(flat[i + 1]);
  return out;
}

const likedIn = (entries: Entries) => Object.keys(entries).filter((id) => entries[id].like);

const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

// « Élodie » et « elodie » sont le même pseudo
const userKey = (name: string) => `user:${name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}`;
const NAME = /^[\p{L}\p{N}_.-]{3,20}$/u;

// Sans 0/O ni 1/I/L : facile à recopier
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
/** Majuscules, accents, espaces et tirets ne comptent pas. */
const cleanCode = (c: unknown) => String(c ?? "").slice(0, 100).normalize("NFD").toUpperCase().replace(/[^A-Z0-9]/g, "");

const COMMON = /^(0?1234567?8?9?0?|987654321?0?|ABC123|123ABC|ABCDEFG?H?|AZERTY(UIOP)?|QWERTY(UIOP)?|PASSWORD|MOTDEPASSE|SAMYINPARIS|DOUDOU|LOULOU|SOLEIL|BONJOUR|JETAIME|CHOCOLAT)\d{0,4}$/;
/** Trop court, trop courant, répétitif ou tiré du pseudo. */
function isWeak(code: string, name: string) {
  const c = cleanCode(code);
  const n = cleanCode(name);
  return c.length < 6 || c.length > 40 || new Set(c).size < 3 || COMMON.test(c) || (n.length >= 3 && c.replace(n, "").length < 4);
}

// Un code choisi est plus devinable qu'un code tiré au sort : empreinte lente et salée
const slow = (code: string, salt: string) => scryptSync(cleanCode(code), salt, 32).toString("hex");
function hashCode(code: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${slow(code, salt)}`;
}
function matches(code: unknown, stored: string) {
  const [kind, salt, hash] = stored.split(":");
  // Les premiers comptes ont un code tiré au sort, gardé en SHA-256
  const [given, wanted] = kind === "scrypt" ? [slow(String(code ?? ""), salt), hash] : [sha(cleanCode(code)), stored];
  return timingSafeEqual(Buffer.from(given), Buffer.from(wanted));
}

/** Ne garde que ce qu'on connaît, aux bonnes tailles. */
function sanitize(raw: unknown): Entries {
  const out: Entries = Object.create(null);
  if (!raw || typeof raw !== "object") return out;
  for (const [id, v] of Object.entries(raw).slice(0, 500)) {
    if (!/^[a-z0-9-]{1,80}$/.test(id) || !v || typeof v !== "object") continue;
    const e = v as Partial<Entry>;
    const clean: Entry = { t: Math.min(Number(e.t) || 0, Date.now() + 60_000) };
    if (e.like === true) clean.like = true;
    if (e.state === "teste" || e.state === "a-tester") clean.state = e.state;
    if (Number.isInteger(e.rating) && e.rating! >= 1 && e.rating! <= 10) clean.rating = e.rating;
    if (typeof e.note === "string" && e.note) clean.note = e.note.slice(0, 1000);
    out[id] = clean;
  }
  return out;
}

/** Deux appareils : pour chaque adresse, la modification la plus récente gagne. */
function merge(a: Entries, b: Entries): Entries {
  const out: Entries = { ...a };
  for (const [id, e] of Object.entries(b)) if (!out[id] || e.t >= out[id].t) out[id] = e;
  return out;
}

const ipOf = (req: Request) => req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";

async function tooMany(who: string, what: string, max: number) {
  const k = `rate:${what}:${sha(who).slice(0, 16)}`;
  const n = await redis<number>("INCR", k);
  if (n === 1) await redis("EXPIRE", k, 3600);
  return n > max;
}

/** Les likes de tout le monde, sans compte. */
export async function GET(): Promise<Response> {
  if (!URL_ || !TOKEN) return reply(503, { error: "unavailable" });
  try {
    return Response.json({ likes: await readLikes() }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=5" } });
  } catch (e) {
    console.error(e);
    return reply(503, { error: "unavailable" });
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!URL_ || !TOKEN) return reply(503, { error: "unavailable" });
  try {
    const text = await req.text();
    if (text.length > 800_000) return reply(413, { error: "too-big" });
    let body: { action?: string; name?: unknown; code?: unknown; next?: unknown; entries?: unknown };
    try {
      body = JSON.parse(text) ?? {};
    } catch {
      return reply(400, { error: "bad-request" });
    }
    const name = String(body.name ?? "").trim().normalize("NFC");
    if (!NAME.test(name)) return reply(400, { error: "bad-name" });
    const key = userKey(name);

    if (body.action === "create") {
      if (await tooMany(ipOf(req), "create", 15)) return reply(429, { error: "too-many" });
      // Sans code : ancienne version de l'appli encore ouverte, on en tire un au sort
      const code = body.code === undefined ? newCode() : String(body.code).trim();
      if (isWeak(code, name)) return reply(400, { error: "weak-code" });
      const user: User = { name, hash: hashCode(code), entries: sanitize(body.entries) };
      const ok = await redis<string | null>("SET", key, JSON.stringify(user), "NX");
      if (!ok) return reply(409, { error: "taken" });
      // Le compte existe déjà : un raté ici sera rattrapé à la prochaine synchro, `liked` n'étant pas encore noté
      const likes = await countLikes(key, user, likedIn(user.entries)).then(readLikes).catch(() => undefined);
      return reply(201, { name, code, entries: user.entries, likes });
    }

    // L'essai est compté avant la vérification : au-delà de la limite, même le bon code est refusé
    const ip = ipOf(req);
    const blocked = await Promise.all([tooMany(ip, "login", 30), tooMany(key, "login-name", 100)]);
    if (blocked.includes(true)) return reply(429, { error: "too-many" });

    const raw = await redis<string | null>("GET", key);
    const user = raw ? (JSON.parse(raw) as User) : null;
    if (!user || !matches(body.code, user.hash)) return reply(401, { error: "bad-code" });
    // Bon code : l'essai ne compte pas
    await pipeline([["login", ip], ["login-name", key]].map(([what, who]) => ["DECR", `rate:${what}:${sha(who).slice(0, 16)}`]));

    if (body.action === "sync") {
      const entries = merge(user.entries, sanitize(body.entries));
      // XX : ne recrée pas un compte supprimé entre-temps
      if (body.entries) {
        const liked = likedIn(entries);
        await countLikes(key, user, liked);
        await redis("SET", key, JSON.stringify({ ...user, entries, liked }), "XX");
      }
      return reply(200, { name: user.name, entries, likes: await readLikes() });
    }
    if (body.action === "code") {
      const next = String(body.next ?? "").trim();
      if (isWeak(next, name)) return reply(400, { error: "weak-code" });
      await redis("SET", key, JSON.stringify({ ...user, hash: hashCode(next) }), "XX");
      return reply(200, { name: user.name, code: next, entries: user.entries });
    }
    if (body.action === "delete") {
      await countLikes(key, user, []);
      await redis("DEL", key);
      return reply(200, { ok: true });
    }
    return reply(400, { error: "bad-request" });
  } catch (e) {
    console.error(e);
    return reply(503, { error: "unavailable" });
  }
}
