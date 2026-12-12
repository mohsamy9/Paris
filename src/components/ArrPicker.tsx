import { ARR_NAMES } from "../lib/arrondissements";

type Props = {
  counts: Record<number, number>;
  focus: number | null;
  onPick: (n: number | null) => void;
};

export function ArrPicker({ counts, focus, onPick }: Props) {
  return (
    <div className="px-3 pb-4">
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => {
          const on = focus === n;
          const c = counts[n] ?? 0;
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? null : n)}
              className={`relative flex h-[66px] flex-col items-start justify-between rounded-2xl p-2 text-left transition-[background-color,transform] active:scale-95 ${
                on
                  ? "bg-[var(--accent)] text-white shadow-[0_6px_16px_-6px_rgb(240_56_107/0.8)]"
                  : c > 0
                    ? "bg-[var(--accent-soft)] text-[var(--ink)] hover:brightness-[0.98]"
                    : "bg-[var(--fill)] text-[var(--ink-2)] hover:bg-[var(--fill-strong)]"
              }`}
            >
              <span className="font-display text-[20px] leading-none font-extrabold tracking-[-0.03em]">
                {n === 1 ? "1er" : `${n}e`}
              </span>
              <span className={`w-full truncate text-[11px] font-semibold ${on ? "text-white/85" : "text-[var(--ink-2)]"}`}>
                {ARR_NAMES[n]}
              </span>
              {c > 0 && (
                <span
                  className={`absolute top-1.5 right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold ${
                    on ? "bg-white text-[var(--accent-ink)]" : "bg-[var(--accent)] text-white"
                  }`}
                  aria-label={`${c} adresse${c > 1 ? "s" : ""}`}
                >
                  {c}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {focus !== null && (
        <button
          type="button"
          onClick={() => onPick(null)}
          className="mt-3 h-10 w-full rounded-2xl bg-[var(--fill)] text-[14px] font-bold text-[var(--ink)] hover:bg-[var(--fill-strong)]"
        >
          Revenir à tout Paris
        </button>
      )}
    </div>
  );
}
