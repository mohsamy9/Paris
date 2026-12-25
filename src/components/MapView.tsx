import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import Map, { AttributionControl, Layer, Marker, Source, type MapMouseEvent, type MapRef } from "react-map-gl/mapbox";
import type { Map as MapboxMap } from "mapbox-gl";
import type { Place } from "../data/types";
import type { Entries } from "../lib/account";
import type { MyPosition } from "../lib/geo";
import { BASEMAP, MAPBOX_TOKEN, MAP_FONT, MAP_STYLE } from "../lib/mapStyle";
import type { Theme } from "../lib/theme";
import { PARIS } from "../lib/utils";
import { Pin } from "./Pin";

const NONE = -1;
/** Zoom à partir duquel les noms des adresses s'affichent sous les pins. */
const LABEL_ZOOM = 14;

const COLORS: Record<Theme, { blue: string; veil: string; label: string; halo: string }> = {
  dark: { blue: "#3434ff", veil: "#07071a", label: "#e2e2ff", halo: "#07071a" },
  light: { blue: "#2a22f5", veil: "#ffffff", label: "#1a159c", halo: "#ffffff" },
};

type Props = {
  theme: Theme;
  places: Place[];
  entries: Entries;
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
  { theme, places, entries, selectedId, me, focusArr, pickingArr, pickingMe, onSelect, onPickArr, onPickMe, onBackgroundClick, onReady },
  ref,
) {
  // Un booléen plutôt que le zoom : les pins ne sont recalculés qu'au passage du seuil, pas à chaque image
  const [showLabels, setShowLabels] = useState(PARIS.zoom >= LABEL_ZOOM);
  const mapInstance = useRef<MapboxMap | null>(null);

  // Applique les réglages du fond (jour / nuit nerazzurra) sans recharger la carte
  const applyTheme = useCallback((map: MapboxMap, t: Theme) => {
    for (const [k, v] of Object.entries(BASEMAP[t])) {
      try {
        map.setConfigProperty("basemap", k, v);
      } catch {
        /* propriété absente d'une version du style : on l'ignore */
      }
    }
  }, []);

  useEffect(() => {
    if (mapInstance.current) applyTheme(mapInstance.current, theme);
  }, [theme, applyTheme]);

  // Choix d'un arrondissement (vue de tout Paris) : on retire les noms de lieux du fond,
  // qui se superposeraient aux nôtres ; ils reviennent dès qu'un arrondissement est choisi
  const hideBaseLabels = pickingArr && focusArr === null;
  useEffect(() => {
    const map = mapInstance.current;
    if (!map) return;
    try {
      map.setConfigProperty("basemap", "showPlaceLabels", !hideBaseLabels);
      map.setConfigProperty("basemap", "showPointOfInterestLabels", !hideBaseLabels);
    } catch {
      /* style pas encore prêt */
    }
  }, [hideBaseLabels]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[var(--bg)] p-6 text-center text-[14px] text-[var(--ink-2)]">
        Carte indisponible : la clé Mapbox (VITE_MAPBOX_TOKEN) n’est pas configurée.
      </div>
    );
  }
  const K = COLORS[theme];

  const focus = focusArr ?? NONE;
  const showArr = pickingArr || focusArr !== null;

  const onClick = (e: MapMouseEvent) => {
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
      mapboxAccessToken={MAPBOX_TOKEN}
      mapStyle={MAP_STYLE}
      projection="mercator"
      performanceMetricsCollection={false}
      language="fr"
      config={{ basemap: BASEMAP[theme] }}
      style={{ position: "absolute", inset: 0 }}
      attributionControl={false}
      logoPosition="bottom-left"
      dragRotate={false}
      touchPitch={false}
      interactiveLayerIds={pickingArr && !pickingMe ? ["arr-fill"] : []}
      cursor={pickingArr || pickingMe ? "crosshair" : undefined}
      onLoad={(e) => {
        mapInstance.current = e.target;
        e.target.setLanguage("fr");
        applyTheme(e.target, theme);
        onReady?.();
      }}
      onZoom={(e) => setShowLabels(e.viewState.zoom >= LABEL_ZOOM)}
      onClick={onClick}
    >
      {/* Crédits Mapbox et OpenStreetMap : obligatoires, repliés derrière le bouton (i) */}
      <AttributionControl compact position="bottom-right" />

      <Source id="arr" type="geojson" data="/arrondissements.geojson">
        {/* Voile sur les autres arrondissements quand on en met un en avant */}
        <Layer
          id="arr-dim"
          type="fill"
          slot="middle"
          filter={["!=", ["get", "c_ar"], focus]}
          paint={{
            "fill-color": K.veil,
            "fill-opacity": focusArr ? 0.6 : 0,
            "fill-opacity-transition": { duration: 400 },
            "fill-emissive-strength": 1,
          }}
        />
        <Layer
          id="arr-fill"
          type="fill"
          slot="middle"
          paint={{
            "fill-color": K.blue,
            // insensible à l'éclairage « nuit » du style Standard, qui assombrirait nos couleurs
            "fill-emissive-strength": 1,
            "fill-opacity": ["case", ["==", ["get", "c_ar"], focus], 0.12, pickingArr ? ["case", ["==", ["%", ["get", "c_ar"], 2], 0], 0.1, 0.04] : 0],
          }}
        />
        <Layer
          id="arr-line"
          type="line"
          slot="top"
          layout={{ "line-join": "round" }}
          paint={{
            "line-color": K.blue,
            "line-emissive-strength": 1,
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
          slot="top"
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
          paint={{ "text-color": K.label, "text-halo-color": K.halo, "text-halo-width": 2.2, "text-emissive-strength": 1 }}
        />
      </Source>

      {places.map((p) => (
        <Pin
          key={p.id}
          place={p}
          entry={entries[p.brand]}
          selected={p.id === selectedId}
          dimmed={false}
          showLabel={showLabels}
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
