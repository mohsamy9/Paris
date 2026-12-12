import type { Place } from "../data/types";

export const PARIS = { longitude: 2.3488, latitude: 48.8566, zoom: 12.2 };

export function normalize(s: string) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function matchesQuery(p: Place, q: string) {
  if (!q.trim()) return true;
  const hay = normalize([p.name, p.cuisine, p.address, ...p.tags].join(" "));
  return normalize(q)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export function arrLabel(n: number) {
  return n === 1 ? "Paris 1er" : `Paris ${n}e`;
}

export function priceLabel(n: 1 | 2 | 3) {
  return "€".repeat(n);
}

/** Distance en mètres (haversine). */
export function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371e3;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number) {
  if (m < 1000) return `${Math.round(m / 10) * 10} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", ",")} km`;
}

const isApple = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent);

export function directionsUrl(p: Place) {
  if (isApple()) {
    return `https://maps.apple.com/?daddr=${p.lat},${p.lng}&q=${encodeURIComponent(p.name)}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${p.name}, ${p.address}`,
  )}`;
}
