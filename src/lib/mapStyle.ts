import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";

export const BASE_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

const FR_NAME: ExpressionSpecification = ["coalesce", ["get", "name:fr"], ["get", "name"]];

/**
 * Palette épurée façon applis de VTC (Uber, Bolt) : fond gris clair neutre,
 * routes blanches, eau bleu pâle, parcs vert doux, libellés gris.
 * Les couleurs vives sont laissées aux pins.
 */
const C = {
  land: "#f1f1ef",
  residential: "#eeeeec",
  park: "#d6ead0",
  wood: "#cde5c6",
  pitch: "#dcedd6",
  hospital: "#efe9ec",
  school: "#eeede8",
  water: "#b8d6f2",
  waterLabel: "#6f8fae",
  building: "#e4e4e1",
  buildingLine: "#dadad6",
  minor: "#ffffff",
  minorCasing: "#e1e1dd",
  major: "#ffffff",
  majorCasing: "#d4d4cf",
  motorway: "#fdf3d1",
  motorwayCasing: "#e6d7a6",
  rail: "#dcdcd8",
  roadLabel: "#8c8c88",
  placeLabel: "#8a8a86",
};

const HIDDEN = /^(poi|airport|aeroway|building-3d|highway-shield|road_shield|natural_earth|boundary|road_one_way|.*rail_hatching|.*transit_rail)/;

function paint(layer: LayerSpecification, key: string, value: unknown) {
  (layer as { paint?: Record<string, unknown> }).paint ??= {};
  (layer as { paint: Record<string, unknown> }).paint[key] = value;
}

function recolor(l: LayerSpecification) {
  const id = l.id;
  if (id === "background") return paint(l, "background-color", C.land);
  if (id === "landuse_residential") return paint(l, "fill-color", C.residential);
  if (id === "park" || id === "landcover_grass") {
    paint(l, "fill-color", C.park);
    if (id === "park") paint(l, "fill-outline-color", C.park);
    return;
  }
  if (id === "park_outline") return paint(l, "line-color", C.park);
  if (id === "landcover_wood") return paint(l, "fill-color", C.wood);
  if (/landuse_(pitch|track|cemetery)/.test(id)) return paint(l, "fill-color", C.pitch);
  if (id === "landuse_hospital") return paint(l, "fill-color", C.hospital);
  if (id === "landuse_school") return paint(l, "fill-color", C.school);
  if (id === "water") return paint(l, "fill-color", C.water);
  if (id.startsWith("waterway_") && l.type === "line") return paint(l, "line-color", C.water);
  if (/water.*label/.test(id)) return paint(l, "text-color", C.waterLabel);
  if (id === "building") {
    paint(l, "fill-color", C.building);
    paint(l, "fill-outline-color", C.buildingLine);
    return;
  }
  if (l.type === "line" && /^(road|bridge|tunnel)_/.test(id)) {
    const casing = id.endsWith("_casing");
    if (/rail/.test(id)) return paint(l, "line-color", C.rail);
    if (/motorway/.test(id)) return paint(l, "line-color", casing ? C.motorwayCasing : C.motorway);
    if (/trunk|primary/.test(id)) return paint(l, "line-color", casing ? C.majorCasing : C.major);
    if (/secondary|tertiary|_link|minor|street|service|track|path|pedestrian/.test(id))
      return paint(l, "line-color", casing ? C.minorCasing : C.minor);
  }
  if (id.startsWith("highway-name")) return paint(l, "text-color", C.roadLabel);
  if (id === "label_other") return paint(l, "text-color", C.placeLabel);
}

export async function loadBrightStyle(): Promise<StyleSpecification> {
  const res = await fetch(BASE_STYLE_URL);
  if (!res.ok) throw new Error(`style ${res.status}`);
  const style = (await res.json()) as StyleSpecification;
  style.layers = style.layers.filter((l) => !HIDDEN.test(l.id));
  for (const l of style.layers) {
    recolor(l);
    // Les arrondissements sont dessinés par nous : on retire les libellés « 9e arrondissement » du fond
    if (l.id === "label_other") {
      const f = (l as { filter?: unknown }).filter;
      (l as { filter?: unknown }).filter = ["all", f ?? true, ["!", ["in", "rrondissement", ["coalesce", ["get", "name:fr"], ["get", "name"], ""]]]];
    }
    if (l.type === "symbol") {
      const field = JSON.stringify(l.layout?.["text-field"] ?? "");
      if (/name/.test(field)) (l.layout as Record<string, unknown>)["text-field"] = FR_NAME;
    }
  }
  return style;
}
