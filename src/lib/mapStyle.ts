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
  park: "#0e2a26",
  water: "#1a2276",
  waterway: "#26309c",
  building: "#0f0f28",
  buildingTop: "#14143a",
  casing: "#0a0a20",
  minor: "#1c1d44",
  major: "#2e3378",
  motorway: "#3d44a8",
  rail: "#17173a",
  border: "#23266a",
  roadLabel: "#b4b7e6",
  placeLabel: "#dcdeff",
  quarterLabel: "#9fa3ff",
  parkLabel: "#7fcfa8",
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
    paint(
      l,
      "text-color",
      /park/.test(id) ? NIGHT.parkLabel : /suburb|hamlet/.test(id) ? NIGHT.quarterLabel : /roadname|water/.test(id) ? NIGHT.roadLabel : NIGHT.placeLabel,
    );
  }
}

/** Plus d'indications sur téléphone : quartiers, rues, parcs visibles plus tôt et en plus gros. */
const DENSER: Record<string, { minzoom: number; size: unknown }> = {
  place_suburbs: { minzoom: 11.5, size: ["interpolate", ["linear"], ["zoom"], 11.5, 11, 13, 13, 15, 15] },
  place_hamlet: { minzoom: 13, size: ["interpolate", ["linear"], ["zoom"], 13, 10.5, 15, 12.5] },
  roadname_major: { minzoom: 12.5, size: ["interpolate", ["linear"], ["zoom"], 13, 10.5, 16, 13] },
  roadname_pri: { minzoom: 12.8, size: ["interpolate", ["linear"], ["zoom"], 13, 10.5, 16, 13] },
  roadname_sec: { minzoom: 13.8, size: ["interpolate", ["linear"], ["zoom"], 14, 10.5, 16, 12.5] },
  roadname_minor: { minzoom: 14.8, size: ["interpolate", ["linear"], ["zoom"], 15, 10, 17, 12] },
  poi_park: { minzoom: 13.5, size: ["interpolate", ["linear"], ["zoom"], 13.5, 10.5, 16, 12.5] },
  poi_stadium: { minzoom: 14.5, size: 10.5 },
};

/** Remplace les noms anglais par les noms français dans une expression de libellé. */
function frenchify(expr: unknown): unknown {
  if (Array.isArray(expr)) return expr.map(frenchify);
  return expr === "name:en" ? "name:fr" : expr;
}

export async function loadStyle(theme: Theme): Promise<StyleSpecification> {
  const res = await fetch(STYLE_URL[theme]);
  if (!res.ok) throw new Error(`style ${res.status}`);
  const style = (await res.json()) as StyleSpecification;
  style.layers = style.layers.filter((l) => !/housenumber/.test(l.id));
  for (const l of style.layers) {
    const d = DENSER[l.id];
    if (d && l.type === "symbol") {
      l.minzoom = d.minzoom;
      (l.layout as Record<string, unknown>)["text-size"] = d.size;
      if (l.id.startsWith("poi_")) {
        const f = (l as { filter?: unknown[] }).filter;
        // on garde le filtre de genre, sans la condition de zoom minimum interne
        if (Array.isArray(f) && f[0] === "all") (l as { filter?: unknown }).filter = f[1];
      }
    }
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
