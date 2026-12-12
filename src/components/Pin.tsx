import { Marker } from "react-map-gl/maplibre";
import type { Place } from "../data/types";
import { dietInfo } from "../lib/diet";

type Props = {
  place: Place;
  selected: boolean;
  dimmed: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
};

export function Pin({ place, selected, dimmed, showLabel, onSelect }: Props) {
  const d = dietInfo(place);
  const Icon = d.icon;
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
        aria-label={`${place.name}, ${d.label}`}
        className="group relative flex cursor-pointer flex-col items-center transition-opacity duration-300"
        style={{ opacity: dimmed ? 0.35 : 1 }}
      >
        <span
          key={selected ? "on" : "off"}
          className={`flex origin-bottom flex-col items-center transition-transform duration-200 group-hover:scale-110 ${selected ? "pin-pop" : ""}`}
        >
          <span
            className="flex size-9 items-center justify-center rounded-full border-[3px] border-white text-white"
            style={{
              background: d.cssVar,
              boxShadow: `0 4px 12px color-mix(in srgb, ${d.cssVar} 45%, transparent), 0 1px 2px rgb(0 0 0 / 0.2)`,
            }}
          >
            <Icon size={17} strokeWidth={2.5} aria-hidden />
          </span>
          <span
            aria-hidden
            className="-mt-[4px] size-0 border-x-[6px] border-t-[8px] border-x-transparent border-t-white drop-shadow-[0_2px_1px_rgb(0_0_0/0.15)]"
          />
        </span>
        {(showLabel || selected) && (
          <span
            className="pointer-events-none absolute top-full mt-1.5 rounded-full bg-white px-2 py-0.5 text-[12px] leading-tight font-bold whitespace-nowrap shadow-[0_2px_8px_rgb(70_30_70/0.18)]"
            style={{ color: d.cssVar, marginTop: selected ? 12 : 4 }}
          >
            {place.name}
          </span>
        )}
      </button>
    </Marker>
  );
}
