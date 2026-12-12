import { forwardRef } from "react";
import { Bookmark, Search, X } from "lucide-react";
import type { Diet } from "../data/types";
import { DIETS } from "../lib/diet";
import { ARR_NAMES } from "../lib/arrondissements";
import { arrLabel, priceLabel } from "../lib/utils";

export type Filters = {
  query: string;
  diets: Set<Diet>;
  prices: Set<1 | 2 | 3>;
  toTryOnly: boolean;
};

export const emptyFilters = (): Filters => ({
  query: "",
  diets: new Set(),
  prices: new Set(),
  toTryOnly: false,
});

export const hasActiveFilters = (f: Filters) =>
  f.query.trim() !== "" || f.diets.size > 0 || f.prices.size > 0 || f.toTryOnly;

function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

type Props = {
  filters: Filters;
  setFilters: (f: Filters) => void;
  counts: Record<Diet, number>;
  focusArr: number | null;
  onClearArr: () => void;
  onSearchFocus: () => void;
  wide: boolean;
};

export const TopBar = forwardRef<HTMLInputElement, Props>(function TopBar(
  { filters, setFilters, counts, focusArr, onClearArr, onSearchFocus, wide },
  inputRef,
) {
  const chip =
    "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold shadow-[0_2px_8px_-2px_rgb(70_30_70/0.2)] transition-[background-color,color,transform] active:scale-95";
  const idle = "bg-white text-[var(--ink)] hover:bg-[#fff5f8]";
  const on = "bg-[var(--ink)] text-white";

  return (
    <div className="pointer-events-none flex flex-col gap-2.5">
      <div className="glass pointer-events-auto flex h-[52px] items-center gap-2.5 rounded-[18px] pr-2 pl-2">
        <img
          src="/logo-96.png"
          alt={wide ? "" : "Samy in Paris"}
          width={38}
          height={38}
          className="size-[38px] shrink-0 rounded-[12px] object-cover shadow-[0_2px_6px_rgb(70_30_70/0.25)] ring-2 ring-white"
        />
        {wide && (
          <span className="font-display text-[19px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-[var(--ink)]">
            Samy in Paris
          </span>
        )}
        <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl bg-[var(--fill)] px-2.5 text-[var(--ink-2)]">
          <Search size={17} strokeWidth={2.4} aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            onFocus={onSearchFocus}
            placeholder={wide ? "Resto, cuisine, quartier" : "Un resto, une cuisine, un quartier"}
            aria-label="Rechercher une adresse"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-2)] [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.query && (
            <button
              type="button"
              onClick={() => setFilters({ ...filters, query: "" })}
              aria-label="Effacer la recherche"
              className="flex size-5 items-center justify-center rounded-full bg-[var(--ink-3)] text-white"
            >
              <X size={12} strokeWidth={3} aria-hidden />
            </button>
          )}
        </label>
      </div>

      <div className="no-scrollbar pointer-events-auto -mx-3 flex gap-2 overflow-x-auto px-3 pb-2" role="group" aria-label="Filtres">
        {focusArr !== null && (
          <button
            type="button"
            onClick={onClearArr}
            className={`${chip} bg-[var(--accent)] text-white`}
            aria-label={`Retirer le filtre ${arrLabel(focusArr)}`}
          >
            {focusArr === 1 ? "1er" : `${focusArr}e`} {ARR_NAMES[focusArr]}
            <X size={14} strokeWidth={3} aria-hidden />
          </button>
        )}
        {(Object.keys(DIETS) as Diet[]).map((d) => {
          const active = filters.diets.has(d);
          const Icon = DIETS[d].icon;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters({ ...filters, diets: toggle(filters.diets, d) })}
              className={`${chip} ${active ? "text-white" : idle}`}
              style={active ? { background: DIETS[d].cssVar } : undefined}
            >
              <Icon size={15} strokeWidth={2.5} style={active ? undefined : { color: DIETS[d].cssVar }} aria-hidden />
              {DIETS[d].label}
              {counts[d] > 0 && <span className={active ? "opacity-80" : "text-[var(--ink-3)]"}>{counts[d]}</span>}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={filters.toTryOnly}
          onClick={() => setFilters({ ...filters, toTryOnly: !filters.toTryOnly })}
          className={`${chip} ${filters.toTryOnly ? on : idle}`}
        >
          <Bookmark size={15} strokeWidth={2.5} aria-hidden />À tester
        </button>
        {([1, 2, 3] as const).map((p) => {
          const active = filters.prices.has(p);
          return (
            <button
              key={p}
              type="button"
              aria-pressed={active}
              aria-label={`Budget ${priceLabel(p)}`}
              onClick={() => setFilters({ ...filters, prices: toggle(filters.prices, p) })}
              className={`${chip} ${active ? on : idle}`}
            >
              {priceLabel(p)}
            </button>
          );
        })}
      </div>
    </div>
  );
});
