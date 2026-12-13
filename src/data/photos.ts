/**
 * Une photo par enseigne : public/photos/<id>.webp (bandeau) et <id>-s.webp (vignette).
 * - sans `license` : photo du restaurant, prise sur son site officiel (`url`). Elle lui appartient :
 *   la retirer s'il le demande.
 * - avec `license` : illustration libre de droits (Wikimedia Commons), faute de photo officielle ;
 *   la licence demande de citer l'auteur.
 * Pour mettre une photo de Samy, renseigner `photo` dans places.ts : elle passe devant.
 */
export type PhotoCredit = { by: string; license?: string; url: string };

export const PHOTOS: Record<string, PhotoCredit> = {
  "crispy-soul-paris-11": { by: "Crispy Soul", url: "https://crispysoul.fr/" },
  "reys-glaces-marais": { by: "REŸS Glaces Éternelles", url: "https://wearereys.com/" },
  "sanukiya": { by: "Rickard Törnblad", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Udon_noodles_in_a_bowl_in_a_restaurant_in_Hiroshima,_Japan_-_September_2015.jpg" },
  "yoru": { by: "Yoru", url: "https://www.yorumontparnasse.com/" },
  "atelier-durum": { by: "L’Atelier Dürüm", url: "https://latelierdurum.fr/" },
  "wok-saint-germain": { by: "Le Wok Saint Germain", url: "https://www.lewoksaintgermain.com/" },
  "noodle-inn-opera": { by: "田纳西的雨", license: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Bi%C3%A1ng_Bi%C3%A1ng_Mi%C3%A0n_noodles_with_its_Hanzi.jpg" },
  "a-fole-paris-19": { by: "Arnaud 25", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Poulet_yassa_01.jpg" },
  "pocha-montparnasse": { by: "Pocha!", url: "https://pocha-restaurant.fr/" },
  "boneshaker": { by: "Boneshaker Doughnuts", url: "https://boneshakerparis.com/" },
  "neulo": { by: "Nèulo", url: "https://www.neulo.fr/" },
  "creamy-daily": { by: "Ceeseven", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Matcha_Mille_Crepe_with_Ice_Cream.jpg" },
  "ochacafe": { by: "Irvan Ary Maulana", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Matcha_tea_latte_with_rosetta_latte_art.jpg" },
  "tranche-rochechouart": { by: "Tranché", url: "https://www.tranchegroupe.com/" },
  "the-coffee-saint-germain": { by: "The Coffee", url: "https://thecoffee.jp/" },
  "mori-yoshida": { by: "Mori Yoshida", url: "https://moriyoshida.fr/" },
  "cheesy-cakes": { by: "Cheesy Cakes", url: "https://cheesycakes.fr/" },
  "jojos-dough": { by: "Jojo’s Dough", url: "https://jojosdough.fr/" },
  "shodai-matcha": { by: "Shodai Matcha", url: "https://shodaiparis.fr/" },
  "pedone": { by: "Pedone", url: "https://www.pedone-glacier.com/" },
  "rollsy": { by: "Andy Li", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Cinnamon_Roll_-_Burnt,_Poyser_Street,_London_2026-06-04.jpg" },
  "la-creme-de-paris": { by: "La Crème de Paris", url: "https://www.lacremedeparis.com/" },
  "ginko": { by: "Ginko", url: "https://patisserieginko.com/" },
  "hoso-basque": { by: "Hoso Basque", url: "https://hosobasque.com/" },
  "paris-and-co": { by: "Paris & Co", url: "https://boulangerieparisandco.fr/" },
  "artisan-napolitain": { by: "L’Artisan Napolitain", url: "https://artisan-napolitain.fr/" },
  "baba-zulu": { by: "T.Tseng", license: "CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Fried_chicken_(25163375255).jpg" },
  "gumbo-yaya": { by: "Gumbo Yaya", url: "https://3615gumbo.com/" },
  "slak": { by: "Slak", url: "https://www.slakparis.fr/" },
  "la-kazdalerie": { by: "La Kazdalerie", url: "https://www.lakazdalerie.fr/" },
  "red-dumpling": { by: "Emcc83", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Jiaozi_GS_CN.jpg" },
  "junk-montmartre": { by: "Junk", url: "https://www.junkburgers.com/" },
  "grom": { by: "Grom", url: "https://gromgelato.com/" },
  "puffy-cookies": { by: "Puffy Cookies", url: "https://www.puffycookies.fr/" },
  "the-smoked-meat": { by: "The Smoked Meat", url: "https://www.thesmokedmeat.fr/" },
  "momo-house": { by: "Momo House", url: "https://momo-house.fr/" },
  "ozlem": { by: "Özlem", url: "https://ozlemdoner-paris.com/" },
  "chez-ibo": { by: "E4024", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Adana_kebab_in_Ankara.jpg" },
  "il-etait-un-burger": { by: "Acabashi", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Cheeseburger_with_onions_at_Hatfield_Heath_Festival_2017.jpg" },
  "bo-et-mie": { by: "BO&MIE", url: "https://www.boetmie.com/" },
  "numidia": { by: "Numidia", url: "https://restaurantnumidia.fr/" },
  "assanabel": { by: "Assanabel", url: "https://www.assanabelparis.com/" },
  "kafkaf": { by: "Kafkaf", url: "https://www.kafkaf.fr/" },
  "kbg": { by: "Jo Hanshin", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Korean_Barbecue,_Beef.jpg" },
  "bontemps": { by: "Bontemps", url: "https://bontemps.paris/" },
  "new-aqib": { by: "New Aqib", url: "https://www.newaqib.fr/" },
  "maza": { by: "Maza", url: "https://mazaparis.fr/" },
  "santa-lyna": { by: "Santa Lyna", url: "https://thehungryfamily.com/" },
  "o-sha": { by: "Rhododendrites", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Souffe_pancakes_(76653).jpg" },
  "creme": { by: "Crème", url: "https://fr.cremelondon.com/" },
  "le-cedre": { by: "Le Cèdre", url: "https://www.lecedreparis.fr/" },
};
