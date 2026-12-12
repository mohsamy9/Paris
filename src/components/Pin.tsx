import { Marker } from "react-map-gl/maplibre";
import { Check } from "lucide-react";
import type { Place } from "../data/types";
import { cat, isHalalCertified } from "../lib/categories";

type Props = {
  place: Place;
  selected: boolean;
  dimmed: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
};

export function Pin({ place, selected, dimmed, showLabel, onSelect }: Props) {
  const c = cat(place);
  const Icon = c.icon;
  const halal = isHalalCertified(place);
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
        aria-label={`${place.name}, ${c.short}${halal ? ", halal certifié" : ""}`}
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
              boxShadow: "0 4px 12px rgb(27 29 115 / 0.4), 0 1px 2px rgb(0 0 0 / 0.25)",
            }}
          >
            <Icon size={17} strokeWidth={2.4} aria-hidden />
          </span>
          <span
            aria-hidden
            className="-mt-[4px] size-0 border-x-[6px] border-t-[8px] border-x-transparent drop-shadow-[0_2px_1px_rgb(0_0_0/0.15)]"
            style={{ borderTopColor: selected ? "var(--gold)" : "white" }}
          />
          {halal && (
            <span
              aria-hidden
              className="absolute -top-1 -right-1.5 flex size-[17px] items-center justify-center rounded-full border-2 border-white bg-[var(--gold)] text-[var(--nero)]"
            >
              <Check size={10} strokeWidth={4} />
            </span>
          )}
        </span>
        {(showLabel || selected) && (
          <span
            className="pointer-events-none absolute top-full rounded-full px-2 py-0.5 text-[12px] leading-tight font-bold whitespace-nowrap shadow-[0_2px_8px_rgb(27_29_115/0.22)]"
            style={{
              marginTop: selected ? 12 : 4,
              background: selected ? "var(--nero)" : "white",
              color: selected ? "white" : "var(--azzurro-deep)",
            }}
          >
            {place.name}
          </span>
        )}
      </button>
    </Marker>
  );
}
