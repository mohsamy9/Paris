import { forwardRef } from "react";
import { CakeSlice, ChevronDown, Moon, Search, Sun, UserRound, UtensilsCrossed, X } from "lucide-react";
import type { Theme } from "../lib/theme";
import type { Category, Cuisine } from "../data/types";
import { CATEGORIES, CUISINES, HalalIcon, TASTES, type Taste } from "../lib/categories";
import { ARR_NAMES } from "../lib/arrondissements";
import { arrShort } from "../lib/utils";
import { ScrollRow } from "./ScrollRow";

/** Carnet personnel de l'utilisateur connecté */
export type StatusFilter = "all" | "fav" | "teste" | "a-tester";

export type Filters = {
  query: string;
  halal: boolean;
  taste: Taste | null;
  cats: Set<Category>;
  cuisines: Set<Cuisine>;
  prices: Set<1 | 2 | 3>;
  status: StatusFilter;
};

export const emptyFilters = (): Filters => ({
  query: "",
  halal: false,
  taste: null,
  cats: new Set(),
  cuisines: new Set(),
  prices: new Set(),
  status: "all",
});

export const hasActiveFilters = (f: Filters) =>
  f.query.trim() !== "" || f.halal || f.taste !== null || f.cats.size > 0 || f.cuisines.size > 0 || f.prices.size > 0 || f.status !== "all";

export function toggle<T>(set: Set<T>, v: T) {
  const next = new Set(set);
  if (next.has(v)) next.delete(v);
  else next.add(v);
  return next;
}

type Props = {
  filters: Filters;
  setFilters: (f: Filters) => void;
  counts: { halal: number; tastes: Record<Taste, number>; cats: Record<Category, number> };
  cuisineOpen: boolean;
  onCuisine: () => void;
  focusArr: number | null;
  onClearArr: () => void;
  onSearchFocus: () => void;
  onLogo: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** Pseudo de l'utilisateur connecté */
  userName: string | null;
  onAccount: () => void;
  wide: boolean;
};

export const TopBar = forwardRef<HTMLInputElement, Props>(function TopBar(
  { filters, setFilters, counts, cuisineOpen, onCuisine, focusArr, onClearArr, onSearchFocus, onLogo, theme, onToggleTheme, userName, onAccount, wide },
  inputRef,
) {
  const chip =
    "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold shadow-[var(--shadow-chip)] transition-[background-color,color,transform] active:scale-95";
  const idle = "bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)]";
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
            className="size-[38px] rounded-[12px] object-cover shadow-[var(--shadow-card)] ring-2 ring-white"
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
            placeholder="Chercher"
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
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === "dark" ? "Passer en thème clair" : "Passer en thème sombre"}
          title={theme === "dark" ? "Thème clair" : "Thème sombre"}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[var(--ink-2)] transition-colors hover:bg-[var(--fill)] hover:text-[var(--ink)]"
        >
          {theme === "dark" ? <Sun size={18} strokeWidth={2.2} aria-hidden /> : <Moon size={18} strokeWidth={2.2} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={onAccount}
          aria-label={userName ? `Mon compte, ${userName}` : "Créer un compte ou me connecter"}
          title={userName ?? "Mon compte"}
          className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold transition-transform active:scale-95 ${
            userName ? "bg-[var(--azzurro)] text-white" : "bg-[var(--fill)] text-[var(--ink)]"
          }`}
        >
          {userName ? [...userName][0].toUpperCase() : <UserRound size={18} strokeWidth={2.3} aria-hidden />}
        </button>
      </div>

      <ScrollRow label="Filtres" className="pointer-events-auto -mx-3" rowClassName="gap-2 px-3 pb-2" arrowClassName="top-0.5">
        {focusArr !== null && (
          <button
            type="button"
            onClick={onClearArr}
            className={`${chip} bg-[var(--contrast)] text-[var(--on-contrast)]`}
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
          className={`${chip} ${filters.halal ? "bg-[var(--contrast)] text-[var(--on-contrast)]" : idle}`}
          title="Adresses dont on connaît la certification halal"
        >
          <span className="flex size-[18px] items-center justify-center rounded-full bg-[var(--gold)] text-[var(--nero)]">
            <HalalIcon size={12} strokeWidth={2.8} aria-hidden />
          </span>
          Halal certifié
          {n(counts.halal, filters.halal)}
        </button>

        {(Object.keys(TASTES) as Taste[]).map((t) => {
          const active = filters.taste === t;
          const Icon = t === "sale" ? UtensilsCrossed : CakeSlice;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={active}
              onClick={() => setFilters({ ...filters, taste: active ? null : t })}
              className={`${chip} ${active ? on : idle}`}
            >
              <Icon size={15} strokeWidth={2.4} className={active ? undefined : "text-[var(--azzurro-text)]"} aria-hidden />
              {TASTES[t]}
              {n(counts.tastes[t], active)}
            </button>
          );
        })}

        <button
          type="button"
          aria-expanded={cuisineOpen}
          onClick={onCuisine}
          className={`${chip} ${filters.cuisines.size ? on : idle}`}
        >
          {filters.cuisines.size === 1
            ? CUISINES[[...filters.cuisines][0]].label
            : filters.cuisines.size > 1
              ? `${filters.cuisines.size} cuisines`
              : "Cuisine"}
          <ChevronDown size={15} strokeWidth={2.6} className={`transition-transform ${cuisineOpen ? "rotate-180" : ""}`} aria-hidden />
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
              <Icon size={15} strokeWidth={2.4} className={active ? undefined : "text-[var(--azzurro-text)]"} aria-hidden />
              {CATEGORIES[c].label}
              {n(counts.cats[c], active)}
            </button>
          );
        })}

      </ScrollRow>
    </div>
  );
});
