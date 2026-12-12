import type { LayerSpecification, StyleSpecification } from "maplibre-gl";
import type { Theme } from "./theme";

/** Fonds de carte CARTO (gratuits, sans clé) : Dark Matter en sombre, Voyager en clair. */
export const STYLE_URL: Record<Theme, string> = {
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  light: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
};

/** Police des libellés du fond, réutilisée pour nos numéros d'arrondissement. */
export const MAP_FONT = ["Montserrat SemiBold", "Open Sans Bold", "Noto Sans Regular"];

/** Nuit nerazzurra : noir bleuté, eau indigo, routes bleu ardoise, libellés lavande. */
const NIGHT = {
  land: "#07071a",
  residential: "#09091f",
  park: "#0b1726",
  water: "#141a5c",
  waterway: "#1d2586",
  building: "#0f0f28",
  buildingTop: "#14143a",
  casing: "#0a0a20",
  minor: "#191a3b",
  major: "#24285a",
  motorway: "#30358a",
  rail: "#17173a",
  border: "#23266a",
  roadLabel: "#8e91c9",
  placeLabel: "#c5c8f7",
  halo: "#07071a",
};

function paint(l: LayerSpecification, key: string, value: unknown) {
  const p = ((l as { paint?: Record<string, unknown> }).paint ??= {});
  p[key] = value;
}

function night(l: LayerSpecification) {
  const id = l.id;
  if (l.type === "background") return paint(l, "background-color", NIGHT.land);
  if (l.type === "fill") {
    if (id === "water") return paint(l, "fill-color", NIGHT.water);
    if (id === "landuse_residential") return paint(l, "fill-color", NIGHT.residential);
    if (/landcover|park|landuse/.test(id)) return paint(l, "fill-color", NIGHT.park);
    if (id === "building") return paint(l, "fill-color", NIGHT.building);
    if (id === "building-top") {
      paint(l, "fill-color", NIGHT.buildingTop);
      paint(l, "fill-outline-color", NIGHT.land);
    }
    return;
  }
  if (l.type === "line") {
    if (id === "waterway") return paint(l, "line-color", NIGHT.waterway);
    if (/boundary/.test(id)) return paint(l, "line-color", NIGHT.border);
    if (/rail/.test(id)) return paint(l, "line-color", NIGHT.rail);
    if (/_case/.test(id)) return paint(l, "line-color", NIGHT.casing);
    if (/mot|trunk/.test(id)) return paint(l, "line-color", NIGHT.motorway);
    if (/pri|sec/.test(id)) return paint(l, "line-color", NIGHT.major);
    if (/minor|service|path/.test(id)) return paint(l, "line-color", NIGHT.minor);
    return;
  }
  if (l.type === "symbol") {
    paint(l, "text-halo-color", NIGHT.halo);
    paint(l, "text-color", /roadname|water/.test(id) ? NIGHT.roadLabel : NIGHT.placeLabel);
  }
}

/** Remplace les noms anglais par les noms français dans une expression de libellé. */
function frenchify(expr: unknown): unknown {
  if (Array.isArray(expr)) return expr.map(frenchify);
  return expr === "name:en" ? "name:fr" : expr;
}

export async function loadStyle(theme: Theme): Promise<StyleSpecification> {
  const res = await fetch(STYLE_URL[theme]);
  if (!res.ok) throw new Error(`style ${res.status}`);
  const style = (await res.json()) as StyleSpecification;
  style.layers = style.layers.filter((l) => !/^poi_stadium|housenumber/.test(l.id));
  for (const l of style.layers) {
    if (theme === "dark") night(l);
    if (l.type === "symbol" && l.layout?.["text-field"]) {
      (l.layout as Record<string, unknown>)["text-field"] = frenchify(l.layout["text-field"]);
    }
    // Les arrondissements sont dessinés par nous : on retire les libellés « 1er Arrondissement » du fond
    if (l.type === "symbol" && l.id.startsWith("place_")) {
      const f = (l as { filter?: unknown }).filter;
      (l as { filter?: unknown }).filter = [
        "all",
        f ?? true,
        ["!", ["in", "rrondissement", ["coalesce", ["get", "name:fr"], ["get", "name"], ""]]],
      ];
    }
  }
  return style;
}
