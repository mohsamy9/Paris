import { memo } from "react";
import { Marker } from "react-map-gl/mapbox";
import { Bookmark, Check, Heart } from "lucide-react";
import type { Place } from "../data/types";
import type { Entry } from "../lib/account";
import { cat, halalBadge } from "../lib/categories";

type Props = {
  place: Place;
  entry?: Entry;
  selected: boolean;
  dimmed: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
};

export const Pin = memo(function Pin({ place, entry, selected, dimmed, showLabel, onSelect }: Props) {
  const c = cat(place);
  const Icon = c.icon;
  const halal = halalBadge(place);
  // Une seule pastille personnelle, en haut à gauche : le cœur passe avant « à tester »
  const mine = entry?.like ? "like" : entry?.state === "a-tester" ? "todo" : null;
  return (
    <Marker
      longitude={place.lng}
      latitude={place.lat}
      anchor="bottom"
      style={{ zIndex: selected ? 10 : 1 }}
      onClick={(e) => {
        e.originalEvent.stopPropagation();
        onSelect(place.id);
      }}
    >
      <button
        type="button"
        aria-label={`${place.name}, ${c.short}${halal === "certifie" ? ", halal certifié" : halal === "declare" ? ", halal déclaré" : ""}${mine === "like" ? ", dans tes favoris" : mine ? ", à tester" : ""}`}
        className="group relative flex cursor-pointer flex-col items-center transition-opacity duration-300"
        style={{ opacity: dimmed ? 0.3 : 1 }}
      >
        <span
          key={selected ? "on" : "off"}
          className={`relative flex origin-bottom flex-col items-center transition-transform duration-200 group-hover:scale-110 ${selected ? "pin-pop" : ""}`}
        >
          <span
            className="flex size-9 items-center justify-center rounded-full border-[3px] text-white"
            style={{
              background: c.color,
              borderColor: selected ? "var(--gold)" : "white",
              boxShadow: "0 4px 12px rgb(0 0 0 / 0.45), 0 1px 2px rgb(0 0 0 / 0.3)",
            }}
          >
            <Icon size={17} strokeWidth={2.4} aria-hidden />
          </span>
          <span
            aria-hidden
            className="-mt-[4px] size-0 border-x-[6px] border-t-[8px] border-x-transparent drop-shadow-[0_2px_1px_rgb(0_0_0/0.15)]"
            style={{ borderTopColor: selected ? "var(--gold)" : "white" }}
          />
          {mine && (
            <span
              aria-hidden
              className="absolute -top-1 -left-1.5 flex size-[17px] items-center justify-center rounded-full border-2 border-white text-white"
              style={{ background: mine === "like" ? "var(--like)" : "var(--todo)" }}
            >
              {mine === "like" ? <Heart size={8} strokeWidth={3} className="fill-current" /> : <Bookmark size={8} strokeWidth={3} className="fill-current" />}
            </span>
          )}
          {halal && (
            <span
              aria-hidden
              className={`absolute -top-1 -right-1.5 flex size-[17px] items-center justify-center rounded-full border-2 border-white ${
                halal === "certifie" ? "bg-[var(--gold)] text-[var(--nero)]" : "bg-[var(--azzurro)] text-white"
              }`}
            >
              <Check size={10} strokeWidth={4} />
            </span>
          )}
        </span>
        {(showLabel || selected) && (
          <span
            className="pointer-events-none absolute top-full rounded-full px-2 py-0.5 text-[12px] leading-tight font-bold whitespace-nowrap shadow-[var(--shadow-card)]"
            style={{
              marginTop: selected ? 12 : 4,
              background: selected ? "var(--azzurro)" : "var(--surface)",
              color: selected ? "white" : "var(--ink)",
            }}
          >
            {place.name}
          </span>
        )}
      </button>
    </Marker>
  );
});
