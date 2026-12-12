import { forwardRef } from "react";
import { Bookmark, Search, X } from "lucide-react";
import type { Category } from "../data/types";
import { CATEGORIES, HalalIcon, MENUS } from "../lib/categories";
import { ARR_NAMES } from "../lib/arrondissements";
import { arrShort } from "../lib/utils";

export type Menu = keyof typeof MENUS;

export type Filters = {
  query: string;
  halal: boolean;
  cats: Set<Category>;
  menus: Set<Menu>;
  prices: Set<1 | 2 | 3>;
  toTryOnly: boolean;
};

export const emptyFilters = (): Filters => ({
  query: "",
  halal: false,
  cats: new Set(),
  menus: new Set(),
  prices: new Set(),
  toTryOnly: false,
});

export const hasActiveFilters = (f: Filters) =>
  f.query.trim() !== "" || f.halal || f.cats.size > 0 || f.menus.size > 0 || f.prices.size > 0 || f.toTryOnly;

export function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

type Props = {
  filters: Filters;
  setFilters: (f: Filters) => void;
  counts: { halal: number; cats: Record<Category, number>; menus: Record<Menu, number> };
  focusArr: number | null;
  onClearArr: () => void;
  onSearchFocus: () => void;
  onLogo: () => void;
  wide: boolean;
};

export const TopBar = forwardRef<HTMLInputElement, Props>(function TopBar(
  { filters, setFilters, counts, focusArr, onClearArr, onSearchFocus, onLogo, wide },
  inputRef,
) {
  const chip =
    "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold shadow-[var(--shadow-chip)] transition-[background-color,color,transform] active:scale-95";
  const idle = "bg-white text-[var(--ink)] hover:bg-[var(--azzurro-soft)]";
  const on = "bg-[var(--azzurro)] text-white";
  const n = (k: number, active: boolean) =>
    k > 0 && <span className={active ? "opacity-75" : "text-[var(--ink-3)]"}>{k}</span>;

  return (
    <div className="pointer-events-none flex flex-col gap-2.5">
      <div className="glass pointer-events-auto flex h-[54px] items-center gap-2.5 rounded-[18px] pr-2 pl-2">
        <button
          type="button"
          onClick={onLogo}
          aria-label="Accueil Samy in Paris"
          title="Accueil"
          className="flex shrink-0 items-center gap-2.5 rounded-[12px] transition-transform active:scale-95"
        >
          <img
            src="/logo-96.png"
            alt=""
            width={38}
            height={38}
            className="size-[38px] rounded-[12px] object-cover shadow-[0_2px_6px_rgb(27_29_115/0.3)] ring-2 ring-white"
          />
          {wide && (
            <span className="font-display text-[19px] leading-none font-extrabold tracking-[-0.03em] whitespace-nowrap text-[var(--ink)]">
              Samy in Paris
            </span>
          )}
        </button>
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
            className={`${chip} bg-[var(--nero)] text-white`}
            aria-label={`Retirer le filtre ${arrShort(focusArr)} arrondissement`}
          >
            {arrShort(focusArr)} {ARR_NAMES[focusArr]}
            <X size={14} strokeWidth={3} aria-hidden />
          </button>
        )}

        <button
          type="button"
          aria-pressed={filters.halal}
          onClick={() => setFilters({ ...filters, halal: !filters.halal })}
          className={`${chip} ${filters.halal ? "bg-[var(--nero)] text-white" : idle}`}
          title="Adresses dont on connaît la certification halal"
        >
          <span className="flex size-[18px] items-center justify-center rounded-full bg-[var(--gold)] text-[var(--nero)]">
            <HalalIcon size={12} strokeWidth={2.8} aria-hidden />
          </span>
          Halal certifié
          {n(counts.halal, filters.halal)}
        </button>

        {(Object.keys(CATEGORIES) as Category[]).map((c) => {
          const active = filters.cats.has(c);
          const Icon = CATEGORIES[c].icon;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters({ ...filters, cats: toggle(filters.cats, c) })}
              className={`${chip} ${active ? on : idle}`}
            >
              <Icon size={15} strokeWidth={2.4} style={active ? undefined : { color: CATEGORIES[c].color }} aria-hidden />
              {CATEGORIES[c].label}
              {n(counts.cats[c], active)}
            </button>
          );
        })}

        {(Object.keys(MENUS) as Menu[]).map((m) => {
          const active = filters.menus.has(m);
          const Icon = MENUS[m].icon;
          return (
            <button
              key={m}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters({ ...filters, menus: toggle(filters.menus, m) })}
              className={`${chip} ${active ? on : idle}`}
            >
              <Icon size={15} strokeWidth={2.4} aria-hidden />
              {MENUS[m].label}
              {n(counts.menus[m], active)}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={filters.toTryOnly}
          onClick={() => setFilters({ ...filters, toTryOnly: !filters.toTryOnly })}
          className={`${chip} ${filters.toTryOnly ? on : idle}`}
        >
          <Bookmark size={15} strokeWidth={2.4} aria-hidden />À tester
        </button>
      </div>
    </div>
  );
});
