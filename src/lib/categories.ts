import {
  BadgeCheck, Coffee, Croissant, IceCreamCone, Sandwich, UtensilsCrossed, type LucideIcon,
} from "lucide-react";
import type { Category, Cuisine, Place } from "../data/types";

type Info = { label: string; short: string; icon: LucideIcon; color: string };

/** Couleurs nerazzurre : bleu nuit violacé, noir, et leurs nuances. */
export const CATEGORIES: Record<Category, Info> = {
  restaurant: { label: "Restaurants", short: "Restaurant", icon: UtensilsCrossed, color: "var(--cat-restaurant)" },
  "street-food": { label: "Street food", short: "Street food", icon: Sandwich, color: "var(--cat-street)" },
  brunch: { label: "Brunch", short: "Brunch", icon: Croissant, color: "var(--cat-brunch)" },
  dessert: { label: "Desserts", short: "Dessert", icon: IceCreamCone, color: "var(--cat-dessert)" },
  cafe: { label: "Cafés & thé", short: "Café", icon: Coffee, color: "var(--cat-cafe)" },
};

/** Cuisines, dans l'ordre d'affichage du filtre. */
export const CUISINES: Record<Cuisine, { label: string; hint: string }> = {
  turque: { label: "Turque", hint: "Kebab, dürüm, pide" },
  libanaise: { label: "Libanaise", hint: "Mezzés, chawarma, falafel" },
  maghrebine: { label: "Maghrébine", hint: "Couscous, tajine, grillades" },
  africaine: { label: "Africaine", hint: "Yassa, mafé, alloco" },
  indienne: { label: "Indienne & pakistanaise", hint: "Curry, biryani, naan" },
  japonaise: { label: "Japonaise", hint: "Ramen, udon, sushi" },
  coreenne: { label: "Coréenne", hint: "Barbecue, bibimbap" },
  chinoise: { label: "Chinoise", hint: "Nouilles, raviolis" },
  thai: { label: "Thaï", hint: "Pad thaï, curry vert" },
  vietnamienne: { label: "Vietnamienne", hint: "Phở, bò bún, bánh mì" },
  tibetaine: { label: "Tibétaine & népalaise", hint: "Momos, thukpa" },
  italienne: { label: "Italienne", hint: "Pizza, pâtes" },
  americaine: { label: "Américaine", hint: "Burger, poulet frit" },
  mexicaine: { label: "Mexicaine", hint: "Tacos, burritos" },
  francaise: { label: "Française", hint: "Bistrot, brasserie" },
  sucre: { label: "Sucré", hint: "Glaces, pâtisseries, gaufres" },
};

/** Les deux grandes familles ; cafés et matcha comptent avec le sucré. */
export type Taste = "sale" | "sucre";
export const taste = (p: Place): Taste => (p.cuisine === "sucre" ? "sucre" : "sale");
export const TASTES: Record<Taste, string> = { sale: "Salé", sucre: "Sucré" };

export const cuisineLabel = (p: Place) => CUISINES[p.cuisine].label;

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
        detail: h.note ?? "La viande servie n’est pas halal.",
        tone: "muted",
      };
    default:
      return { title: "Halal à vérifier", detail: h.note ?? "Pas encore vérifié pour cette adresse.", tone: "muted" };
  }
}
