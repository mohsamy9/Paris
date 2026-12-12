import { Marker } from "react-map-gl/maplibre";
import type { Place } from "../data/types";
import { dietInfo } from "../lib/diet";

type Props = {
  place: Place;
  selected: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
};

export function Pin({ place, selected, showLabel, onSelect }: Props) {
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
        className="group relative flex cursor-pointer flex-col items-center"
      >
        <span
          className="flex origin-bottom flex-col items-center transition-transform duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none"
          style={{ transform: selected ? "scale(1.35)" : undefined }}
        >
          <span
            className="flex size-8 items-center justify-center rounded-full border-2 border-white text-white shadow-[0_2px_6px_rgb(0_0_0/0.3)]"
            style={{ background: d.cssVar }}
          >
            <Icon size={16} strokeWidth={2.4} aria-hidden />
          </span>
          <span
            aria-hidden
            className="-mt-[3px] size-0 border-x-[5px] border-t-[7px] border-x-transparent"
            style={{ borderTopColor: "white" }}
          />
        </span>
        {(showLabel || selected) && (
          <span
            className="pin-label pointer-events-none absolute top-full mt-1 max-w-36 text-center text-[12px] leading-tight font-semibold whitespace-nowrap"
            style={{ color: d.cssVar, marginTop: selected ? 14 : 4 }}
          >
            {place.name}
          </span>
        )}
      </button>
    </Marker>
  );
}
