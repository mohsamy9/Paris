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

/* ---------- Autorisation de localisation ---------- */

export type Platform = "ios" | "android" | "other";
export const platform = (): Platform =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "other";

/** Navigateurs intégrés (Instagram, Facebook, TikTok, Snapchat…) : la localisation y est souvent bloquée. */
export const inAppBrowser = () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|Snapchat|Line\/|musical_ly/i.test(navigator.userAgent);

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
