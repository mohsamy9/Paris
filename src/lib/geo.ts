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

const BBOX = { minLng: 2.22, minLat: 48.8, maxLng: 2.47, maxLat: 48.91 };
const inParis = (s: Suggestion) =>
  s.lng >= BBOX.minLng && s.lng <= BBOX.maxLng && s.lat >= BBOX.minLat && s.lat <= BBOX.maxLat;

/** Photon (OpenStreetMap) : bon pour les stations de métro et les lieux connus. */
async function photon(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lang=fr&limit=6&lat=48.8566&lon=2.3522&bbox=${BBOX.minLng},${BBOX.minLat},${BBOX.maxLng},${BBOX.maxLat}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`photon ${res.status}`);
  const json = await res.json();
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
  });
}

/** Géoplateforme de l'IGN (service public) : bon pour les adresses. */
async function ign(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const url = `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(q)}&limit=20&lat=48.8566&lon=2.3522`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`ign ${res.status}`);
  const json = await res.json();
  type F = { properties: Record<string, string>; geometry: { coordinates: [number, number] } };
  return (json.features ?? [])
    .filter((f: F) => f.properties.postcode?.startsWith("75"))
    .map((f: F) => ({
    label: f.properties.name ?? f.properties.label,
    detail: [f.properties.postcode, f.properties.city].filter(Boolean).join(" "),
    lat: f.geometry.coordinates[1],
    lng: f.geometry.coordinates[0],
  }));
}

/**
 * Recherche d'un lieu dans Paris : les deux services en parallèle,
 * pour que la recherche marche même si l'un des deux est indisponible.
 */
export async function searchPlace(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const [a, b] = await Promise.allSettled([photon(q, signal), ign(q, signal)]);
  const all = [
    ...(a.status === "fulfilled" ? a.value : []),
    ...(b.status === "fulfilled" ? b.value : []),
  ].filter(inParis);
  const seen = new Set<string>();
  return all
    .filter((s) => {
      const key = `${s.label.toLowerCase()}|${s.lat.toFixed(3)},${s.lng.toFixed(3)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 7);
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
