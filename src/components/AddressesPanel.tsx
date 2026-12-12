import { useMemo, useState } from "react";
import { Bookmark, Fish, Leaf, Star } from "lucide-react";
import type { Place } from "../data/types";
import { cat } from "../lib/categories";
import { walkMinutes, type LatLng } from "../lib/geo";
import { arrLabel, distance, formatDistance, priceLabel } from "../lib/utils";
import { PlaceCover } from "./PlaceCover";
import { toggle, type Filters } from "./TopBar";

type Sort = "pourtoi" | "proches" | "prix";

type Props = {
  places: Place[];
  filters: Filters;
  setFilters: (f: Filters) => void;
  me: LatLng | null;
  onSelect: (id: string) => void;
  onAskLocation: () => void;
  showShelves: boolean;
  empty: React.ReactNode;
};

const score = (p: Place) => (p.rating ?? 0) * 10 + (p.status === "teste" ? 1 : 0);

export function AddressesPanel({ places, filters, setFilters, me, onSelect, onAskLocation, showShelves, empty }: Props) {
  const [sort, setSort] = useState<Sort>("pourtoi");

  const sorted = useMemo(() => {
    const list = [...places];
    if (sort === "proches" && me) list.sort((a, b) => distance(me, a) - distance(me, b));
    else if (sort === "prix") list.sort((a, b) => a.price - b.price || a.name.localeCompare(b.name, "fr"));
    else list.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name, "fr"));
    return list;
  }, [places, sort, me]);

  const favorites = places.filter((p) => (p.rating ?? 0) >= 4);
  const toTry = places.filter((p) => p.status === "a-tester");
  const tested = places.filter((p) => p.status === "teste");
  const shelf = favorites.length ? { title: "Coups de cœur", items: favorites } : { title: "Déjà testées", items: tested };

  const seg = (on: boolean) =>
    `h-8 rounded-lg px-3 text-[13px] font-bold transition-colors ${on ? "bg-white text-[var(--azzurro)] shadow-sm" : "text-[var(--ink-2)] hover:text-[var(--ink)]"}`;

  return (
    <div className="pb-4">
      {/* Tri et budget */}
      <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
        <div className="flex rounded-xl bg-[var(--fill)] p-1" role="radiogroup" aria-label="Trier">
          {(
            [
              ["pourtoi", "Pour toi"],
              ["proches", "Proches"],
              ["prix", "Prix"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={sort === k}
              onClick={() => {
                setSort(k);
                if (k === "proches" && !me) onAskLocation();
              }}
              className={seg(sort === k)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1" role="group" aria-label="Budget">
          {([1, 2, 3] as const).map((p) => {
            const on = filters.prices.has(p);
            return (
              <button
                key={p}
                type="button"
                aria-pressed={on}
                aria-label={`Budget ${priceLabel(p)}`}
                onClick={() => setFilters({ ...filters, prices: toggle(filters.prices, p) })}
                className={`h-8 rounded-lg px-2.5 text-[13px] font-bold transition-colors ${
                  on ? "bg-[var(--nero)] text-white" : "bg-[var(--fill)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {priceLabel(p)}
              </button>
            );
          })}
        </div>
      </div>

      {places.length === 0 ? (
        <div className="px-6 pt-2 pb-6 text-center">{empty}</div>
      ) : (
        <>
          {showShelves && shelf.items.length > 0 && <Shelf title={shelf.title} items={shelf.items} me={me} onSelect={onSelect} />}
          {showShelves && toTry.length > 0 && <Shelf title="On veut tester" items={toTry} me={me} onSelect={onSelect} />}

          <h3 className="font-display px-4 pt-2 pb-1 text-[17px] font-extrabold tracking-[-0.02em]">
            {showShelves ? "Toutes les adresses" : `${places.length} résultat${places.length > 1 ? "s" : ""}`}
          </h3>
          <ul className="px-2" aria-label="Adresses">
            {sorted.map((p) => (
              <li key={p.id}>
                <Row place={p} me={me} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Shelf({ title, items, me, onSelect }: { title: string; items: Place[]; me: LatLng | null; onSelect: (id: string) => void }) {
  return (
    <section className="pb-3" aria-label={title}>
      <h3 className="font-display px-4 pb-2 text-[17px] font-extrabold tracking-[-0.02em]">{title}</h3>
      <ul className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto px-4 pb-1">
        {items.map((p) => (
          <li key={p.id} className="snap-start">
            <button type="button" onClick={() => onSelect(p.id)} className="group w-[148px] text-left">
              <PlaceCover
                place={p}
                className="h-[108px] w-full rounded-[18px] shadow-[0_6px_16px_-8px_rgb(27_29_115/0.6)] transition-transform group-hover:-translate-y-0.5"
              />
              <span className="mt-1.5 block truncate text-[14.5px] font-bold">{p.name}</span>
              <span className="block truncate text-[12.5px] text-[var(--ink-2)]">
                {p.cuisine}
                {me ? `, ${formatDistance(distance(me, p))}` : `, ${arrLabel(p.arrondissement)}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Row({ place: p, me, onSelect }: { place: Place; me: LatLng | null; onSelect: (id: string) => void }) {
  const c = cat(p);
  const m = me ? distance(me, p) : null;
  return (
    <button
      type="button"
      onClick={() => onSelect(p.id)}
      className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-colors hover:bg-[var(--fill)] active:bg-[var(--fill-strong)]"
    >
      <PlaceCover place={p} size="sm" className="size-[52px] shrink-0 rounded-[15px]" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[15.5px] font-bold">{p.name}</span>
          {p.status === "a-tester" && (
            <Bookmark size={12} className="shrink-0 fill-[var(--azzurro)] text-[var(--azzurro)]" aria-label="À tester" />
          )}
        </span>
        <span className="block truncate text-[13px] text-[var(--ink-2)]">
          {p.cuisine}, {arrLabel(p.arrondissement)}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold">
          <span className="rounded-md px-1.5 py-px text-white" style={{ background: c.color }}>
            {c.short}
          </span>
          <span className="text-[var(--ink-2)]">{priceLabel(p.price)}</span>
          {p.menu === "poisson" && <Fish size={13} className="text-[var(--azzurro)]" aria-label="Tout poisson" />}
          {p.menu === "vege" && <Leaf size={13} className="text-[var(--azzurro)]" aria-label="Végé" />}
          {p.rating ? (
            <span className="flex items-center gap-0.5 text-[var(--ink)]">
              <Star size={12} className="fill-[var(--gold)] text-[var(--gold)]" aria-hidden />
              {p.rating}
            </span>
          ) : null}
        </span>
      </span>
      {m !== null && (
        <span className="shrink-0 text-right tabular-nums">
          <span className="block text-[14px] font-bold">{walkMinutes(m)} min</span>
          <span className="block text-[12px] text-[var(--ink-2)]">{formatDistance(m)}</span>
        </span>
      )}
    </button>
  );
}
