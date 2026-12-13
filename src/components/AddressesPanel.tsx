import { useMemo, useState } from "react";
import { Bookmark, Check, Heart } from "lucide-react";
import type { Place } from "../data/types";
import { cuisineLabel } from "../lib/categories";
import type { Entries, Entry, Likes } from "../lib/account";
import type { LatLng } from "../lib/geo";
import { arrLabel, distance, formatDistance, likesLabel, onePerBrand, priceLabel } from "../lib/utils";
import { PlaceCover } from "./PlaceCover";
import { ScrollRow } from "./ScrollRow";
import { toggle, type Filters, type StatusFilter } from "./TopBar";

type Sort = "pourtoi" | "likes" | "proches" | "prix";

type Props = {
  places: Place[];
  /** Une seule ligne par enseigne, avec son nombre d'adresses */
  grouped: boolean;
  entries: Entries;
  likes: Likes;
  /** Résultats sans le filtre du carnet, pour les compteurs */
  allForCounts: Place[];
  filters: Filters;
  onStatus: (s: StatusFilter) => void;
  setFilters: (f: Filters) => void;
  me: LatLng | null;
  onSelect: (id: string) => void;
  onAskLocation: () => void;
  showShelf: boolean;
  empty: React.ReactNode;
};

/** L'adresse correspond-elle à l'onglet du carnet ? */
export const inStatus = (e: Entry | undefined, s: StatusFilter) => (s === "all" ? true : s === "fav" ? !!e?.like : e?.state === s);

export function AddressesPanel({ places, grouped, entries, likes, allForCounts, filters, onStatus, setFilters, me, onSelect, onAskLocation, showShelf, empty }: Props) {
  const [sort, setSort] = useState<Sort>("pourtoi");

  const sorted = useMemo(() => {
    // Regroupée, une enseigne est représentée par sa boutique la plus proche si on connaît la position
    const byDistance = me ? [...places].sort((a, b) => distance(me, a) - distance(me, b)) : places;
    const list = grouped ? onePerBrand(byDistance) : [...places];
    if (sort === "proches" && me) list.sort((a, b) => distance(me, a) - distance(me, b));
    else if (sort === "likes") list.sort((a, b) => (likes[b.brand] ?? 0) - (likes[a.brand] ?? 0) || (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name, "fr"));
    else if (sort === "prix") list.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, "fr"));
    else list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name, "fr"));
    return list;
  }, [places, grouped, sort, me, likes]);

  const nBranches = (p: Place) => (grouped ? places.filter((x) => x.brand === p.brand).length : 1);
  const favorites = onePerBrand(places).filter((p) => (p.rating ?? 0) >= 8);
  const count = (s: StatusFilter) => allForCounts.filter((p) => inStatus(entries[p.brand], s)).length;

  const tabs: [StatusFilter, string, number][] = [
    ["all", "Toutes", allForCounts.length],
    ["fav", "Favoris", count("fav")],
    ["teste", "Testées", count("teste")],
    ["a-tester", "À tester", count("a-tester")],
  ];

  const pill = (on: boolean) =>
    `h-8 shrink-0 rounded-full px-3 text-[13px] font-bold transition-colors ${
      on ? "bg-[var(--contrast)] text-[var(--on-contrast)]" : "bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-chip)]"
    }`;

  return (
    <div className="pb-4">
      {/* Le carnet de l'utilisateur */}
      <div className="mx-3 grid grid-cols-4 gap-0.5 rounded-2xl bg-[var(--fill)] p-1" role="radiogroup" aria-label="Mon carnet">
        {tabs.map(([k, label, n]) => {
          const on = filters.status === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onStatus(k)}
              className={`flex h-11 flex-col items-center justify-center rounded-xl text-[13px] leading-tight font-bold transition-colors ${
                on ? "bg-[var(--azzurro)] text-white shadow-sm" : "text-[var(--ink-2)]"
              }`}
            >
              {label}
              <span className={`text-[11.5px] tabular-nums ${on ? "text-white/75" : "text-[var(--ink-2)]"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {/* Tri et budget sur une ligne qui défile */}
      <ScrollRow label="Trier et filtrer" rowClassName="gap-1.5 px-4 pt-3 pb-3" arrowClassName="top-3">
        {(
          [
            ["pourtoi", "Ma sélection"],
            ["likes", "Les plus likés"],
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
      </ScrollRow>

      {places.length === 0 ? (
        <div className="px-6 pt-2 pb-6 text-center">{empty}</div>
      ) : (
        <>
          {showShelf && favorites.length > 0 && (
            <section className="pb-2" aria-label="Les coups de cœur de Samy">
              <h3 className="font-display px-4 pb-2 text-[17px] font-extrabold tracking-[-0.02em]">Les coups de cœur de Samy</h3>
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
                <Row place={p} entry={entries[p.brand]} likes={likes[p.brand]} branchCount={nBranches(p)} me={me} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

type RowProps = { place: Place; entry?: Entry; likes?: number; branchCount?: number; me: LatLng | null; onSelect: (id: string) => void };

export function Row({ place: p, entry, likes = 0, branchCount = 1, me, onSelect }: RowProps) {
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
        ) : p.rating !== undefined ? (
          <span className="text-[14px] font-extrabold">
            {p.rating.toLocaleString("fr")}
            <span className="text-[11.5px] font-bold text-[var(--ink-2)]">/10</span>
          </span>
        ) : null}
        {(likes > 0 || entry?.state) && (
          <span className="flex items-center gap-1">
            {likes > 0 && (
              <span className="flex items-center gap-0.5 text-[12.5px] font-bold" aria-label={`${likesLabel(likes)}${entry?.like ? ", dont le tien" : ""}`}>
                <Heart size={14} className={`text-[var(--like)] ${entry?.like ? "fill-[var(--like)]" : ""}`} aria-hidden />
                {likes.toLocaleString("fr")}
              </span>
            )}
            {entry?.state === "teste" && <Check size={15} strokeWidth={3} className="text-[var(--azzurro-text)]" aria-label="Testée" />}
            {entry?.state === "a-tester" && <Bookmark size={14} className="fill-[var(--todo)] text-[var(--todo)]" aria-label="À tester" />}
          </span>
        )}
        {m === null && <span className="text-[12.5px] font-bold text-[var(--ink-2)]">{priceLabel(p.price)}</span>}
      </span>
    </button>
  );
}
