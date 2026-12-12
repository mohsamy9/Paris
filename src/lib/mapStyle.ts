import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";

export const BASE_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

const FR_NAME: ExpressionSpecification = ["coalesce", ["get", "name:fr"], ["get", "name"]];

/** Palette claire aux couleurs nerazzurre : eau bleue, grands axes jaunes, libellés indigo. */
const C = {
  land: "#f5f6fb",
  residential: "#eff1fa",
  park: "#c6eac4",
  wood: "#b4e0b2",
  pitch: "#d3f0cf",
  hospital: "#f4e9fb",
  school: "#eef0ff",
  water: "#8db2ff",
  waterLabel: "#1b1d73",
  building: "#e9ebf5",
  buildingLine: "#dadeee",
  minor: "#ffffff",
  minorCasing: "#d9dcee",
  major: "#ffe27a",
  majorCasing: "#efc443",
  motorway: "#ffd347",
  motorwayCasing: "#dfae2b",
  rail: "#d0d3e6",
  roadLabel: "#5d6080",
  placeLabel: "#3a3fa8",
};

const HIDDEN = /^(poi|airport|aeroway|building-3d|highway-shield|road_shield|natural_earth|boundary)/;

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
    if (l.type === "symbol") {
      const field = JSON.stringify(l.layout?.["text-field"] ?? "");
      if (/name/.test(field)) (l.layout as Record<string, unknown>)["text-field"] = FR_NAME;
    }
  }
  return style;
}
