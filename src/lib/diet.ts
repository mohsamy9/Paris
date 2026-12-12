import { Fish, Leaf, Utensils, CircleHelp, type LucideIcon } from "lucide-react";
import type { Diet, Place } from "../data/types";

type DietInfo = { label: string; icon: LucideIcon; cssVar: string };

export const DIETS: Record<Diet, DietInfo> = {
  halal: { label: "Halal", icon: Utensils, cssVar: "var(--diet-halal)" },
  poisson: { label: "Poisson", icon: Fish, cssVar: "var(--diet-poisson)" },
  vege: { label: "Végé", icon: Leaf, cssVar: "var(--diet-vege)" },
};

export const UNKNOWN_DIET: DietInfo = {
  label: "À vérifier",
  icon: CircleHelp,
  cssVar: "var(--diet-unknown)",
};

export function dietInfo(p: Place): DietInfo {
  return p.diet ? DIETS[p.diet] : UNKNOWN_DIET;
}

/** Phrase courte qui dit ce qu'on peut manger sans se poser de question. */
export function dietSummary(p: Place): { title: string; detail: string } {
  switch (p.diet) {
    case "halal": {
      const level =
        p.halalLevel === "certifie"
          ? "Halal certifié"
          : p.halalLevel === "options"
            ? "Options halal"
            : "Halal déclaré";
      const detail =
        p.dietNote ??
        (p.halalLevel === "certifie"
          ? "Certification affichée par le restaurant."
          : p.halalLevel === "options"
            ? "Une partie de la carte seulement : demander sur place."
            : "Annoncé par le restaurant, sans certification affichée.");
      return { title: level, detail };
    }
    case "poisson":
      return {
        title: "Tout poisson",
        detail: p.dietNote ?? "Pas de viande à la carte, uniquement poisson et fruits de mer.",
      };
    case "vege":
      return {
        title: "100 % végétarien",
        detail: p.dietNote ?? "Aucune viande ni poisson à la carte.",
      };
    default:
      return {
        title: "Statut à vérifier",
        detail: "On n’a pas encore confirmé si c’est halal, poisson ou végé.",
      };
  }
}
