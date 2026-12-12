import type { Place } from "../data/types";

export type LatLng = { lat: number; lng: number };
export type MyPosition = LatLng & { source: "gps" | "manuel"; label?: string };

export type GeoError = "denied" | "unavailable" | "timeout" | "unsupported";

/** Position du navigateur, en essayant d'abord vite (réseau), puis le GPS. */
export function getPosition(): Promise<LatLng> {
  const once = (high: boolean, timeout: number) =>
    new Promise<LatLng>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        reject,
        { enableHighAccuracy: high, timeout, maximumAge: 5 * 60 * 1000 },
      );
    });

  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject("unsupported" satisfies GeoError);
    once(false, 8000)
      .catch((e: GeolocationPositionError) => {
        if (e.code === e.PERMISSION_DENIED) throw e;
        return once(true, 15000);
      })
      .then(resolve)
      .catch((e: GeolocationPositionError) => {
        const code: GeoError =
          e?.code === 1 ? "denied" : e?.code === 3 ? "timeout" : "unavailable";
        reject(code);
      });
  });
}

export type Suggestion = { label: string; detail: string; lat: number; lng: number };

/** Recherche d'un lieu dans Paris (adresse, métro, monument) via Photon / OpenStreetMap. */
export async function searchPlace(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=fr&limit=6&lat=48.8566&lon=2.3522&bbox=2.22,48.80,2.47,48.91`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const json = await res.json();
  const seen = new Set<string>();
  return (json.features ?? []).map((f: { properties: Record<string, string>; geometry: { coordinates: [number, number] } }) => {
    const p = f.properties;
    const street = [p.housenumber, p.street].filter(Boolean).join(" ");
    const kind = p.osm_value === "station" || p.osm_value === "stop" ? "Station" : "";
    return {
      label: p.name ?? street ?? "Lieu",
      detail: [kind, p.name && street ? street : "", p.postcode].filter(Boolean).join(", "),
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
    };
  }).filter((s: Suggestion) => {
    const key = `${s.label}|${s.detail}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Liens pour ouvrir l'adresse dans les applis de navigation. */
export function openIn(p: Place) {
  const q = encodeURIComponent(`${p.name}, ${p.address}`);
  return [
    { id: "google", label: "Google Maps", href: `https://www.google.com/maps/search/?api=1&query=${q}` },
    { id: "apple", label: "Plans", href: `https://maps.apple.com/?q=${encodeURIComponent(p.name)}&address=${encodeURIComponent(p.address)}&ll=${p.lat},${p.lng}` },
    { id: "waze", label: "Waze", href: `https://waze.com/ul?ll=${p.lat},${p.lng}&navigate=yes` },
    {
      id: "citymapper",
      label: "Citymapper",
      href: `https://citymapper.com/directions?endcoord=${p.lat},${p.lng}&endname=${encodeURIComponent(p.name)}&endaddress=${encodeURIComponent(p.address)}`,
    },
  ];
}

/** Temps de marche approximatif (environ 75 m par minute, avec un détour de 25 %). */
export const walkMinutes = (meters: number) => Math.max(1, Math.round((meters * 1.25) / 75));
