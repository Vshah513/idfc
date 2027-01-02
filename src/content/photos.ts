import type { StaticImageData } from "next/image";
import storefront from "@/assets/photos/o1-storefront.jpg";
import clockWall from "@/assets/photos/o1-clock-wall.jpg";
import lounge from "@/assets/photos/o1-lounge.jpg";
import interior1 from "@/assets/photos/o1-interior.jpg";
import souvenirs from "@/assets/photos/o1-souvenirs.jpg";
import apparel from "@/assets/photos/o1-apparel.jpg";
import teaCoffee1 from "@/assets/photos/o1-tea-coffee.jpg";
import fragrance from "@/assets/photos/o1-fragrance.jpg";
import confectionery from "@/assets/photos/o1-confectionery.jpg";
import counter from "@/assets/photos/o1-counter.jpg";
import interior2 from "@/assets/photos/o2-interior.jpg";
import spirits from "@/assets/photos/o2-spirits.jpg";
import carvings from "@/assets/photos/o2-carvings.jpg";
import kenyan from "@/assets/photos/o2-kenyan.jpg";
import figures from "@/assets/photos/o2-figures.jpg";
import shopfront from "@/assets/photos/o1-shopfront.jpg";
import jewellery from "@/assets/photos/o2-jewellery.jpg";
import snacks2 from "@/assets/photos/o2-snacks.jpg";
import drinks2 from "@/assets/photos/o2-drinks.jpg";
import shopfront3 from "@/assets/photos/o3-shopfront.jpg";
import fragranceJewellery from "@/assets/photos/o3-fragrance-jewellery.jpg";
import counter3 from "@/assets/photos/o3-counter.jpg";
import fragrance3 from "@/assets/photos/o3-fragrance.jpg";
import souvenirCase from "@/assets/photos/o3-souvenir-case.jpg";
import gifts3 from "@/assets/photos/o3-gifts.jpg";
import entrance3 from "@/assets/photos/o3-entrance.jpg";
import floorTall3 from "@/assets/photos/o3-floor-tall.jpg";
import figures3 from "@/assets/photos/o3-figures.jpg";
import jewellery3 from "@/assets/photos/o3-jewellery.jpg";
import drums3 from "@/assets/photos/o3-drums.jpg";
import chocolate4 from "@/assets/photos/o4-chocolate.jpg";
import interior4 from "@/assets/photos/o4-interior.jpg";
import drinks4 from "@/assets/photos/o4-drinks.jpg";
import snacks4 from "@/assets/photos/o4-snacks.jpg";
import teaCoffee4 from "@/assets/photos/o4-tea-coffee.jpg";
import shopfront4 from "@/assets/photos/o4-shopfront.jpg";

export interface Photo {
  src: StaticImageData;
  alt: string;
  caption: string;
}
const p = (src: StaticImageData, caption: string, alt: string): Photo => ({ src, caption, alt });

