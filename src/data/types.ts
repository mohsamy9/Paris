/** Le genre d'endroit : ce qu'on va y faire. */
export type Category = "restaurant" | "street-food" | "brunch" | "dessert" | "cafe";

/**
 * Halal : "certifie" = on connaît l'organisme de certification.
 * C'est ce statut qui fait apparaître l'adresse dans le filtre Halal.
 */
/** Type de cuisine : sert au filtre « Cuisine ». */
export type Cuisine =
  | "turque" | "libanaise" | "maghrebine" | "africaine" | "indienne"
  | "japonaise" | "coreenne" | "chinoise" | "thai" | "vietnamienne" | "tibetaine"
  | "italienne" | "americaine" | "mexicaine" | "francaise" | "sucre";

export type HalalStatus = "certifie" | "declare" | "options" | "non" | "inconnu";

export type Place = {
  id: string;
  /** Identifiant commun à toutes les boutiques d'une même enseigne */
  brand: string;
  name: string;
  category: Category;
  halal: { status: HalalStatus; certifier?: string; note?: string };
  cuisine: Cuisine;
  /** Ce qu'on y mange, en clair : « Udon », « Waffle burgers et poulet frit » */
  specialty: string;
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
  /** Photo dans public/photos/, ex. "/photos/yoru.jpg" */
  photo?: string;
};

/** Autre boutique d'une enseigne : seul le lieu change. */
export type Branch = Pick<Place, "id" | "address" | "arrondissement" | "lat" | "lng">;

/** Ce qu'on écrit dans places.ts : une enseigne, son adresse principale et ses autres boutiques. */
export type Brand = Omit<Place, "brand"> & { branches?: Branch[] };
