/*
 * Service worker de Samy in Paris : l'app s'ouvre et garde ses adresses et photos sans connexion.
 * - Pages : réseau d'abord, la dernière version gardée sinon.
 * - Fichiers du site (code, photos, geojson) et polices Google : servis depuis le cache, mis à jour en fond.
 * - /api (comptes) et Mapbox : jamais mis en cache ici (Mapbox gère son propre cache de tuiles).
 * Changer VERSION vide les anciens caches au déploiement suivant.
 */
const VERSION = "v1";
const CACHE = `samyinparis-${VERSION}`;
const PRECACHE = ["/", "/manifest.webmanifest", "/icon-192.png", "/arrondissements.geojson", "/arrondissements-centres.geojson"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("samyinparis-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put("/", res.clone());
    return res;
  } catch {
    return (await cache.match("/")) ?? Response.error();
  }
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(event.request);
  const update = fetch(event.request)
    .then((res) => {
      if (res.ok || res.type === "opaque") cache.put(event.request, res.clone());
      return res;
    })
    .catch(() => cached ?? Response.error());
  if (cached) {
    event.waitUntil(update.catch(() => {}));
    return cached;
  }
  return update;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith("/api/")) return;
    // Toutes les routes renvoient index.html (vercel.json) : une seule page à garder
    if (request.mode === "navigate") return event.respondWith(networkFirst(request));
    return event.respondWith(staleWhileRevalidate(event));
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    return event.respondWith(staleWhileRevalidate(event));
  }
});
