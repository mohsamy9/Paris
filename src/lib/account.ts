import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Ce qu'un utilisateur garde sur une enseigne. `t` : date de la dernière modification. */
export type Entry = { like?: boolean; state?: "teste" | "a-tester"; rating?: number; note?: string; t: number };
export type Entries = Record<string, Entry>;

/** code absent : compte encore uniquement sur cet appareil. */
type Account = { name: string; code?: string; entries: Entries };

export type AccountError = "bad-name" | "taken" | "bad-code" | "too-many" | "unavailable";
export type SyncState = "ok" | "pending" | "local";

const KEY = "samyinparis-compte";
export const NAME_RULE = /^[\p{L}\p{N}_.-]{3,20}$/u;

function read(): Account | null {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return a && typeof a.name === "string" && a.entries ? a : null;
  } catch {
    return null;
  }
}

type Reply = { name: string; code?: string; entries: Entries; likes?: Likes };

/** Nombre de likes par enseigne, tous comptes confondus. */
export type Likes = Record<string, number>;
/** mine : mes likes déjà compris dans `total`, pour afficher les suivants sans attendre le serveur. */
type Public = { total: Likes; mine: string[] };
const likedIn = (entries: Entries) => Object.keys(entries).filter((id) => entries[id].like);

async function call(body: object, keepalive = false): Promise<Reply> {
  let res: Response;
  let data: Reply & { error?: AccountError };
  try {
    res = await fetch("/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive,
    });
    data = await res.json();
  } catch {
    throw "unavailable" satisfies AccountError;
  }
  if (!res.ok) throw data.error ?? "unavailable";
  return data;
}

const merge = (a: Entries, b: Entries) => {
  const out = { ...a };
  for (const [id, e] of Object.entries(b)) if (!out[id] || e.t > out[id].t) out[id] = e;
  return out;
};

export function useAccount() {
  const [account, setAccount] = useState<Account | null>(read);
  const [sync, setSync] = useState<SyncState>(() => (read()?.code ? "pending" : "local"));
  /** Pseudo pris par quelqu'un d'autre avant que le compte local soit enregistré en ligne */
  const [conflict, setConflict] = useState(false);
  const ref = useRef(account);
  const dirty = useRef(false);

  const [pub, setPub] = useState<Public>({ total: {}, mine: [] });

  const likes = useMemo(() => {
    const out = { ...pub.total };
    const now = likedIn(account?.entries ?? {});
    for (const id of now) if (!pub.mine.includes(id)) out[id] = (out[id] ?? 0) + 1;
    for (const id of pub.mine) if (!now.includes(id)) out[id] = Math.max(0, (out[id] ?? 0) - 1);
    return out;
  }, [pub, account]);

  /** Réponse d'un compte : ses propres likes y sont comptés. */
  const receive = useCallback((r: Reply) => {
    if (r.likes) setPub({ total: r.likes, mine: likedIn(r.entries) });
  }, []);

  /** Sans compte en ligne : les totaux publics seuls. */
  const loadLikes = useCallback(async () => {
    try {
      const res = await fetch("/api/account");
      if (!res.ok) return;
      const { likes: total } = (await res.json()) as { likes?: Likes };
      const a = ref.current;
      if (total) setPub({ total, mine: a?.code ? likedIn(a.entries) : [] });
    } catch {
      /* hors ligne : on garde les derniers totaux */
    }
  }, []);

  const store = useCallback((a: Account | null) => {
    ref.current = a;
    setAccount(a);
    if (a) localStorage.setItem(KEY, JSON.stringify(a));
    else localStorage.removeItem(KEY);
  }, []);

  /** Envoie nos changements et récupère ceux des autres appareils. */
  const push = useCallback(async () => {
    const a = ref.current;
    if (!a) return loadLikes();
    dirty.current = false;
    try {
      const r = a.code
        ? await call({ action: "sync", name: a.name, code: a.code, entries: a.entries })
        : await call({ action: "create", name: a.name, entries: a.entries });
      const now = ref.current;
      if (!now || now.name !== a.name) return;
      store({ name: r.name, code: a.code ?? r.code, entries: merge(r.entries, now.entries) });
      receive(r);
      setConflict(false);
      setSync(dirty.current ? "pending" : "ok");
    } catch (e) {
      dirty.current = true;
      setConflict(e === "taken" && !a.code);
      setSync(a.code ? "pending" : "local");
      await loadLikes();
    }
  }, [store, receive, loadLikes]);

  // Au lancement et au retour sur l'appli
  useEffect(() => {
    push();
    const onVisible = () => {
      const a = ref.current;
      if (document.visibilityState === "visible") push();
      else if (a?.code && dirty.current) {
        // L'appli passe en arrière-plan : on envoie sans attendre
        call({ action: "sync", name: a.name, code: a.code, entries: a.entries }, JSON.stringify(a).length < 60_000).catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", push);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", push);
    };
  }, [push]);

  const timer = useRef<number | undefined>(undefined);
  const update = useCallback(
    (brand: string, patch: Partial<Omit<Entry, "t">>) => {
      const a = ref.current;
      if (!a) return;
      const entry: Entry = { ...a.entries[brand], ...patch, t: Date.now() };
      store({ ...a, entries: { ...a.entries, [brand]: entry } });
      dirty.current = true;
      if (a.code) setSync("pending");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(push, 900);
    },
    [push, store],
  );

  /** Crée le compte ; si le service est injoignable, il vit sur l'appareil et s'enregistrera plus tard. */
  const create = useCallback(
    async (name: string): Promise<AccountError | null> => {
      const entries = ref.current?.entries ?? {};
      try {
        const r = await call({ action: "create", name, entries });
        store({ name: r.name, code: r.code, entries });
        receive(r);
        setSync("ok");
      } catch (e) {
        if (e !== "unavailable") return e as AccountError;
        store({ name, entries });
        setSync("local");
      }
      setConflict(false);
      return null;
    },
    [store, receive],
  );

  const login = useCallback(
    async (name: string, code: string): Promise<AccountError | null> => {
      try {
        const r = await call({ action: "sync", name, code });
        store({ name: r.name, code: code.toUpperCase().replace(/[^A-Z0-9]/g, ""), entries: r.entries });
        receive(r);
        setSync("ok");
        return null;
      } catch (e) {
        return e as AccountError;
      }
    },
    [store, receive],
  );

  const logout = useCallback(() => {
    window.clearTimeout(timer.current);
    // Déconnecté, mes likes restent dans le total
    setPub((p) => ({ ...p, mine: [] }));
    store(null);
    setSync("local");
    setConflict(false);
  }, [store]);

  const remove = useCallback(async (): Promise<AccountError | null> => {
    const a = ref.current;
    try {
      if (a?.code) await call({ action: "delete", name: a.name, code: a.code });
      // Compte supprimé : ses likes disparaissent du total
      setPub((p) => {
        const total = { ...p.total };
        for (const id of p.mine) total[id] = Math.max(0, (total[id] ?? 0) - 1);
        return { total, mine: [] };
      });
      logout();
      return null;
    } catch (e) {
      return e as AccountError;
    }
  }, [logout]);

  return { account, likes, sync, conflict, update, create, login, logout, remove };
}

export type AccountApi = ReturnType<typeof useAccount>;
