import { forwardRef } from "react";
import { Bookmark, Search, X } from "lucide-react";
import type { Diet, Place } from "../data/types";
import { DIETS, dietInfo } from "../lib/diet";
import { arrLabel, distance, formatDistance, priceLabel } from "../lib/utils";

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

/* ---------- En-tête : recherche + filtres ---------- */

type HeaderProps = {
  filters: Filters;
  setFilters: (f: Filters) => void;
  counts: Record<Diet, number>;
  onSearchFocus?: () => void;
  showBrand: boolean;
  total: number;
};

function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

export const BrowseHeader = forwardRef<HTMLInputElement, HeaderProps>(function BrowseHeader(
  { filters, setFilters, counts, onSearchFocus, showBrand, total },
  inputRef,
) {
  const chip =
    "flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors";
  const idle = "bg-[var(--fill)] text-[var(--ink)] hover:bg-[var(--fill-strong)]";

  return (
    <div className="px-4 pb-3">
      {showBrand && (
        <div className="flex items-baseline justify-between pt-4 pb-3">
          <h1 className="font-display text-[26px] leading-none font-extrabold tracking-[-0.02em]">
            samyparis
          </h1>
          <span className="text-[13px] text-[var(--ink-2)]">
            {total} adresse{total > 1 ? "s" : ""} à Paris
          </span>
        </div>
      )}

      <label className="flex h-10 items-center gap-2 rounded-[10px] bg-[var(--fill)] px-2.5 text-[var(--ink-2)]">
        <Search size={17} aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={filters.query}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          onFocus={onSearchFocus}
          placeholder="Restaurant, cuisine, quartier"
          aria-label="Rechercher une adresse"
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[var(--ink)] outline-none placeholder:text-[var(--ink-2)] [&::-webkit-search-cancel-button]:hidden"
        />
        {filters.query && (
          <button
            type="button"
            onClick={() => setFilters({ ...filters, query: "" })}
            aria-label="Effacer la recherche"
            className="flex size-5 items-center justify-center rounded-full bg-[var(--ink-3)] text-[var(--glass-solid)]"
          >
            <X size={12} strokeWidth={3} aria-hidden />
          </button>
        )}
      </label>

      <div
        className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4"
        role="group"
        aria-label="Filtres"
      >
        {(Object.keys(DIETS) as Diet[]).map((d) => {
          const on = filters.diets.has(d);
          const Icon = DIETS[d].icon;
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              onClick={() => setFilters({ ...filters, diets: toggle(filters.diets, d) })}
              className={`${chip} ${on ? "text-white" : idle}`}
              style={on ? { background: DIETS[d].cssVar } : undefined}
            >
              <Icon size={14} strokeWidth={2.4} style={on ? undefined : { color: DIETS[d].cssVar }} aria-hidden />
              {DIETS[d].label}
              <span className={on ? "opacity-80" : "text-[var(--ink-2)]"}>{counts[d]}</span>
            </button>
          );
        })}

        <span className="mx-0.5 w-px shrink-0 self-stretch bg-[var(--hairline)]" aria-hidden />

        <button
          type="button"
          aria-pressed={filters.toTryOnly}
          onClick={() => setFilters({ ...filters, toTryOnly: !filters.toTryOnly })}
          className={`${chip} ${filters.toTryOnly ? "bg-[var(--ink)] text-[var(--glass-solid)]" : idle}`}
        >
          <Bookmark size={14} strokeWidth={2.4} aria-hidden />À tester
        </button>

        {([1, 2, 3] as const).map((p) => {
          const on = filters.prices.has(p);
          return (
            <button
              key={p}
              type="button"
              aria-pressed={on}
              aria-label={`Budget ${priceLabel(p)}`}
              onClick={() => setFilters({ ...filters, prices: toggle(filters.prices, p) })}
              className={`${chip} ${on ? "bg-[var(--ink)] text-[var(--glass-solid)]" : idle}`}
            >
              {priceLabel(p)}
            </button>
          );
        })}
      </div>
    </div>
  );
});

/* ---------- Liste ---------- */

type ListProps = {
  places: Place[];
  userLoc: { lat: number; lng: number } | null;
  onSelect: (id: string) => void;
  onClearFilters: () => void;
  filtered: boolean;
};

export function BrowseList({ places, userLoc, onSelect, onClearFilters, filtered }: ListProps) {
  if (places.length === 0) {
    return (
      <div className="px-6 py-10 text-center">
        <p className="text-[15px] font-semibold">Aucune adresse ne correspond</p>
        <p className="mt-1 text-[14px] text-[var(--ink-2)]">
          {filtered ? "Retire un filtre ou change ta recherche." : "Ajoute des adresses dans places.ts."}
        </p>
        {filtered && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-4 h-9 rounded-full bg-[var(--fill)] px-4 text-[14px] font-semibold text-[var(--me)] hover:bg-[var(--fill-strong)]"
          >
            Effacer les filtres
          </button>
        )}
      </div>
    );
  }

  return (
    <ul className="pb-3" aria-label="Adresses">
      {places.map((p, i) => {
        const d = dietInfo(p);
        const Icon = d.icon;
        return (
          <li key={p.id}>
            {i > 0 && <div className="ml-[68px] h-px bg-[var(--hairline)]" />}
            <button
              type="button"
              onClick={() => onSelect(p.id)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[var(--fill)] active:bg-[var(--fill-strong)]"
            >
              <span
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
                style={{ background: d.cssVar }}
              >
                <Icon size={17} strokeWidth={2.3} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[15px] font-semibold">{p.name}</span>
                  {p.status === "a-tester" && (
                    <Bookmark size={12} className="shrink-0 fill-current text-[var(--ink-2)]" aria-label="À tester" />
                  )}
                </span>
                <span className="block truncate text-[13px] text-[var(--ink-2)]">
                  {p.cuisine}, {arrLabel(p.arrondissement)}
                </span>
              </span>
              <span className="shrink-0 text-right text-[13px] text-[var(--ink-2)] tabular-nums">
                <span className="block">{priceLabel(p.price)}</span>
                {userLoc && <span className="block">{formatDistance(distance(userLoc, p))}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
