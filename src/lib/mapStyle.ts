import type { Theme } from "./theme";

/** Mapbox Standard : un seul style, réglé différemment pour chaque thème. */
export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
export const MAP_STYLE = "mapbox://styles/mapbox/standard";

/** Police des libellés du fond, réutilisée pour nos numéros d'arrondissement. */
export const MAP_FONT = ["DIN Pro Bold", "Arial Unicode MS Bold"];

const COMMON = {
  // Densité réglée par catégorie : les restaurants de Mapbox feraient concurrence à nos pins, on les masque
  densityModePointOfInterestLabels: "categorical",
  densityFoodPointOfInterestLabels: 0,
  densityLodgingPointOfInterestLabels: 1,
  densityAutomotivePointOfInterestLabels: 0,
  densityServicePointOfInterestLabels: 1,
  densityShopPointOfInterestLabels: 1,
  showPointOfInterestLabels: true,
  showTransitLabels: true,
  showPlaceLabels: true,
  showRoadLabels: true,
  // Les icônes de monuments n'ont que des noms anglais (« Eiffel Tower ») : on garde les libellés classiques, en français
  showLandmarkIcons: false,
  showLandmarkIconLabels: false,
  // Carte vue du dessus (ni inclinaison ni rotation) : le relief 3D ne se verrait pas et coûte cher sur téléphone
  show3dObjects: false,
  show3dBuildings: false,
  show3dTrees: false,
  show3dLandmarks: false,
  showPedestrianRoads: false,
};

/** Réglages du fond par thème (noms des propriétés du style Standard). */
export const BASEMAP: Record<Theme, Record<string, unknown>> = {
  // Nuit nerazzurra : noir bleuté, eau et routes bleues, libellés clairs
  dark: {
    ...COMMON,
    lightPreset: "night",
    theme: "default",
    colorLand: "hsl(240, 45%, 9%)",
    colorWater: "hsl(240, 85%, 34%)",
    colorGreenspace: "hsl(160, 35%, 16%)",
    colorRoads: "hsl(240, 35%, 34%)",
    colorTrunks: "hsl(240, 55%, 45%)",
    colorMotorways: "hsl(240, 70%, 55%)",
    colorBuildings: "hsl(240, 30%, 18%)",
    colorPlaceLabels: "hsl(240, 100%, 92%)",
    colorRoadLabels: "hsl(240, 40%, 80%)",
    colorAdminBoundaries: "hsl(240, 100%, 65%)",
    colorCommercial: "hsl(240, 35%, 13%)",
    colorEducation: "hsl(240, 35%, 13%)",
    colorMedical: "hsl(240, 35%, 13%)",
    colorIndustrial: "hsl(240, 25%, 12%)",
  },
  // Jour : couleurs d'origine du style Standard (remises explicitement après le thème sombre)
  light: {
    ...COMMON,
    lightPreset: "day",
    theme: "default",
    colorLand: "hsl(20, 20%, 95%)",
    colorWater: "hsl(200, 100%, 80%)",
    colorGreenspace: "hsl(115, 60%, 84%)",
    colorRoads: "hsl(224, 25%, 80%)",
    colorTrunks: "hsl(235, 20%, 70%)",
    colorMotorways: "hsl(214, 23%, 70%)",
    colorBuildings: "hsl(40, 43%, 93%)",
    colorPlaceLabels: "hsl(0, 0%, 0%)",
    colorRoadLabels: "hsl(0, 0%, 25%)",
    colorAdminBoundaries: "hsl(345, 100%, 70%)",
    colorCommercial: "hsla(24, 100%, 94%, 1)",
    colorEducation: "hsl(40, 50%, 88%)",
    colorMedical: "hsl(0, 50%, 92%)",
    colorIndustrial: "hsl(230, 15%, 92%)",
  },
};
