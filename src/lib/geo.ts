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

export type Suggestion = {
  kind: "station" | "adresse";
  label: string;
  detail: string;
  lat: number;
  lng: number;
};

/* ---------- Stations (métro, RER, tram, train) : recherche locale, instantanée ---------- */

type StationRow = [name: string, lat: number, lng: number, lines: string];
let stationsPromise: Promise<StationRow[]> | null = null;

export function loadStations() {
  stationsPromise ??= fetch("/stations.json")
    .then((r) => r.json() as Promise<StationRow[]>)
    .catch(() => []);
  return stationsPromise;
}

const norm = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[-'’]/g, " ");

export async function searchStations(q: string): Promise<Suggestion[]> {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rows = await loadStations();
  return rows
    .map((r) => ({ r, n: norm(r[0]) }))
    .filter(({ n }) => words.every((w) => n.includes(w)))
    .sort((a, b) => Number(b.n.startsWith(words[0])) - Number(a.n.startsWith(words[0])) || a.n.length - b.n.length)
    .slice(0, 5)
    .map(({ r }) => ({ kind: "station" as const, label: r[0], detail: r[3], lat: r[1], lng: r[2] }));
}

/* ---------- Adresses : Géoplateforme de l'IGN (service public, rapide) ---------- */

export async function searchAddresses(q: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const url = `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(q)}&limit=15&lat=48.8566&lon=2.3522&autocomplete=1`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const json = await res.json();
  type F = { properties: Record<string, string>; geometry: { coordinates: [number, number] } };
  const seen = new Set<string>();
  return (json.features ?? [])
    .filter((f: F) => f.properties.postcode?.startsWith("75") || f.properties.postcode?.match(/^9[234]/))
    .map((f: F) => ({
      kind: "adresse" as const,
      label: f.properties.name ?? f.properties.label,
      detail: [f.properties.postcode, f.properties.city].filter(Boolean).join(" "),
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
    }))
    .filter((s: Suggestion) => {
      const k = `${s.label}|${s.detail}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 5);
}

/* ---------- Autorisation de localisation ---------- */

export type Platform = "ios" | "android" | "other";
export const platform = (): Platform =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "other";

/** Navigateurs intégrés (Instagram, Facebook, TikTok, Snapchat…) : la localisation y est souvent bloquée. */
export const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|Snapchat|Line\/|musical_ly/i.test(navigator.userAgent);

export async function permissionState(): Promise<PermissionState | "unknown"> {
  try {
    const st = await navigator.permissions.query({ name: "geolocation" as PermissionName });
    return st.state;
  } catch {
    return "unknown";
  }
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
