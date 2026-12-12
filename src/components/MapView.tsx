import { forwardRef, useEffect, useState } from "react";
import Map, { Layer, Marker, Source, type MapLayerMouseEvent, type MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import type { Place } from "../data/types";
import type { MyPosition } from "../lib/geo";
import { MAP_FONT, STYLE_URL, loadStyle } from "../lib/mapStyle";
import type { Theme } from "../lib/theme";
import { PARIS } from "../lib/utils";
import { Pin } from "./Pin";

const NONE = -1;

const COLORS: Record<Theme, { blue: string; veil: string; label: string; halo: string; station: string }> = {
  dark: { blue: "#5b52ff", veil: "#07071a", label: "#e4e3ff", halo: "#07071a", station: "#8f9bff" },
  light: { blue: "#2a22f5", veil: "#ffffff", label: "#1a159c", halo: "#ffffff", station: "#3b45c4" },
};

type Props = {
  theme: Theme;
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
  { theme, places, selectedId, me, focusArr, pickingArr, pickingMe, onSelect, onPickArr, onPickMe, onBackgroundClick, onReady },
  ref,
) {
  const [style, setStyle] = useState<StyleSpecification | string | null>(null);
  const [zoom, setZoom] = useState(PARIS.zoom);

  useEffect(() => {
    let alive = true;
    loadStyle(theme)
      .then((s) => alive && setStyle(s))
      .catch(() => alive && setStyle(STYLE_URL[theme]));
    return () => {
      alive = false;
    };
  }, [theme]);

  if (!style) return <div className="absolute inset-0 bg-[var(--bg)]" />;
  const K = COLORS[theme];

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
      {/* Stations de métro et RER : repères pour se situer */}
      <Source id="stations" type="geojson" data="/stations.geojson">
        <Layer
          id="station-dot"
          type="circle"
          minzoom={13.2}
          paint={{
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 13.2, 3, 15, 5],
            "circle-color": K.station,
            "circle-stroke-color": K.halo,
            "circle-stroke-width": 1.5,
          }}
        />
        <Layer
          id="station-label"
          type="symbol"
          minzoom={13.8}
          layout={{
            "text-field": ["get", "name"],
            "text-font": MAP_FONT,
            "text-size": ["interpolate", ["linear"], ["zoom"], 13.6, 10.5, 16, 12.5],
            "text-anchor": "top",
            "text-offset": [0, 0.7],
            "text-max-width": 8,
            "text-optional": true,
          }}
          paint={{ "text-color": K.station, "text-halo-color": K.halo, "text-halo-width": 1.6 }}
        />
      </Source>

      <Source id="arr" type="geojson" data="/arrondissements.geojson">
        {/* Voile sur les autres arrondissements quand on en met un en avant */}
        <Layer
          id="arr-dim"
          type="fill"
          filter={["!=", ["get", "c_ar"], focus]}
          paint={{ "fill-color": K.veil, "fill-opacity": focusArr ? 0.6 : 0, "fill-opacity-transition": { duration: 400 } }}
        />
        <Layer
          id="arr-fill"
          type="fill"
          paint={{
            "fill-color": K.blue,
            "fill-opacity": ["case", ["==", ["get", "c_ar"], focus], 0.12, pickingArr ? ["case", ["==", ["%", ["get", "c_ar"], 2], 0], 0.1, 0.04] : 0],
          }}
        />
        <Layer
          id="arr-line"
          type="line"
          layout={{ "line-join": "round" }}
          paint={{
            "line-color": K.blue,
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
          filter={["!=", ["get", "c_ar"], focus]}
          layout={{
            visibility: pickingArr ? "visible" : "none",
            "text-field": [
              "format",
              ["get", "label"], { "font-scale": 1 },
              "\n", {},
              ["get", "name"], { "font-scale": 0.62 },
            ],
            "text-font": MAP_FONT,
            "text-size": 17,
            "text-line-height": 1.05,
            "text-allow-overlap": true,
          }}
          paint={{ "text-color": K.label, "text-halo-color": K.halo, "text-halo-width": 2.2 }}
        />
      </Source>

      {places.map((p) => (
        <Pin
          key={p.id}
          place={p}
          selected={p.id === selectedId}
          dimmed={false}
          showLabel={zoom >= 14}
          onSelect={onSelect}
        />
      ))}

      {me && (
        <Marker longitude={me.lng} latitude={me.lat} anchor="center">
          <span className="relative flex size-5 items-center justify-center" aria-label="Ta position">
            <span className="me-pulse absolute inset-0 rounded-full bg-[var(--me)]" />
            <span className="relative size-[18px] rounded-full border-[3px] border-white bg-[var(--me)] shadow-md" />
          </span>
        </Marker>
      )}
    </Map>
  );
});
