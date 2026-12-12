import { Check } from "lucide-react";
import type { Cuisine } from "../data/types";
import { CUISINES } from "../lib/categories";
import { toggle, type Filters } from "./TopBar";

type Props = {
  filters: Filters;
  setFilters: (f: Filters) => void;
  counts: Record<Cuisine, number>;
  resultCount: number;
  onDone: () => void;
};

export function CuisinePicker({ filters, setFilters, counts, resultCount, onDone }: Props) {
  const keys = (Object.keys(CUISINES) as Cuisine[]).sort((a, b) => (counts[b] > 0 ? 1 : 0) - (counts[a] > 0 ? 1 : 0));
  return (
    <div className="flex min-h-0 flex-col">
      <ul className="grid grid-cols-2 gap-2 px-4 pb-3">
        {keys.map((k) => {
          const on = filters.cuisines.has(k);
          const n = counts[k];
          return (
            <li key={k}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => setFilters({ ...filters, cuisines: toggle(filters.cuisines, k) })}
                className={`relative flex h-full min-h-[64px] w-full flex-col items-start justify-center rounded-2xl px-3 py-2 text-left transition-[background-color,transform] active:scale-[0.97] ${
                  on ? "bg-[var(--azzurro)] text-white" : n ? "bg-[var(--surface)] shadow-[var(--shadow-chip)]" : "bg-[var(--fill)]"
                }`}
              >
                <span className={`pr-6 text-[14.5px] leading-tight font-bold ${!on && !n ? "text-[var(--ink-2)]" : ""}`}>
                  {CUISINES[k].label}
                </span>
                <span className={`mt-0.5 line-clamp-1 text-[12px] ${on ? "text-white/75" : "text-[var(--ink-2)]"}`}>
                  {CUISINES[k].hint}
                </span>
                <span
                  className={`absolute top-2 right-2 flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${
                    on ? "bg-[var(--gold)] text-[var(--nero)]" : n ? "bg-[var(--azzurro-soft)] text-[var(--azzurro-text)]" : "text-[var(--ink-3)]"
                  }`}
                >
                  {on ? <Check size={12} strokeWidth={3.5} aria-hidden /> : n}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-0 flex gap-2 border-t border-[var(--hairline)] bg-[var(--glass)] px-4 py-3 backdrop-blur-xl">
        <button
          type="button"
          disabled={filters.cuisines.size === 0}
          onClick={() => setFilters({ ...filters, cuisines: new Set() })}
          className="h-11 rounded-xl bg-[var(--fill)] px-4 text-[14px] font-bold disabled:opacity-40"
        >
          Effacer
        </button>
        <button
          type="button"
          onClick={onDone}
          className="h-11 flex-1 rounded-xl bg-[var(--contrast)] text-[14px] font-bold text-[var(--on-contrast)]"
        >
          {resultCount === 0 ? "Aucune adresse" : `Voir ${resultCount} adresse${resultCount > 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}
