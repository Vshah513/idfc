export const site = {
  name: "International Duty Free Complex Limited",
  short: "IDFC",
  tagline: ["A World of Opportunity.", "A Gateway to Kenya."],
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://www.idfc.co.ke").replace(/\/$/, ""),
  email: "info@idfc.biz",
  phone: { label: "+254 735 728 448", href: "tel:+254735728448" },
  phoneAlt: { label: "+254 731 527 000", href: "tel:+254731527000" },
  whatsapp: "254735728448",
  airport: "Moi International Airport, Mombasa",
} as const;

export const nav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/retail", label: "Retail Operations" },
  { href: "/products", label: "Products & Categories" },
  { href: "/locations", label: "Our Locations" },
  { href: "/partnerships", label: "Investment & Partnerships" },
  { href: "/contact", label: "Contact Us" },
] as const;

/** The nine options of the brief's "Nature of Enquiry" list, keyed for links. */
export const enquiryTypes = {
  general: "General Enquiry",
  supplier: "Supplier / Manufacturer",
  brand: "Brand Representation",
  investor: "Investor",
  "joint-venture": "Joint Venture / Local Partnership",
  "airport-retail": "Airport Retail",
  trade: "Bonded Warehousing / Trade",
  hospitality: "Hospitality / Resort Development",
  other: "Other",
} as const;

export type EnquiryType = keyof typeof enquiryTypes;

export const enquiryHref = (type: EnquiryType) => `/contact?type=${type}#enquiry`;

export const whatsappHref = (message: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;

/** First message of the WhatsApp button, by page. */
export const whatsappOpeners: Record<string, string> = {
  "/": "Hello IDFC, I found you through your website and would like to make an enquiry.",
  "/about": "Hello IDFC, I have been reading about your company and would like to make an enquiry.",
  "/retail": "Hello IDFC, I have a question about your retail outlets at Moi International Airport, Mombasa.",
  "/products": "Hello IDFC, I represent a supplier or brand and would like to discuss product supply. My company is: ",
  "/locations": "Hello IDFC, I would like to discuss airport retail opportunities in Kenya.",
  "/partnerships": "Hello IDFC, I would like to discuss an investment or partnership opportunity. My organisation is: ",
};
