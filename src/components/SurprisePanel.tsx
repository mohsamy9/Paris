import { Bookmark, CakeSlice, Dices, UtensilsCrossed } from "lucide-react";
import type { Category, Cuisine, Place } from "../data/types";
import { CATEGORIES, CUISINES, HalalIcon, isHalalCertified, taste, type Taste } from "../lib/categories";
import type { Entries } from "../lib/account";
import { onePerBrand } from "../lib/utils";
import { toggle } from "./TopBar";

export type SurpriseFilters = { taste: Taste | null; cats: Set<Category>; cuisines: Set<Cuisine>; halal: boolean; todo: boolean };
export const noSurpriseFilters = (): SurpriseFilters => ({ taste: null, cats: new Set(), cuisines: new Set(), halal: false, todo: false });

export const surprisePool = (places: Place[], f: SurpriseFilters, entries: Entries) =>
  places.filter(
    (p) =>
      (!f.taste || taste(p) === f.taste) &&
      (f.cats.size === 0 || f.cats.has(p.category)) &&
      (f.cuisines.size === 0 || f.cuisines.has(p.cuisine)) &&
      (!f.halal || isHalalCertified(p)) &&
      (!f.todo || entries[p.brand]?.state === "a-tester"),
  );

type Props = {
  places: Place[];
  entries: Entries;
  filters: SurpriseFilters;
  setFilters: (f: SurpriseFilters) => void;
  onGo: () => void;
};

export function SurprisePanel({ places, entries, filters: f, setFilters, onGo }: Props) {
  // On ne propose que ce qui existe pour le goût choisi
  const inTaste = places.filter((p) => !f.taste || taste(p) === f.taste);
  const cats = (Object.keys(CATEGORIES) as Category[]).filter((c) => inTaste.some((p) => p.category === c));
  const cuisines = (Object.keys(CUISINES) as Cuisine[]).filter((c) => c !== "sucre" && inTaste.some((p) => p.cuisine === c));
  const n = onePerBrand(surprisePool(places, f, entries)).length;
  const free = !f.taste && !f.cats.size && !f.cuisines.size && !f.halal && !f.todo;
  const hasTodo = Object.values(entries).some((e) => e.state === "a-tester");

  const chip = (on: boolean) =>
    `flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-[background-color,transform] active:scale-95 ${
      on ? "bg-[var(--azzurro)] text-white" : "bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-chip)]"
    }`;

  return (
    <div>
      <div className="space-y-4 px-4 pb-4">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Salé ou sucré">
          {(
            [
              ["sale", "Salé", UtensilsCrossed],
              ["sucre", "Sucré", CakeSlice],
            ] as const
          ).map(([id, label, Icon]) => {
            const on = f.taste === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilters({ ...f, taste: on ? null : id, cats: new Set(), cuisines: new Set() })}
                className={`flex h-[68px] items-center justify-center gap-2.5 rounded-2xl text-[17px] font-extrabold transition-[background-color,transform] active:scale-[0.97] ${
                  on ? "bg-[var(--azzurro)] text-white" : "bg-[var(--surface)] shadow-[var(--shadow-chip)]"
                }`}
              >
                <Icon size={22} strokeWidth={2.3} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>

        <Group label="Type d’endroit">
          {cats.map((c) => {
            const Icon = CATEGORIES[c].icon;
            return (
              <button key={c} type="button" aria-pressed={f.cats.has(c)} onClick={() => setFilters({ ...f, cats: toggle(f.cats, c) })} className={chip(f.cats.has(c))}>
                <Icon size={15} strokeWidth={2.4} aria-hidden />
                {CATEGORIES[c].label}
              </button>
            );
          })}
        </Group>

        {f.taste === "sale" && (
          <Group label="Cuisine">
            {cuisines.map((c) => (
              <button key={c} type="button" aria-pressed={f.cuisines.has(c)} onClick={() => setFilters({ ...f, cuisines: toggle(f.cuisines, c) })} className={chip(f.cuisines.has(c))}>
                {CUISINES[c].label}
              </button>
            ))}
          </Group>
        )}

        <Group label="Et aussi">
          <button type="button" aria-pressed={f.halal} onClick={() => setFilters({ ...f, halal: !f.halal })} className={chip(f.halal)}>
            <HalalIcon size={15} strokeWidth={2.4} aria-hidden />
            Halal certifié
          </button>
          {(hasTodo || f.todo) && (
            <button type="button" aria-pressed={f.todo} onClick={() => setFilters({ ...f, todo: !f.todo })} className={chip(f.todo)}>
              <Bookmark size={15} strokeWidth={2.4} aria-hidden />
              Dans mes « à tester »
            </button>
          )}
        </Group>
      </div>

      <div className="sticky bottom-0 flex gap-2 border-t border-[var(--hairline)] bg-[var(--glass)] px-4 py-3 backdrop-blur-xl">
        {!free && (
          <button type="button" onClick={() => setFilters(noSurpriseFilters())} className="h-12 rounded-xl bg-[var(--fill)] px-4 text-[14px] font-bold">
            Effacer
          </button>
        )}
        <button
          type="button"
          disabled={n === 0}
          onClick={onGo}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--surprise)] text-[15px] font-extrabold text-[var(--on-surprise)] transition-transform active:scale-[0.98] disabled:opacity-45"
        >
          <Dices size={19} strokeWidth={2.4} aria-hidden />
          {n === 0 ? "Aucune adresse" : free ? "Surprise sans filtre" : `Surprise parmi ${n}`}
        </button>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-[13px] font-bold text-[var(--ink-2)]">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
