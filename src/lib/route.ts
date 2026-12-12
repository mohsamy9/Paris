import type { Place } from "../data/types";

export type TravelMode = "foot" | "bike" | "car";
export type LatLng = { lat: number; lng: number };

export type Route = {
  mode: TravelMode;
  /** secondes */
  duration: number;
  /** mètres */
  distance: number;
  geometry: GeoJSON.LineString;
};

export const MODES: Record<TravelMode, { label: string; verb: string }> = {
  foot: { label: "À pied", verb: "à pied" },
  bike: { label: "Vélo", verb: "à vélo" },
  car: { label: "Voiture", verb: "en voiture" },
};

/**
 * Itinéraire via les serveurs OSRM de FOSSGIS (les mêmes que openstreetmap.org).
 * Seules les coordonnées de départ et d'arrivée sont envoyées.
 */
export async function fetchRoute(from: LatLng, to: LatLng, mode: TravelMode, signal?: AbortSignal) {
  const url = `https://routing.openstreetmap.de/routed-${mode}/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`route ${res.status}`);
  const json = await res.json();
  const r = json.routes?.[0];
  if (!r) throw new Error("no route");
  return { mode, duration: r.duration, distance: r.distance, geometry: r.geometry } as Route;
}

export function formatDuration(s: number) {
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

const isApple = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent);

/** Ouvre la navigation dans Plans (Apple) ou Google Maps. */
export function externalDirections(p: Place, mode: TravelMode | "transit") {
  if (isApple()) {
    const flg = { foot: "w", bike: "w", car: "d", transit: "r" }[mode];
    return `https://maps.apple.com/?daddr=${p.lat},${p.lng}&q=${encodeURIComponent(p.name)}&dirflg=${flg}`;
  }
  const tm = { foot: "walking", bike: "bicycling", car: "driving", transit: "transit" }[mode];
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${p.name}, ${p.address}`,
  )}&travelmode=${tm}`;
}

export function getPosition(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      reject,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}
