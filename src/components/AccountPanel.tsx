import { useState, type FormEvent } from "react";
import { Bookmark, Check, Cloud, CloudOff, Copy, Heart, Loader2 } from "lucide-react";
import { NAME_RULE, type AccountApi, type AccountError, type Entries } from "../lib/account";
import type { StatusFilter } from "./TopBar";

const ERRORS: Record<AccountError, string> = {
  "bad-name": "3 à 20 caractères : lettres, chiffres, point, tiret ou tiret bas, sans espace.",
  taken: "Ce pseudo est déjà pris. Essaie une variante.",
  "bad-code": "Pseudo ou code incorrect.",
  "weak-code": "Code trop simple : au moins 6 lettres ou chiffres, sans ton pseudo ni une suite comme 123456.",
  "too-many": "Trop d’essais. Réessaie dans une heure.",
  unavailable: "Service injoignable pour l’instant. Réessaie plus tard.",
};

const primary = "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--azzurro)] text-[15px] font-bold text-white hover:brightness-110 disabled:opacity-50";
const codeInput = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false, maxLength: 40, "aria-label": "Code de connexion" } as const;
const field = "h-12 w-full rounded-xl bg-[var(--fill)] px-3.5 text-[16px] font-semibold text-[var(--ink)] placeholder:font-normal placeholder:text-[var(--ink-2)]";

type Props = { api: AccountApi; onReady: () => void; onStatus: (s: StatusFilter) => void };

export function AccountPanel({ api, onReady, onStatus }: Props) {
  return api.account && !api.conflict ? <Profile api={api} onStatus={onStatus} /> : <SignIn api={api} onReady={onReady} />;
}

function SignIn({ api, onReady }: Pick<Props, "api" | "onReady">) {
  const [mode, setMode] = useState<"create" | "login">("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState(api.account?.wanted ?? "");
  const [error, setError] = useState<AccountError | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!NAME_RULE.test(n)) return setError("bad-name");
    setBusy(true);
    const err = mode === "create" ? await api.create(n, code) : await api.login(n, code);
    setBusy(false);
    setError(err);
    if (!err) onReady();
  };

  return (
    <form onSubmit={submit} className="space-y-3 px-4 pb-5">
      <p className="text-[14.5px] leading-snug text-[var(--ink-2)]">
        {api.conflict
          ? `Le pseudo « ${api.account?.name} » a été pris entre-temps. Choisis-en un autre : tes notes sont conservées.`
          : mode === "create"
            ? "Choisis un pseudo et un code. Ton compte garde tes favoris, tes adresses testées ou à tester, et tes notes."
            : "Code oublié ? Il est affiché dans ton profil, sur un appareil où tu es encore connecté."}
      </p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ton pseudo"
        aria-label="Pseudo"
        aria-invalid={error === "bad-name" || error === "taken"}
        autoCapitalize="none"
        autoComplete="username"
        autoCorrect="off"
        spellCheck={false}
        maxLength={20}
        className={field}
      />
      <input
        {...codeInput}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder={mode === "create" ? "Choisis ton code" : "Ton code"}
        aria-invalid={error === "weak-code" || error === "bad-code"}
        autoComplete={mode === "create" ? "new-password" : "current-password"}
        className={field}
      />
      {mode === "create" && <CodeHint />}
      {error && (
        <p role="alert" className="rounded-xl bg-[var(--gold-soft)] px-3 py-2 text-[13.5px] font-semibold text-[var(--gold-text)]">
          {ERRORS[error]}
        </p>
      )}
      <button type="submit" disabled={busy || !name.trim() || !code.trim()} className={primary}>
        {busy && <Loader2 size={17} className="animate-spin" aria-hidden />}
        {mode === "create" ? "Créer mon compte" : "Me connecter"}
      </button>
      {!api.conflict && (
        <button
          type="button"
          onClick={() => {
            setMode(mode === "create" ? "login" : "create");
            setError(null);
          }}
          className="h-10 w-full text-[14px] font-bold text-[var(--azzurro-text)]"
        >
          {mode === "create" ? "J’ai déjà un compte" : "Créer un nouveau compte"}
        </button>
      )}
    </form>
  );
}

