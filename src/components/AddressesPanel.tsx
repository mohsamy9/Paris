import { useMemo, useState } from "react";
import { Bookmark, Star } from "lucide-react";
import type { Place } from "../data/types";
import { cuisineLabel } from "../lib/categories";
import type { LatLng } from "../lib/geo";
import { arrLabel, distance, formatDistance, onePerBrand, priceLabel } from "../lib/utils";
import { PlaceCover } from "./PlaceCover";
import { toggle, type Filters, type StatusFilter } from "./TopBar";

type Sort = "pourtoi" | "proches" | "prix";

type Props = {
  places: Place[];
  /** Une seule ligne par enseigne, avec son nombre d'adresses */
  grouped: boolean;
  /** Résultats sans le filtre testé / à tester, pour les compteurs */
  allForCounts: Place[];
  filters: Filters;
  setFilters: (f: Filters) => void;
  me: LatLng | null;
  onSelect: (id: string) => void;
  onAskLocation: () => void;
  showShelf: boolean;
  empty: React.ReactNode;
};

const score = (p: Place) => (p.rating ?? 0) * 10 + (p.status === "teste" ? 1 : 0);

export function AddressesPanel({ places, grouped, allForCounts, filters, setFilters, me, onSelect, onAskLocation, showShelf, empty }: Props) {
  const [sort, setSort] = useState<Sort>("pourtoi");

  const sorted = useMemo(() => {
    // Regroupée, une enseigne est représentée par sa boutique la plus proche si on connaît la position
    const byDistance = me ? [...places].sort((a, b) => distance(me, a) - distance(me, b)) : places;
    const list = grouped ? onePerBrand(byDistance) : [...places];
    if (sort === "proches" && me) list.sort((a, b) => distance(me, a) - distance(me, b));
    else if (sort === "prix") list.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, "fr"));
    else list.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, "fr"));
    return list;
  }, [places, grouped, sort, me]);

  const nBranches = (p: Place) => (grouped ? places.filter((x) => x.brand === p.brand).length : 1);
  const favorites = onePerBrand(places).filter((p) => (p.rating ?? 0) >= 4);
  const nTested = allForCounts.filter((p) => p.status === "teste").length;
  const nToTry = allForCounts.length - nTested;

  const tabs: [StatusFilter, string, number][] = [
    ["all", "Toutes", allForCounts.length],
    ["teste", "Testées", nTested],
    ["a-tester", "À tester", nToTry],
  ];

  const pill = (on: boolean) =>
    `h-8 shrink-0 rounded-full px-3 text-[13px] font-bold transition-colors ${
      on ? "bg-[var(--contrast)] text-[var(--on-contrast)]" : "bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-chip)]"
    }`;

  return (
    <div className="pb-4">
      {/* Testées / à tester : le cœur du carnet */}
      <div className="mx-4 grid grid-cols-3 gap-1 rounded-2xl bg-[var(--fill)] p-1" role="radiogroup" aria-label="Statut">
        {tabs.map(([k, label, n]) => {
          const on = filters.status === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setFilters({ ...filters, status: k })}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-[14px] font-bold transition-colors ${
                on ? "bg-[var(--azzurro)] text-white shadow-sm" : "text-[var(--ink-2)]"
              }`}
            >
              {label}
              <span className={`text-[12px] ${on ? "text-white/70" : "text-[var(--ink-3)]"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {/* Tri et budget sur une ligne qui défile */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 pt-3 pb-3" role="group" aria-label="Trier et filtrer">
        {(
          [
            ["pourtoi", "Pour toi"],
            ["proches", "Les plus proches"],
            ["prix", "Les moins chers"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            aria-pressed={sort === k}
            onClick={() => {
              setSort(k);
              if (k === "proches" && !me) onAskLocation();
            }}
            className={pill(sort === k)}
          >
            {label}
          </button>
        ))}
        <span className="mx-1 w-px shrink-0 self-stretch bg-[var(--hairline)]" aria-hidden />
        {([1, 2, 3] as const).map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={filters.prices.has(p)}
            aria-label={`Budget ${priceLabel(p)}`}
            onClick={() => setFilters({ ...filters, prices: toggle(filters.prices, p) })}
            className={pill(filters.prices.has(p))}
          >
            {priceLabel(p)}
          </button>
        ))}
      </div>

      {places.length === 0 ? (
        <div className="px-6 pt-2 pb-6 text-center">{empty}</div>
      ) : (
        <>
          {showShelf && favorites.length > 0 && (
            <section className="pb-2" aria-label="Coups de cœur">
              <h3 className="font-display px-4 pb-2 text-[17px] font-extrabold tracking-[-0.02em]">Coups de cœur</h3>
              <ul className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto px-4 pb-2">
                {favorites.map((p) => (
                  <li key={p.id} className="snap-start">
                    <button type="button" onClick={() => onSelect(p.id)} className="w-[150px] text-left">
                      <PlaceCover place={p} className="h-[104px] w-full rounded-[18px] shadow-[var(--shadow-card)]" />
                      <span className="mt-1.5 block truncate text-[14.5px] font-bold">{p.name}</span>
                      <span className="block truncate text-[12.5px] text-[var(--ink-2)]">
                        {cuisineLabel(p)}, {arrLabel(p.arrondissement)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ul className="space-y-2 px-3" aria-label="Adresses">
            {sorted.map((p) => (
              <li key={p.id}>
                <Row place={p} branchCount={nBranches(p)} me={me} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

type RowProps = { place: Place; branchCount?: number; me: LatLng | null; onSelect: (id: string) => void };

export function Row({ place: p, branchCount = 1, me, onSelect }: RowProps) {
  const m = me ? distance(me, p) : null;
  return (
    <button
      type="button"
      onClick={() => onSelect(p.id)}
      className="flex w-full items-center gap-3 rounded-[18px] bg-[var(--surface)] p-2 pr-3 text-left shadow-[var(--shadow-card)] transition-transform active:scale-[0.98]"
    >
      <PlaceCover place={p} size="sm" className="size-[60px] shrink-0 rounded-[14px]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15.5px] leading-tight font-bold">{p.name}</span>
        <span className="mt-0.5 block truncate text-[13px] text-[var(--ink-2)]">{p.specialty}</span>
        <span className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-2)]">
          <span className="truncate">
            {cuisineLabel(p)}, {branchCount > 1 ? `${branchCount} adresses` : arrLabel(p.arrondissement)}
          </span>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1 text-right tabular-nums">
        {m !== null ? (
          <span className="text-[14px] font-bold">{formatDistance(m)}</span>
        ) : p.status === "a-tester" ? (
          <span className="flex items-center gap-1 rounded-full bg-[var(--azzurro-soft)] px-2 py-0.5 text-[11.5px] font-bold text-[var(--azzurro-text)]">
            <Bookmark size={11} className="fill-current" aria-hidden />À tester
          </span>
        ) : p.rating ? (
          <span className="flex items-center gap-0.5 text-[13px] font-bold">
            <Star size={13} className="fill-[var(--gold)] text-[var(--gold)]" aria-hidden />
            {p.rating}
          </span>
        ) : (
          <span className="rounded-full bg-[var(--fill)] px-2 py-0.5 text-[11.5px] font-bold text-[var(--ink-2)]">Testée</span>
        )}
        {m === null && <span className="text-[12.5px] font-bold text-[var(--ink-2)]">{priceLabel(p.price)}</span>}
      </span>
    </button>
  );
}
