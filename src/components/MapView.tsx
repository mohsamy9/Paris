import { forwardRef, useCallback, useState } from "react";
import Map, { Marker, type MapRef } from "react-map-gl/maplibre";
import type { ExpressionSpecification, Map as MLMap } from "maplibre-gl";
import type { Place } from "../data/types";
import { PARIS } from "../lib/utils";
import { useDarkMode } from "../lib/hooks";
import { Pin } from "./Pin";

const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/liberty";
const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";

const FR_NAME: ExpressionSpecification = ["coalesce", ["get", "name:fr"], ["get", "name"]];

/**
 * Fond de carte : on retire les points d'intérêt pour que nos adresses ressortent,
 * et on affiche les noms en français.
 */
function tuneBasemap(map: MLMap) {
  for (const layer of map.getStyle()?.layers ?? []) {
    if (layer.type !== "symbol") continue;
    if (/poi|airport|aerodrome/.test(layer.id)) {
      if (map.getLayoutProperty(layer.id, "visibility") !== "none") {
        map.setLayoutProperty(layer.id, "visibility", "none");
      }
      continue;
    }
    const field = JSON.stringify(map.getLayoutProperty(layer.id, "text-field") ?? "");
    if (/name/.test(field) && field !== JSON.stringify(FR_NAME) && !/ref|housenumber/.test(layer.id)) {
      map.setLayoutProperty(layer.id, "text-field", FR_NAME);
    }
  }
}

type Props = {
  places: Place[];
  selectedId: string | null;
  userLoc: { lat: number; lng: number } | null;
  onSelect: (id: string) => void;
  onBackgroundClick: () => void;
  initialView?: { longitude: number; latitude: number; zoom: number };
  onReady?: () => void;
};

export const MapView = forwardRef<MapRef, Props>(function MapView(
  { places, selectedId, userLoc, onSelect, onBackgroundClick, initialView = PARIS, onReady },
  ref,
) {
  const dark = useDarkMode();
  const [zoom, setZoom] = useState(initialView.zoom);

  const onLoad = useCallback((e: { target: MLMap }) => {
    const map = e.target;
    tuneBasemap(map);
    map.on("styledata", () => tuneBasemap(map));
    onReady?.();
  }, [onReady]);

  return (
    <Map
      ref={ref}
      initialViewState={initialView}
      minZoom={10}
      maxZoom={19}
      mapStyle={dark ? STYLE_DARK : STYLE_LIGHT}
      style={{ position: "absolute", inset: 0 }}
      attributionControl={{ compact: true }}
      dragRotate={false}
      touchPitch={false}
      onLoad={onLoad}
      onZoom={(e) => setZoom(e.viewState.zoom)}
      onClick={onBackgroundClick}
    >
      {places.map((p) => (
        <Pin
          key={p.id}
          place={p}
          selected={p.id === selectedId}
          showLabel={zoom >= 14}
          onSelect={onSelect}
        />
      ))}

      {userLoc && (
        <Marker longitude={userLoc.lng} latitude={userLoc.lat} anchor="center">
          <span className="relative flex size-5 items-center justify-center" aria-label="Ta position">
            <span className="me-pulse absolute inset-0 rounded-full bg-[var(--me)]" />
            <span className="relative size-4 rounded-full border-[3px] border-white bg-[var(--me)] shadow-md" />
          </span>
        </Marker>
      )}
    </Map>
  );
});