function CodeHint() {
  return (
    <p className="text-[13px] leading-snug text-[var(--ink-2)]">
      Au moins 6 lettres ou chiffres. Note-le bien : sans lui, le compte est perdu. N’utilise pas le mot de passe d’un autre site.
    </p>
  );
}

/** Nouveau code, ou code à retaper quand il a été changé sur un autre appareil. */
function CodeForm({ label, isNew, onSubmit, onCancel }: { label: string; isNew?: boolean; onSubmit: (code: string) => Promise<AccountError | null>; onCancel?: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<AccountError | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-2.5 space-y-2.5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const err = await onSubmit(code);
        setBusy(false);
        setError(err);
      }}
    >
      <input
        {...codeInput}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder={isNew ? "Ton nouveau code" : "Ton code"}
        aria-invalid={!!error}
        autoComplete={isNew ? "new-password" : "current-password"}
        className={field}
      />
      {isNew && <CodeHint />}
      {error && <p role="alert" className="text-[13.5px] font-semibold text-[var(--gold-text)]">{ERRORS[error]}</p>}
      <button type="submit" disabled={busy || !code.trim()} className={primary}>
        {busy && <Loader2 size={17} className="animate-spin" aria-hidden />}
        {label}
      </button>
      {onCancel && <button type="button" onClick={onCancel} className="h-10 w-full text-[14px] font-bold text-[var(--ink-2)]">Annuler</button>}
    </form>
  );
}

function Profile({ api, onStatus }: Pick<Props, "api" | "onStatus">) {
  const { account, sync } = api;
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [ask, setAsk] = useState<"logout" | "delete" | null>(null);
  const [error, setError] = useState<AccountError | null>(null);
  if (!account) return null;
  // Les premiers codes, tirés au sort, se lisent mieux par groupes de quatre
  const code = account.code && /^[A-Z2-9]{12}$/.test(account.code) ? account.code.replace(/(.{4})(?=.)/g, "$1-") : account.code;

  return (
    <div className="space-y-3 px-4 pb-5">
      <MyTiles entries={account.entries} onStatus={onStatus} />

      {api.expired ? (
        <section className="rounded-2xl bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)]">
          <h3 className="text-[14.5px] font-bold">Retape ton code</h3>
          <p className="mt-0.5 text-[13px] leading-snug text-[var(--ink-2)]">
            Il n’est plus reconnu, sans doute changé sur un autre appareil. Tes notes d’ici sont conservées.
          </p>
          <CodeForm label="Me reconnecter" onSubmit={(c) => api.login(account.name, c)} />
        </section>
      ) : code ? (
        <section className="rounded-2xl bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)]">
          <h3 className="text-[14.5px] font-bold">Ton code de connexion</h3>
          <p className="mt-0.5 text-[13px] leading-snug text-[var(--ink-2)]">
            Garde-le : avec ton pseudo, il te reconnecte sur un autre appareil. Sans lui, le compte est perdu.
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-xl bg-[var(--fill)] px-3 py-2.5 text-center text-[16px] font-bold tracking-wide select-all">{code}</code>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(`Samy in Paris\nPseudo : ${account.name}\nCode : ${code}`);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1800);
              }}
              className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-[var(--fill)] px-3 text-[13.5px] font-bold"
            >
              {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
              {copied ? "Copié" : "Copier"}
            </button>
          </div>
          {editing ? (
            <CodeForm
              label="Enregistrer ce code"
              isNew
              onCancel={() => setEditing(false)}
              onSubmit={async (c) => {
                const err = await api.changeCode(c);
                if (!err) setEditing(false);
                return err;
              }}
            />
          ) : (
            <button type="button" onClick={() => setEditing(true)} className="mt-1.5 h-10 text-[14px] font-bold text-[var(--azzurro-text)]">
              Choisir un autre code
            </button>
          )}
        </section>
      ) : null}

      <p className="flex items-start gap-2 text-[13px] leading-snug text-[var(--ink-2)]" role="status">
        {sync === "local" ? <CloudOff size={16} className="mt-px shrink-0" aria-hidden /> : <Cloud size={16} className="mt-px shrink-0" aria-hidden />}
        {sync === "ok"
          ? "Tout est enregistré. Tes notes ne sont visibles que par toi."
          : sync === "pending"
            ? "Enregistré sur cet appareil, envoi en attente."
            : "Enregistré sur cet appareil seulement. Ton pseudo sera réservé dès que le service en ligne répondra."}
      </p>

      {ask ? (
        <div className="rounded-2xl bg-[var(--gold-soft)] p-3.5 text-[13.5px] leading-snug">
          <p className="font-bold text-[var(--gold-text)]">{ask === "delete" ? "Supprimer ton compte ?" : "Te déconnecter ?"}</p>
          <p className="mt-0.5 text-[var(--ink-2)]">
            {ask === "delete"
              ? "Ton pseudo, tes favoris et tes notes seront effacés définitivement."
              : sync === "ok"
                ? "Il te faudra ton pseudo et ton code pour revenir."
                : "Certaines notes ne sont que sur cet appareil : elles seront perdues."}
          </p>
          {error && <p role="alert" className="mt-1.5 font-semibold">{ERRORS[error]}</p>}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAsk(null)} className="h-10 rounded-xl bg-[var(--surface)] font-bold">
              Annuler
            </button>
            <button
              type="button"
              onClick={async () => (ask === "delete" ? setError(await api.remove()) : api.logout())}
              className="h-10 rounded-xl bg-[var(--contrast)] font-bold text-[var(--on-contrast)]"
            >
              {ask === "delete" ? "Supprimer" : "Me déconnecter"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-between text-[13.5px] font-bold text-[var(--ink-2)]">
          <button type="button" onClick={() => setAsk("logout")} className="h-10">Me déconnecter</button>
          <button type="button" onClick={() => setAsk("delete")} className="h-10">Supprimer mon compte</button>
        </div>
      )}
    </div>
  );
}

