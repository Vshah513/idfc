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
import interior3 from "@/assets/photos/o3-interior.jpg";
import teaCoffee3 from "@/assets/photos/o3-tea-coffee.jpg";
import snacks3 from "@/assets/photos/o3-snacks.jpg";
import crisps from "@/assets/photos/o3-crisps.jpg";
import drinks3 from "@/assets/photos/o3-drinks.jpg";
import kenyanSpirits from "@/assets/photos/o3-kenyan-spirits.jpg";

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
  interior3: p(interior3, "Shop floor", "Inside IDFC Outlet 3, with lit shelves on the left and a wall of drinks fridges"),
  teaCoffee3: p(teaCoffee3, "Tea, coffee and chocolate", "Lit shelves of Kenyan tea and coffee, nuts and chocolate"),
  snacks3: p(snacks3, "Snacks", "Lit shelves of crisps, chocolate and biscuits"),
  crisps: p(crisps, "Crisps and biscuits", "Lit shelves of crisps, biscuits and sweets"),
  drinks3: p(drinks3, "Fresh and cold", "Row of chilled drinks fridges in IDFC Outlet 3"),
  kenyanSpirits: p(kenyanSpirits, "Spirits", "Shelves of bottled spirits in IDFC Outlet 3"),
} satisfies Record<string, Photo>;

/** Outlet names are placeholders until the client confirms shop names or numbers. */
export const outlets = [
  { id: "outlet-1", name: "Outlet 1", cover: photos.counter, note: "Beside the world clock wall",
    photos: [photos.storefront, photos.counter, photos.souvenirs, photos.apparel, photos.lounge, photos.teaCoffee1, photos.interior1, photos.fragrance, photos.confectionery] },
  { id: "outlet-2", name: "Outlet 2", cover: photos.carvings, note: "Gifts, carvings and jewellery",
    photos: [photos.carvings, photos.spirits, photos.kenyan, photos.snacks2, photos.jewellery, photos.drinks2, photos.interior2] },
  { id: "outlet-3", name: "Outlet 3", cover: photos.interior3, note: "Snacks, tea, coffee and drinks",
    photos: [photos.teaCoffee3, photos.interior3, photos.snacks3, photos.crisps, photos.kenyanSpirits, photos.drinks3] },
];
