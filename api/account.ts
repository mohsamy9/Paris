/// <reference types="node" />
import { createHash, randomInt, timingSafeEqual } from "node:crypto";

/**
 * Comptes : un pseudo unique, et un code secret créé par le serveur pour se reconnecter.
 * Stockage Redis (Upstash) : seules l'empreinte du code et les préférences sont gardées.
 */
type Entry = { like?: boolean; state?: "teste" | "a-tester"; rating?: number; note?: string; t: number };
type Entries = Record<string, Entry>;
type User = { name: string; hash: string; entries: Entries };

const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis<T>(...command: (string | number)[]): Promise<T> {
  const res = await fetch(URL_!, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  const body = (await res.json()) as { result: T; error?: string };
  if (!res.ok || body.error) throw new Error(body.error ?? `Redis ${res.status}`);
  return body.result;
}

const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

// « Élodie » et « elodie » sont le même pseudo
const userKey = (name: string) => `user:${name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase()}`;
const NAME = /^[\p{L}\p{N}_.-]{3,20}$/u;

// Sans 0/O ni 1/I/L : facile à recopier
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const cleanCode = (c: unknown) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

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

async function tooMany(req: Request, what: string, max: number) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "?";
  const k = `rate:${what}:${sha(ip).slice(0, 16)}`;
  const n = await redis<number>("INCR", k);
  if (n === 1) await redis("EXPIRE", k, 3600);
  return n > max;
}

export async function POST(req: Request): Promise<Response> {
  if (!URL_ || !TOKEN) return reply(503, { error: "unavailable" });
  try {
    const text = await req.text();
    if (text.length > 800_000) return reply(413, { error: "too-big" });
    let body: { action?: string; name?: unknown; code?: unknown; entries?: unknown };
    try {
      body = JSON.parse(text) ?? {};
    } catch {
      return reply(400, { error: "bad-request" });
    }
    const name = String(body.name ?? "").trim().normalize("NFC");
    if (!NAME.test(name)) return reply(400, { error: "bad-name" });
    const key = userKey(name);

    if (body.action === "create") {
      if (await tooMany(req, "create", 15)) return reply(429, { error: "too-many" });
      const code = newCode();
      const user: User = { name, hash: sha(code), entries: sanitize(body.entries) };
      const ok = await redis<string | null>("SET", key, JSON.stringify(user), "NX");
      return ok ? reply(201, { name, code, entries: user.entries }) : reply(409, { error: "taken" });
    }

    const raw = await redis<string | null>("GET", key);
    const user = raw ? (JSON.parse(raw) as User) : null;
    const given = Buffer.from(sha(cleanCode(body.code)));
    if (!user || !timingSafeEqual(given, Buffer.from(user.hash))) {
      if (await tooMany(req, "login", 60)) return reply(429, { error: "too-many" });
      return reply(401, { error: "bad-code" });
    }

    if (body.action === "sync") {
      const entries = merge(user.entries, sanitize(body.entries));
      // XX : ne recrée pas un compte supprimé entre-temps
      if (body.entries) await redis("SET", key, JSON.stringify({ ...user, entries }), "XX");
      return reply(200, { name: user.name, entries });
    }
    if (body.action === "delete") {
      await redis("DEL", key);
      return reply(200, { ok: true });
    }
    return reply(400, { error: "bad-request" });
  } catch (e) {
    console.error(e);
    return reply(503, { error: "unavailable" });
  }
}
