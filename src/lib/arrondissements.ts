export const ARR_NAMES: Record<number, string> = {
  1: "Louvre", 2: "Bourse", 3: "Temple", 4: "Hôtel-de-Ville", 5: "Panthéon",
  6: "Luxembourg", 7: "Palais-Bourbon", 8: "Élysée", 9: "Opéra", 10: "Entrepôt",
  11: "Popincourt", 12: "Reuilly", 13: "Gobelins", 14: "Observatoire", 15: "Vaugirard",
  16: "Passy", 17: "Batignolles", 18: "Montmartre", 19: "Buttes-Chaumont", 20: "Ménilmontant",
};

export type BBox = [[number, number], [number, number]];

/** Emprise de chaque arrondissement, calculée depuis le GeoJSON. */
export async function loadArrBounds(): Promise<Record<number, BBox>> {
  const res = await fetch("/arrondissements.geojson");
  const fc = (await res.json()) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  const out: Record<number, BBox> = {};
  for (const f of fc.features) {
    let minX = 180, minY = 90, maxX = -180, maxY = -90;
    const walk = (c: unknown): void => {
      if (typeof (c as number[])[0] === "number") {
        const [x, y] = c as number[];
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      } else (c as unknown[]).forEach(walk);
    };
    walk(f.geometry.coordinates);
    out[f.properties!.c_ar as number] = [[minX, minY], [maxX, maxY]];
  }
  return out;
}
