import { forwardRef, useEffect, useState } from "react";
import Map, { Layer, Marker, Source, type MapLayerMouseEvent, type MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import type { Place } from "../data/types";
import type { MyPosition } from "../lib/geo";
import { BASE_STYLE_URL, loadBrightStyle } from "../lib/mapStyle";
import { PARIS } from "../lib/utils";
import { Pin } from "./Pin";

const NONE = -1;
const AZZURRO = "#2a2fb0";

type Props = {
  places: Place[];
  selectedId: string | null;
  me: MyPosition | null;
  focusArr: number | null;
  pickingArr: boolean;
  pickingMe: boolean;
  onSelect: (id: string) => void;
  onPickArr: (n: number) => void;
  onPickMe: (lat: number, lng: number) => void;
  onBackgroundClick: () => void;
  onReady?: () => void;
};

export const MapView = forwardRef<MapRef, Props>(function MapView(
  { places, selectedId, me, focusArr, pickingArr, pickingMe, onSelect, onPickArr, onPickMe, onBackgroundClick, onReady },
  ref,
) {
  const [style, setStyle] = useState<StyleSpecification | string | null>(null);
  const [zoom, setZoom] = useState(PARIS.zoom);

  useEffect(() => {
    loadBrightStyle()
      .then(setStyle)
      .catch(() => setStyle(BASE_STYLE_URL));
  }, []);

  if (!style) return <div className="absolute inset-0 bg-[#f5f6fb]" />;

  const focus = focusArr ?? NONE;
  const showArr = pickingArr || focusArr !== null;

  const onClick = (e: MapLayerMouseEvent) => {
    if (pickingMe) return onPickMe(e.lngLat.lat, e.lngLat.lng);
    const n = e.features?.[0]?.properties?.c_ar;
    if (pickingArr && typeof n === "number") onPickArr(n);
    else onBackgroundClick();
  };

  return (
    <Map
      ref={ref}
      initialViewState={PARIS}
      minZoom={10}
      maxZoom={19}
      mapStyle={style}
      style={{ position: "absolute", inset: 0 }}
      attributionControl={{ compact: true }}
      dragRotate={false}
      touchPitch={false}
      interactiveLayerIds={pickingArr && !pickingMe ? ["arr-fill"] : []}
      cursor={pickingArr || pickingMe ? "crosshair" : undefined}
      onLoad={(e) => {
        // Crédits repliés derrière le bouton (i)
        e.target.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
        onReady?.();
      }}
      onZoom={(e) => setZoom(e.viewState.zoom)}
      onClick={onClick}
    >
      <Source id="arr" type="geojson" data="/arrondissements.geojson">
        {/* Voile sur les autres arrondissements quand on en met un en avant */}
        <Layer
          id="arr-dim"
          type="fill"
          filter={["!=", ["get", "c_ar"], focus]}
          paint={{ "fill-color": "#f5f6fb", "fill-opacity": focusArr ? 0.65 : 0, "fill-opacity-transition": { duration: 400 } }}
        />
        <Layer
          id="arr-fill"
          type="fill"
          paint={{
            "fill-color": [
              "case",
              ["==", ["get", "c_ar"], focus], AZZURRO,
              ["==", ["%", ["get", "c_ar"], 2], 0], AZZURRO, "#0d0d14",
            ],
            "fill-opacity": ["case", ["==", ["get", "c_ar"], focus], 0.1, pickingArr ? 0.06 : 0],
          }}
        />
        <Layer
          id="arr-line"
          type="line"
          layout={{ "line-join": "round" }}
          paint={{
            "line-color": AZZURRO,
            "line-width": ["case", ["==", ["get", "c_ar"], focus], 3.5, showArr ? 1.8 : 1],
            "line-opacity": ["case", ["==", ["get", "c_ar"], focus], 1, pickingArr ? 0.75 : focusArr ? 0 : 0.2],
            "line-dasharray": showArr ? [1, 0] : [2, 2],
          }}
        />
      </Source>

      <Source id="arr-centres" type="geojson" data="/arrondissements-centres.geojson">
        <Layer
          id="arr-label"
          type="symbol"
          layout={{
            visibility: pickingArr ? "visible" : "none",
            "text-field": [
              "format",
              ["get", "label"], { "font-scale": 1 },
              "\n", {},
              ["get", "name"], { "font-scale": 0.62 },
            ],
            "text-font": ["Noto Sans Bold"],
            "text-size": 17,
            "text-line-height": 1.05,
            "text-allow-overlap": true,
          }}
          paint={{ "text-color": "#1b1d73", "text-halo-color": "#ffffff", "text-halo-width": 2.2 }}
        />
      </Source>

      {places.map((p) => (
        <Pin
          key={p.id}
          place={p}
          selected={p.id === selectedId}
          dimmed={(pickingArr && focusArr === null) || (focusArr !== null && p.arrondissement !== focusArr && p.id !== selectedId)}
          showLabel={zoom >= 14}
          onSelect={onSelect}
        />
      ))}

      {me && (
        <Marker longitude={me.lng} latitude={me.lat} anchor="center">
          <span className="relative flex size-5 items-center justify-center" aria-label="Ta position">
            <span className="me-pulse absolute inset-0 rounded-full bg-[var(--azzurro)]" />
            <span className="relative size-[18px] rounded-full border-[3px] border-white bg-[var(--azzurro)] shadow-md" />
          </span>
        </Marker>
      )}
    </Map>
  );
});
