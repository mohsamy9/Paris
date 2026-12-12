/** Le genre d'endroit : ce qu'on va y faire. */
export type Category = "restaurant" | "street-food" | "brunch" | "dessert" | "cafe";

/**
 * Halal : "certifie" = on connaît l'organisme de certification.
 * C'est ce statut qui fait apparaître l'adresse dans le filtre Halal.
 */
export type HalalStatus = "certifie" | "declare" | "options" | "non" | "inconnu";

export type Place = {
  id: string;
  name: string;
  category: Category;
  halal: { status: HalalStatus; certifier?: string; note?: string };
  /** Carte entièrement poisson ou entièrement végétarienne */
  menu?: "poisson" | "vege";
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
  /** Photo dans public/photos/, ex. "/photos/yoru.jpg" */
  photo?: string;
};
