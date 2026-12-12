export type Diet = "halal" | "poisson" | "vege";

/** Précision sur le halal, utile pour décider où aller. */
export type HalalLevel = "certifie" | "declare" | "options";

export type Place = {
  id: string;
  name: string;
  /** null = pas encore vérifié */
  diet: Diet | null;
  halalLevel?: HalalLevel;
  /** Organisme ou précision libre, ex. "AVS", "viande halal sauf canard" */
  dietNote?: string;
  cuisine: string;
  address: string;
  arrondissement: number;
  lat: number;
  lng: number;
  /** 1 = moins de 15 €, 2 = 15 à 30 €, 3 = plus de 30 € par personne */
  price: 1 | 2 | 3;
  priceNote?: string;
  status: "teste" | "a-tester";
  /** Note sur 5, seulement si testé */
  rating?: number;
  review?: string;
  tags: string[];
  links?: { website?: string; instagram?: string };
};
