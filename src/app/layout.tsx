import type { Metadata, Viewport } from "next";
import { Geist, Petrona } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import type { ReactNode } from "react";
import { Fx } from "@/components/fx/Fx";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { RevealObserver } from "@/components/layout/RevealObserver";
import { WhatsAppButton } from "@/components/layout/WhatsApp";
import { site } from "@/content/site";
import "./globals.css";

const petrona = Petrona({ subsets: ["latin", "latin-ext"], weight: ["300", "500"], variable: "--font-petrona", display: "swap" });
const geist = Geist({ subsets: ["latin", "latin-ext"], weight: ["400", "500"], variable: "--font-geist", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.short} | ${site.name}`, template: `%s | ${site.short}` },
  description: "Airport retail and international trading company operating four duty-free outlets at Moi International Airport, Mombasa, Kenya.",
  openGraph: { type: "website", siteName: site.name, locale: "en_KE" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b1f44" };

const organisation = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.name,
  alternateName: site.short,
  url: site.url,
  logo: `${site.url}/icon.png`,
  slogan: site.tagline.join(" "),
  email: site.email,
  telephone: "+254735728448",
  contactPoint: [{ "@type": "ContactPoint", contactType: "business enquiries", email: site.email, telephone: "+254735728448", areaServed: "KE", availableLanguage: "en" }],
  department: {
    "@type": "Store",
    name: `${site.short} duty-free outlets`,
    address: { "@type": "PostalAddress", streetAddress: "Departures lounge, Moi International Airport", addressLocality: "Mombasa", addressCountry: "KE" },
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" data-scroll-behavior="smooth" className={`${petrona.variable} ${geist.variable}`} suppressHydrationWarning>
      <body>
        {/* Entrances are hidden only once scripts are known to run. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organisation) }} />
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
        <WhatsAppButton />
        <RevealObserver />
        <Fx />
        <Analytics />
      </body>
    </html>
  );
}
