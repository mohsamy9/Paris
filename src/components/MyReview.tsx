import { Bookmark, Check, Heart } from "lucide-react";
import type { Entry } from "../lib/account";
import { likesLabel } from "../lib/utils";

type Props = {
  entry: Entry | undefined;
  /** Likes de tous les utilisateurs, le mien compris */
  likes: number;
  onChange: (patch: Partial<Omit<Entry, "t">>) => void;
};

/** Le carnet de l'utilisateur sur une adresse : favori, testé / à tester, note sur 10 et mot personnel. */
export function MyReview({ entry, likes, onChange }: Props) {
  const tested = entry?.state === "teste";
  const todo = entry?.state === "a-tester";
  const btn = (on: boolean) =>
    `flex h-11 items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-bold transition-[background-color,transform] active:scale-95 ${
      on ? "text-white" : "bg-[var(--fill)] text-[var(--ink)] hover:bg-[var(--fill-strong)]"
    }`;

  return (
    <section className="rounded-[18px] bg-[var(--surface)] p-2 shadow-[var(--shadow-card)]" aria-label="Mon carnet">
      <div className="grid grid-cols-3 gap-1.5">
        <button type="button" aria-pressed={!!entry?.like} onClick={() => onChange({ like: !entry?.like })} className={btn(!!entry?.like)} style={entry?.like ? { background: "var(--like)" } : undefined}>
          <Heart size={16} strokeWidth={2.5} className={entry?.like ? "fill-current" : undefined} aria-hidden />
          Favori
        </button>
        <button type="button" aria-pressed={tested} onClick={() => onChange({ state: tested ? undefined : "teste" })} className={btn(tested)} style={tested ? { background: "var(--azzurro)" } : undefined}>
          <Check size={16} strokeWidth={3} aria-hidden />
          Testé
        </button>
        <button type="button" aria-pressed={todo} onClick={() => onChange({ state: todo ? undefined : "a-tester" })} className={btn(todo)} style={todo ? { background: "var(--todo)" } : undefined}>
          <Bookmark size={15} strokeWidth={2.5} className={todo ? "fill-current" : undefined} aria-hidden />
          À tester
        </button>
      </div>

      {likes > 0 && (
        <p className="flex items-center gap-1.5 px-1.5 pt-2.5 pb-1 text-[13.5px] font-bold tabular-nums">
          <Heart size={14} className="fill-[var(--like)] text-[var(--like)]" aria-hidden />
          {likesLabel(likes)}
        </p>
      )}

      {tested && (
        <div className="px-1.5 pt-3 pb-1.5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[14.5px] font-bold">Ton avis</h3>
            <span className="text-[13px] font-semibold text-[var(--ink-2)] tabular-nums">{entry?.rating ? `${entry.rating}/10` : "Ta note sur 10"}</span>
          </div>
          <div className="mt-2 grid grid-cols-10 gap-1" role="group" aria-label="Ta note sur 10">
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
              const on = n <= (entry?.rating ?? 0);
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} sur 10`}
                  aria-pressed={entry?.rating === n}
                  onClick={() => onChange({ rating: entry?.rating === n ? undefined : n })}
                  className={`h-10 rounded-lg text-[13.5px] font-bold tabular-nums transition-colors ${on ? "bg-[var(--azzurro)] text-white" : "bg-[var(--fill)] text-[var(--ink-2)]"}`}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <textarea
            value={entry?.note ?? ""}
            onChange={(e) => onChange({ note: e.target.value })}
            maxLength={1000}
            rows={3}
            placeholder="Ce que tu as pris, ce que tu en as pensé…"
            aria-label="Ton avis écrit, visible par toi seul"
            className="mt-2 block w-full resize-none rounded-xl bg-[var(--fill)] px-3 py-2.5 text-[16px] leading-snug text-[var(--ink)] placeholder:text-[var(--ink-2)]"
          />
        </div>
      )}
    </section>
  );
}
