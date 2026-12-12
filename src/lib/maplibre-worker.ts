import { setWorkerUrl } from "maplibre-gl";
// Vite bundle le worker (avec ses dépendances) et nous donne son URL finale.
// Sans ça, MapLibre cherche son worker à côté de son propre fichier, qui n'existe plus après le build.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

setWorkerUrl(workerUrl);
