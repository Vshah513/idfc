import type { EnquiryType } from "./site";
import { photos, type Photo } from "./photos";

/** Present and future are never mixed: every business line carries one of these. */
export type Status = "Operating today" | "Open to enquiries" | "Under exploration";

export const business: { short: string; title: string; text: string; status: Status; href: string; action: string }[] = [
  { short: "Airport retail", title: "Airport Retail & Duty‑Free Operations", text: "Four outlets serving travellers in the departures lounge at Moi International Airport, Mombasa.", status: "Operating today", href: "/retail", action: "See our outlets" },
  { short: "Consumer goods", title: "Consumer Products & Retail", text: "Travel essentials, refreshments, confectionery, fragrances and other everyday products.", status: "Operating today", href: "/products", action: "See the range" },
  { short: "African gifts", title: "Kenyan & African Gifts, Souvenirs and Merchandise", text: "Handicrafts, carvings, clothing, tea, coffee and locally produced gifts.", status: "Operating today", href: "/products#kenyan-african", action: "See the range" },
  { short: "Brand supply", title: "International Brands & Product Supply", text: "Supply and distribution relationships with manufacturers, brand owners and authorised distributors.", status: "Open to enquiries", href: "/products#suppliers", action: "Become a supplier" },
  { short: "Partnerships", title: "Investment & Strategic Partnerships", text: "Investment in IDFC and its growth, and local partnerships for businesses exploring Kenya.", status: "Open to enquiries", href: "/partnerships", action: "See how" },
  { short: "Bonded trade", title: "Bonded Warehousing & International Trade Opportunities", text: "Warehousing, import, export and distribution, subject to the required licences and approvals.", status: "Under exploration", href: "/partnerships#areas", action: "See the areas" },
];

export const retailCategories = [
  { title: "Wines & Spirits", text: "A selection of international and locally produced beverages, including whisky, gin, vodka, rum, liqueurs and wines." },
  { title: "Tobacco Products", text: "A range of recognised tobacco brands, supplied and handled in accordance with applicable laws and regulatory requirements." },
  { title: "Fragrances & Perfumes", text: "Selected international fragrances and perfumes." },
  { title: "Cosmetics & Personal Care", text: "Beauty, cosmetic and personal care products, where available." },
  { title: "Confectionery & Snacks", text: "Chocolates, biscuits, sweets, crisps, nuts and other packaged snacks." },
  { title: "Beverages & Refreshments", text: "Soft drinks, bottled water, juices, energy drinks and other refreshments." },
  { title: "Jewellery & Watches", text: "Selected jewellery, watches and personal accessories." },
  { title: "African Gifts & Souvenirs", text: "Kenyan and African-inspired gifts, handicrafts, carvings, decorative items, clothing and locally produced merchandise." },
  { title: "Kenyan Products", text: "Tea, coffee and other speciality products that showcase Kenya." },
];

export const productCategories: { title: string; photo?: Photo; pos?: string; text?: string }[] = [
  { title: "African Gifts, Crafts & Souvenirs", photo: photos.souvenirs },
  { title: "Kenyan Tea, Coffee & Speciality Products", photo: photos.teaCoffee3 },
  { title: "Clothing, Accessories & Travel Essentials", photo: photos.apparel },
  { title: "Jewellery & Watches", photo: photos.jewellery },
  { title: "Perfumes & Fragrances", photo: photos.fragrance },
  { title: "Wines, Spirits & Beverages", photo: photos.drinks3, pos: "92% 60%" },
  { title: "Cosmetics & Beauty Products", text: "Beauty, cosmetic and personal care products, where available." },
  { title: "Chocolates & Confectionery", photo: photos.snacks2 },
  { title: "Snacks & Refreshments", photo: photos.crisps },
  { title: "Tobacco Products", text: "Supplied and handled in accordance with applicable laws and regulatory requirements." },
];

export const values = [
  { title: "Integrity", text: "Conducting business with transparency, professionalism and accountability." },
  { title: "Customer Experience", text: "Providing travellers with convenient shopping and a diverse selection of products." },
  { title: "Quality & Value", text: "Working with reputable suppliers and seeking quality products at competitive prices." },
  { title: "Partnership", text: "Building mutually beneficial relationships with suppliers, manufacturers, investors and business partners." },
  { title: "Growth & Innovation", text: "Identifying new markets, business opportunities and ways to develop our operations." },
];

export const areas: { short: string; title: string; text: string; status: Status; type: EnquiryType }[] = [
  { short: "Airport retail", title: "Airport Retail & Duty‑Free Operations", text: "Opportunities involving airport retail, duty-free shopping, retail concessions and the supply of international consumer products.", status: "Open to enquiries", type: "airport-retail" },
  { short: "Bonded trade", title: "Bonded Warehousing & International Trade", text: "Exploring opportunities in bonded warehousing, import and export activities, product distribution and related logistics, subject to the required licences and approvals.", status: "Under exploration", type: "trade" },
  { short: "Beauty brands", title: "Cosmetics, Fragrances & Beauty Products", text: "Partnerships with international cosmetics manufacturers, fragrance houses, beauty brands and authorised distributors seeking opportunities in Kenya and the region.", status: "Open to enquiries", type: "brand" },
  { short: "Jewellery", title: "Jewellery & Watches", text: "Commercial relationships with jewellery manufacturers, watch brands, wholesalers and distributors.", status: "Open to enquiries", type: "supplier" },
  { short: "Hospitality", title: "Hotel & Resort Development", text: "Exploring investment opportunities and strategic partnerships in Kenya’s hospitality and tourism sector.", status: "Under exploration", type: "hospitality" },
  { short: "Joint ventures", title: "Local & International Partnerships", text: "Working with established Kenyan businesses and international organisations interested in joint ventures, distribution arrangements, investment and other commercial opportunities.", status: "Open to enquiries", type: "joint-venture" },
];

export const airports = {
  current: { name: "Moi International Airport", city: "Mombasa", lat: -4.0348, lon: 39.5942 },
  future: [
    { name: "Jomo Kenyatta International Airport", city: "Nairobi", lat: -1.3192, lon: 36.9278 },
    { name: "Kisumu International Airport", city: "Kisumu", lat: -0.0861, lon: 34.7289 },
    { name: "Eldoret International Airport", city: "Eldoret", lat: 0.4045, lon: 35.2389 },
  ],
};
