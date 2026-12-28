import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Words } from "@/components/fx/Words";
import { PageHero } from "@/components/gold/PageHero";
import { Plate } from "@/components/ui/bits";
import { ArrowLink } from "@/components/ui/links";
import { values } from "@/content/copy";
import { photos } from "@/content/photos";

export const metadata: Metadata = {
  title: "About Us | Kenyan Airport Retail Company",
  description: "Who we are: a Kenyan company focused on airport retail, duty-free operations and international trade, with four outlets at Moi International Airport, Mombasa.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <>
      <PageHero shape="elephant" title="Who We Are">
        <p className="lead">International Duty Free Complex Limited is a Kenyan company engaged in retail and trading activities, with a focus on airport retail, duty-free operations and international commercial partnerships.</p>
      </PageHero>
      <section className="sec wrap split-75">
        <Words>Local and international products, for travellers from everywhere</Words>
        <div className="prose" data-rise>
          <p>Our retail offering brings together a broad selection of local and international consumer products, including wines and spirits, tobacco products, beverages, confectionery, fragrances, cosmetics, clothing, jewellery and watches, gifts, souvenirs, personal accessories, Kenyan tea and coffee, and African artefacts and handicrafts.</p>
          <p>We understand the importance of providing travellers with convenient access to a varied range of products while creating opportunities for international brands, manufacturers and suppliers to develop commercial relationships in Kenya.</p>
          <p>Beyond our existing retail operations, IDFC is interested in expanding through strategic partnerships, product supply and distribution arrangements, investment and other mutually beneficial business relationships.</p>
          <ArrowLink href="/retail">See our retail operations</ArrowLink>
        </div>
      </section>
      <div className="wrap duo">
        <Plate photo={photos.apparel} sizes="(min-width: 640px) 68vw, 100vw" className="drift" pos="30% 50%" />
        <Plate photo={photos.interior3} sizes="(min-width: 640px) 60vw, 110vw" pos="60% 50%" className="drift drift-2" />
      </div>
      <section className="mist sec">
        <div className="wrap purpose">
          <div data-rise>
            <h2 className="label">Our Mission</h2>
            <p className="h3">To provide quality products and reliable retail services while developing sustainable commercial relationships with international brands, suppliers, investors and local business partners.</p>
          </div>
          <div data-rise>
            <h2 className="label">Our Vision</h2>
            <p className="h3">To become a leading and recognised participant in Kenya&rsquo;s airport retail and international trading sector, with opportunities for expansion across East Africa.</p>
          </div>
        </div>
      </section>
      <section className="sec wrap stack">
        <div className="stack-head"><Words>Our Values</Words></div>
        <ol className="stack-list">
          {values.map((v, i) => (
            <li key={v.title} style={{ "--i": i } as CSSProperties}><span aria-hidden="true">{i + 1}</span><h3>{v.title}</h3><p>{v.text}</p></li>
          ))}
        </ol>
      </section>
    </>
  );
}