export const photos = {
  storefront: p(storefront, "Shopfront and world clock wall", "IDFC duty-free shopfront at Moi International Airport, Mombasa, beside a wall-sized block map of the world with city clocks"),
  clockWall: p(clockWall, "World clock wall", "Block map of the world with digital clocks for Mombasa, Mumbai, Tokyo and other cities outside an IDFC outlet"),
  lounge: p(lounge, "Departures lounge", "The world clock wall and IDFC Duty Free sign seen from the airport departures lounge"),
  interior1: p(interior1, "Shop floor", "Inside IDFC Outlet 1, with the service counter on the left and shelves of snacks, tea and gifts"),
  souvenirs: p(souvenirs, "Souvenir shelves", "Shelves of Kenyan mugs, soapstone, beadwork, carvings and leather souvenirs"),
  apparel: p(apparel, "Kenya T-shirts", "Folded Kenya T-shirts and kikoi cloths on display"),
  teaCoffee1: p(teaCoffee1, "Kenyan tea and coffee", "Shelves of packaged Kenyan tea and coffee"),
  fragrance: p(fragrance, "Fragrances", "Boxed international fragrances on shelves"),
  confectionery: p(confectionery, "Nuts and confectionery", "Shelves of nuts, chocolate and confectionery with Kenyan coffee beside them"),
  counter: p(counter, "Service counter", "Service counter and long shelved wall inside IDFC Outlet 1"),
  interior2: p(interior2, "Shop floor", "Inside IDFC Outlet 2, with clothing in the centre, drinks and snacks on the left and shelves along the wall"),
  spirits: p(spirits, "Wines and spirits", "Shelves of bottled spirits in IDFC Outlet 2"),
  carvings: p(carvings, "African carvings", "Wood carvings, figures, beadwork and framed art on lit shelves"),
  kenyan: p(kenyan, "Souvenir plates, nuts and Kenyan tea", "Painted Kenya souvenir plates above packaged nuts, dried hibiscus and boxes of Kericho Gold tea"),
  figures: p(figures, "Carved and painted figures", "Glass shelves of framed art, carved figures, painted animals and soapstone"),
  shopfront: p(shopfront, "Outlet 1", "The IDFC shopfront at Moi International Airport, Mombasa, under the sign International Duty Free Complex"),
  jewellery: p(jewellery, "Jewellery case", "Glass display case with silver chains and necklaces"),
  snacks2: p(snacks2, "Chocolate and snacks", "Wooden shelves of chocolate, sweets and crisps"),
  drinks2: p(drinks2, "Chilled drinks", "Tall glass fridges stocked with soft drinks, juice and water"),
  shopfront3: p(shopfront3, "Shopfront", "IDFC Outlet 3 seen from the lounge, with lit shelves, a blue globe and djembe drums in its windows"),
  fragranceJewellery: p(fragranceJewellery, "Fragrance and jewellery", "Glass cases of rings, chains and bracelets in front of lit fragrance shelves"),
  counter3: p(counter3, "Gift wall and counter", "Glass counter in front of dark wooden shelves of carved figures, plates and Kenya mugs"),
  fragrance3: p(fragrance3, "Fragrance wall", "Lit glass shelves of boxed international fragrances along one wall"),
  souvenirCase: p(souvenirCase, "Souvenir case", "Glass case of beaded, carved and painted Kenyan souvenirs"),
  gifts3: p(gifts3, "Shop floor", "Inside IDFC Outlet 3, with a wooden wall of African figures, a souvenir case, jewellery and fragrances"),
  entrance3: p(entrance3, "Open doorway", "The open doorway of IDFC Outlet 3 between two lit windows, one with a blue globe and one with djembe drums"),
  floorTall3: p(floorTall3, "Shop floor", "Inside IDFC Outlet 3, with a wooden wall of African figures above a glass case of souvenirs"),
  figures3: p(figures3, "African figures", "Wooden shelves of bronze and painted African figures, among them a giraffe and a lion"),
  jewellery3: p(jewellery3, "Jewellery cases", "Glass cases of rings, chains and bracelets"),
  drums3: p(drums3, "Djembe drums", "Two djembe drums in the window of IDFC Outlet 3, with travel cushions on top"),
  chocolate4: p(chocolate4, "Chocolate and confectionery", "Lit shelves of chocolate, biscuits and sweets"),
  interior4: p(interior4, "Shop floor", "Inside IDFC Outlet 4, with lit shelves of snacks, chocolate and tea beside drinks fridges"),
  drinks4: p(drinks4, "Fresh and cold", "Drinks fridges stocked with soft drinks, juice and water in IDFC Outlet 4"),
  snacks4: p(snacks4, "Chocolate and snacks", "Lit shelves of crisps, chocolate, biscuits and sweets"),
  teaCoffee4: p(teaCoffee4, "Kenyan tea and coffee", "Lit shelves of Kericho Gold tea and packaged Kenyan coffee"),
  shopfront4: p(shopfront4, "Shopfront", "IDFC Outlet 4 through its glass front, with lit shelves on both sides and drinks fridges at the back"),
} satisfies Record<string, Photo>;

/** Outlet names are placeholders until the client confirms shop names or numbers. */
export const outlets = [
  { id: "outlet-1", name: "Outlet 1", cover: photos.counter, note: "Beside the world clock wall",
    photos: [photos.storefront, photos.counter, photos.souvenirs, photos.apparel, photos.lounge, photos.teaCoffee1, photos.interior1, photos.fragrance, photos.confectionery] },
  { id: "outlet-2", name: "Outlet 2", cover: photos.carvings, note: "Gifts, carvings and jewellery",
    photos: [photos.carvings, photos.spirits, photos.kenyan, photos.snacks2, photos.jewellery, photos.drinks2, photos.interior2] },
  { id: "outlet-3", name: "Outlet 3", cover: photos.shopfront3, note: "Fragrance, jewellery and gifts",
    photos: [photos.shopfront3, photos.fragranceJewellery, photos.counter3, photos.fragrance3, photos.souvenirCase, photos.gifts3] },
  { id: "outlet-4", name: "Outlet 4", cover: photos.shopfront4, note: "Snacks, tea, coffee and drinks",
    photos: [photos.interior4, photos.drinks4, photos.snacks4, photos.teaCoffee4, photos.shopfront4] },
];