/** Favoris, testées, à tester : raccourcis vers la liste filtrée. */
export function MyTiles({ entries, onStatus }: { entries: Entries; onStatus: (s: StatusFilter) => void }) {
  const list = Object.values(entries);
  const tiles = [
    { id: "fav", label: "favori", n: list.filter((e) => e.like).length, icon: Heart, bg: "var(--like)", ink: "white" },
    { id: "teste", label: "testée", n: list.filter((e) => e.state === "teste").length, icon: Check, bg: "var(--azzurro)", ink: "white" },
    { id: "a-tester", label: "à tester", n: list.filter((e) => e.state === "a-tester").length, icon: Bookmark, bg: "var(--todo)", ink: "white" },
  ] as const;
  return (
    <div className="grid grid-cols-3 gap-2">
      {tiles.map(({ id, label, n, icon: Icon, bg, ink }) => (
        <button
          key={id}
          type="button"
          onClick={() => onStatus(id)}
          className="flex flex-col items-start gap-2 rounded-2xl bg-[var(--surface)] p-3 text-left shadow-[var(--shadow-card)] transition-transform active:scale-[0.98]"
        >
          <span className="flex size-8 items-center justify-center rounded-[10px]" style={{ background: bg, color: ink }}>
            <Icon size={16} strokeWidth={2.8} className={id === "teste" ? undefined : "fill-current"} aria-hidden />
          </span>
          <span>
            <span className="font-display block text-[21px] leading-none font-extrabold tabular-nums">{n}</span>
            <span className="mt-0.5 block text-[12.5px] font-semibold text-[var(--ink-2)]">{n > 1 && id !== "a-tester" ? `${label}s` : label}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
