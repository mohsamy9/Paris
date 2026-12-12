import { forwardRef, useEffect, useState } from "react";
import Map, { Layer, Marker, Source, type MapLayerMouseEvent, type MapRef } from "react-map-gl/maplibre";
import type { StyleSpecification } from "maplibre-gl";
import type { Place } from "../data/types";
import type { Route } from "../lib/route";
import { BASE_STYLE_URL, loadBrightStyle } from "../lib/mapStyle";
import { PARIS } from "../lib/utils";
import { Pin } from "./Pin";

const NONE = -1;

type Props = {
  places: Place[];
  selectedId: string | null;
  userLoc: { lat: number; lng: number } | null;
  focusArr: number | null;
  pickingArr: boolean;
  route: Route | null;
  initialView?: { longitude: number; latitude: number; zoom: number };
  onReady?: () => void;
  onSelect: (id: string) => void;
  onPickArr: (n: number) => void;
  onBackgroundClick: () => void;
};

export const MapView = forwardRef<MapRef, Props>(function MapView(
  { places, selectedId, userLoc, focusArr, pickingArr, route, initialView = PARIS, onReady, onSelect, onPickArr, onBackgroundClick },
  ref,
) {
  const [style, setStyle] = useState<StyleSpecification | string | null>(null);
  const [zoom, setZoom] = useState(initialView.zoom);

  useEffect(() => {
    loadBrightStyle()
      .then(setStyle)
      .catch(() => setStyle(BASE_STYLE_URL));
  }, []);

  if (!style) return <div className="absolute inset-0 bg-[#fffbf5]" />;

  const focus = focusArr ?? NONE;

  const onClick = (e: MapLayerMouseEvent) => {
    const n = e.features?.[0]?.properties?.c_ar;
    if (pickingArr && typeof n === "number") onPickArr(n);
    else onBackgroundClick();
  };

  return (
    <Map
      ref={ref}
      initialViewState={initialView}
      minZoom={10}
      maxZoom={19}
      mapStyle={style}
      style={{ position: "absolute", inset: 0 }}
      attributionControl={{ compact: true }}
      dragRotate={false}
      touchPitch={false}
      interactiveLayerIds={pickingArr ? ["arr-fill"] : []}
      cursor={pickingArr ? "pointer" : undefined}
      onLoad={(e) => {
        // Crédits repliés derrière le bouton (i), comme sur Plans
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
          paint={{ "fill-color": "#fffbf5", "fill-opacity": focusArr ? 0.6 : 0, "fill-opacity-transition": { duration: 400 } }}
        />
        <Layer
          id="arr-fill"
          type="fill"
          paint={{
            "fill-color": "#f0386b",
            "fill-opacity": ["case", ["==", ["get", "c_ar"], focus], 0.07, pickingArr ? 0.03 : 0],
          }}
        />
        <Layer
          id="arr-line"
          type="line"
          paint={{
            "line-color": "#f0386b",
            "line-width": ["case", ["==", ["get", "c_ar"], focus], 3, pickingArr ? 1.6 : 1],
            "line-opacity": ["case", ["==", ["get", "c_ar"], focus], 0.95, pickingArr ? 0.6 : focusArr ? 0 : 0.18],
            "line-dasharray": pickingArr || focusArr ? [1, 0] : [2, 2],
          }}
        />
      </Source>

      <Source id="arr-centres" type="geojson" data="/arrondissements-centres.geojson">
        <Layer
          id="arr-label"
          type="symbol"
          layout={{
            visibility: pickingArr ? "visible" : "none",
            "text-field": ["get", "label"],
            "text-font": ["Noto Sans Bold"],
            "text-size": 17,
            "text-allow-overlap": true,
          }}
          paint={{ "text-color": "#f0386b", "text-halo-color": "#ffffff", "text-halo-width": 2.5 }}
        />
      </Source>

      {route && (
        <Source id="route" type="geojson" data={{ type: "Feature", properties: {}, geometry: route.geometry }}>
          <Layer
            id="route-casing"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{ "line-color": "#ffffff", "line-width": route.mode === "foot" ? 9 : 11 }}
          />
          <Layer
            id="route-line"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{
              "line-color": "#f0386b",
              "line-width": route.mode === "foot" ? 5 : 7,
              ...(route.mode === "foot" ? { "line-dasharray": [0.2, 1.6] } : {}),
            }}
          />
        </Source>
      )}

      {places.map((p) => (
        <Pin
          key={p.id}
          place={p}
          selected={p.id === selectedId}
          dimmed={focusArr !== null && p.arrondissement !== focusArr && p.id !== selectedId}
          showLabel={zoom >= 14}
          onSelect={onSelect}
        />
      ))}

      {userLoc && (
        <Marker longitude={userLoc.lng} latitude={userLoc.lat} anchor="center">
          <span className="relative flex size-5 items-center justify-center" aria-label="Ta position">
            <span className="me-pulse absolute inset-0 rounded-full bg-[var(--me)]" />
            <span className="relative size-[18px] rounded-full border-[3px] border-white bg-[var(--me)] shadow-md" />
          </span>
        </Marker>
      )}
    </Map>
  );
});
