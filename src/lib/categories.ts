import {
  BadgeCheck, Coffee, Croissant, Fish, IceCreamCone, Leaf, Sandwich, UtensilsCrossed, type LucideIcon,
} from "lucide-react";
import type { Category, Place } from "../data/types";

type Info = { label: string; short: string; icon: LucideIcon; color: string };

/** Couleurs nerazzurre : bleu nuit violacé, noir, et leurs nuances. */
export const CATEGORIES: Record<Category, Info> = {
  restaurant: { label: "Restaurants", short: "Restaurant", icon: UtensilsCrossed, color: "var(--cat-restaurant)" },
  "street-food": { label: "Street food", short: "Street food", icon: Sandwich, color: "var(--cat-street)" },
  brunch: { label: "Brunch", short: "Brunch", icon: Croissant, color: "var(--cat-brunch)" },
  dessert: { label: "Desserts", short: "Dessert", icon: IceCreamCone, color: "var(--cat-dessert)" },
  cafe: { label: "Cafés & thé", short: "Café", icon: Coffee, color: "var(--cat-cafe)" },
};

export const MENUS = {
  poisson: { label: "Poisson", icon: Fish },
  vege: { label: "Végé", icon: Leaf },
} as const;

export const HalalIcon = BadgeCheck;

export const cat = (p: Place) => CATEGORIES[p.category];
export const isHalalCertified = (p: Place) => p.halal.status === "certifie";

export function halalSummary(p: Place): { title: string; detail: string; tone: "gold" | "blue" | "muted" } {
  const h = p.halal;
  switch (h.status) {
    case "certifie":
      return {
        title: h.certifier ? `Halal certifié ${h.certifier}` : "Halal certifié",
        detail: h.note ?? "Certification affichée par l’établissement.",
        tone: "gold",
      };
    case "declare":
      return { title: "Halal déclaré", detail: h.note ?? "Annoncé par l’établissement, sans organisme de certification connu.", tone: "blue" };
    case "options":
      return { title: "Options halal", detail: h.note ?? "Une partie de la carte seulement : demander sur place.", tone: "blue" };
    case "non":
      return {
        title: "Pas halal",
        detail: h.note ?? (p.menu === "poisson" ? "Mais tout est poisson à la carte." : p.menu === "vege" ? "Mais tout est végétarien à la carte." : "La viande servie n’est pas halal."),
        tone: "muted",
      };
    default:
      return { title: "Halal à vérifier", detail: h.note ?? "On n’a pas encore vérifié pour cette adresse.", tone: "muted" };
  }
}
