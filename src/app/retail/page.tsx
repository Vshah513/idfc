import type { Metadata } from "next";
import { Galleries } from "@/components/pages/Galleries";
import { Words } from "@/components/fx/Words";
import { PageHero } from "@/components/gold/PageHero";
import { Plate } from "@/components/ui/bits";
import { Button } from "@/components/ui/links";
import { retailCategories } from "@/content/copy";
import { photos } from "@/content/photos";

export const metadata: Metadata = {
  title: "Retail Operations | Airport Shops in Mombasa",
  description: "Four duty-free retail outlets in the departures lounge at Moi International Airport, Mombasa. See our retail categories and photographs of each airport shop.",
  alternates: { canonical: "/retail" },
};

export default function Retail() {
  return (
    <>
      <PageHero shape="bag" title="Bringing the World of Shopping to Travellers">
        <p className="lead">IDFC&rsquo;s retail operations provide travellers with access to a diverse selection of international and locally sourced products, from everyday travel essentials and refreshments to gifts and distinctive African merchandise.</p>
        <Button href="#galleries" tone="gold">View Our Retail Galleries</Button>
      </PageHero>
      <div className="widen"><Plate photo={photos.interior2} sizes="(min-width: 640px) 100vw, 190vw" className="drift" pos="50% 40%" plain /></div>
      <section className="sec wrap">
        <div className="sec-head">
          <Words>Our Retail Categories</Words>
          <p className="lead" data-rise>We aim to provide a convenient and welcoming shopping environment for international and domestic travellers.</p>
        </div>
        <ul className="ledger">
          {retailCategories.map((c) => <li key={c.title} data-rise><h3>{c.title}</h3><p>{c.text}</p></li>)}
        </ul>
      </section>
      <section className="mist sec" id="galleries">
        <div className="wrap">
          <div className="sec-head">
            <Words>Inside our outlets</Words>
            <p className="lead" data-rise>IDFC currently operates four retail outlets in the departures lounge at Moi International Airport, Mombasa.</p>
          </div>
          <Galleries />
        </div>
      </section>
      <section className="sec wrap believe">
        <Plate photo={photos.kenyan} sizes="(min-width: 640px) 42vw, 100vw" pos="50% 20%" className="drift" />
        <div>
          <p className="statement" data-rise>We believe airport retail should offer more than shopping. <span>It should provide convenience, variety and an opportunity for travellers to discover products from around the world, including the distinctive products and culture of Kenya.</span></p>
          <div data-rise><Button href="/products" tone="light">Explore our product range</Button></div>
        </div>
      </section>
    </>
  );
}
