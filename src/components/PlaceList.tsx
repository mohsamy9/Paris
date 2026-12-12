import { Bookmark, ChevronRight } from "lucide-react";
import type { Place } from "../data/types";
import { dietInfo } from "../lib/diet";
import { arrLabel, distance, formatDistance, priceLabel } from "../lib/utils";

type Props = {
  places: Place[];
  userLoc: { lat: number; lng: number } | null;
  onSelect: (id: string) => void;
  empty: React.ReactNode;
};

/** Temps de marche approximatif (environ 75 m par minute, en ville). */
const walkMin = (m: number) => Math.max(1, Math.round((m * 1.25) / 75));

export function PlaceList({ places, userLoc, onSelect, empty }: Props) {
  if (places.length === 0) return <div className="px-6 pt-4 pb-8 text-center">{empty}</div>;

  return (
    <ul className="px-2 pb-3" aria-label="Adresses">
      {places.map((p) => {
        const d = dietInfo(p);
        const Icon = d.icon;
        const m = userLoc ? distance(userLoc, p) : null;
        return (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(p.id)}
              className="group flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-[var(--fill)] active:bg-[var(--fill-strong)]"
            >
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-[14px] text-white"
                style={{ background: d.cssVar }}
              >
                <Icon size={20} strokeWidth={2.4} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[15.5px] font-bold">{p.name}</span>
                  {p.status === "a-tester" && (
                    <Bookmark size={12} className="shrink-0 fill-[var(--accent)] text-[var(--accent)]" aria-label="À tester" />
                  )}
                </span>
                <span className="block truncate text-[13px] text-[var(--ink-2)]">
                  {p.cuisine}, {arrLabel(p.arrondissement)}, {priceLabel(p.price)}
                </span>
              </span>
              {m !== null ? (
                <span className="shrink-0 text-right tabular-nums">
                  <span className="block text-[14px] font-bold text-[var(--ink)]">{walkMin(m)} min</span>
                  <span className="block text-[12px] text-[var(--ink-2)]">{formatDistance(m)}</span>
                </span>
              ) : (
                <ChevronRight size={18} className="shrink-0 text-[var(--ink-3)] group-hover:text-[var(--ink-2)]" aria-hidden />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
