import type { Metadata } from "next";
import Link from "next/link";
import { Board } from "@/components/board/Board";
import { Lit } from "@/components/fx/Lit";
import { Words } from "@/components/fx/Words";
import { Journey } from "@/components/home/Journey";
import { Passes } from "@/components/passes/Passes";
import { Ring } from "@/components/ring/Ring";
import { Plate } from "@/components/ui/bits";
import { ArrowLink } from "@/components/ui/links";
import { business } from "@/content/copy";
import { outlets, photos } from "@/content/photos";
import { enquiryHref } from "@/content/site";

export const metadata: Metadata = {
  title: { absolute: "IDFC | Airport & Duty-Free Retail in Kenya" },
  description: "International Duty Free Complex Limited operates four duty-free retail outlets at Moi International Airport, Mombasa, and welcomes suppliers, investors and partners in Kenya.",
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <Journey />

      <section className="sec wrap" id="intro">
        <div className="split-75">
          <Words>International Duty Free Complex Limited is a Kenya-based airport retail and international trading company.</Words>
          <div className="prose" data-rise>
            <p>We bring together international consumer products and distinctive Kenyan and African merchandise, serving the needs of travellers while creating commercial opportunities for manufacturers, suppliers, investors and strategic partners.</p>
            <p>Alongside our existing retail operations, IDFC is focused on developing new opportunities in airport retail, international trade, product distribution and strategic investment.</p>
            <ArrowLink href="/about">About IDFC</ArrowLink>
          </div>
        </div>
        <div className="triptych">
          <Plate photo={photos.interior4} sizes="(min-width: 768px) 50vw, 100vw" pos="50% 60%" className="drift" />
          <Plate photo={photos.teaCoffee4} sizes="(min-width: 768px) 30vw, 60vw" pos="50% 40%" className="drift drift-2" />
          <Plate photo={photos.fragranceJewellery} sizes="(min-width: 768px) 30vw, 60vw" pos="90% 50%" className="drift drift-3" />
        </div>
      </section>

      <section className="sec night" id="business">
        <div className="wrap">
          <div className="sec-head">
            <Words>Our Business</Words>
            <p className="lead" data-rise>What we run today, what we are open to, and what we are still exploring.</p>
          </div>
          <Board rows={business} title="IDFC lines of business" />
        </div>
      </section>

      <section className="sec mist invest">
        <div className="wrap">
          <div className="sec-head">
            <Words>Explore business opportunities in Kenya</Words>
            <p className="lead" data-rise>We welcome investors who want to support our growth, and international companies looking for a way into the Kenyan market. Pick your pass.</p>
          </div>
        </div>
        <Passes />
        <p className="wrap fine invest-fine">Any proposed arrangement is subject to due diligence, regulatory approvals and formal agreement between the parties. <Link href="/partnerships">Read about investment and partnerships</Link>.</p>
      </section>

      <section className="ring-sec">
        <div className="wrap ring-head">
          <Words>From around the world, and from Kenya</Words>
          <p data-rise>International consumer brands beside distinctive Kenyan and African products. Spin the shelves, or <Link href={enquiryHref("supplier")}>become a supplier</Link>.</p>
        </div>
        <Ring />
      </section>

      <section className="sec wrap outlets">
        <div className="outlets-intro">
          <Words>Step inside our outlets</Words>
          <div data-rise>
            <p>Every photograph on this site was taken in our own shops in Mombasa.</p>
            <ArrowLink href="/retail#galleries">View Our Retail Galleries</ArrowLink>
          </div>
        </div>
        {outlets.map((o, i) => (
          <Link key={o.id} href={`/retail#${o.id}`} className={`outlet outlet-${i + 1}`} data-cursor="Step inside">
            <div className="tilt" data-tilt="8"><Plate photo={o.cover} sizes="(min-width: 1024px) 54vw, 160vw" pos={i === 1 ? "24% 50%" : i === 0 ? "70% 50%" : "50% 50%"} /></div>
            <span className="outlet-name">{o.name}</span>
            <span className="outlet-note">{o.note}</span>
          </Link>
        ))}
      </section>

      <section className="sec vision">
        <div className="wrap">
          <h2 className="label">Our Vision</h2>
          <Lit className="vision-text">To become a recognised and trusted participant in airport retail, international trade and commercial partnerships in Kenya and the wider East African region.</Lit>
          <ArrowLink href="/about">Our mission and values</ArrowLink>
        </div>
      </section>
    </>
  );
}
