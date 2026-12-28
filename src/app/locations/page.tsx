import type { Metadata } from "next";
import { KenyaMap } from "@/components/pages/KenyaMap";
import { WorldWall } from "@/components/wall/WorldWall";
import { Words } from "@/components/fx/Words";
import { PageHero } from "@/components/gold/PageHero";
import { Plate } from "@/components/ui/bits";
import { ArrowLink, Button } from "@/components/ui/links";
import { airports } from "@/content/copy";
import { photos } from "@/content/photos";
import { enquiryHref } from "@/content/site";

export const metadata: Metadata = {
  title: "Our Locations | Moi International Airport, Mombasa",
  description: "IDFC operates four retail outlets in the departures lounge at Moi International Airport, Mombasa, and is exploring future airport retail opportunities in Kenya.",
  alternates: { canonical: "/locations" },
};

export default function Locations() {
  return (
    <>
      <PageHero shape="kenya" title="A Presence in Kenya. Opportunities for Growth.">
        <p className="lead">Kenya is an important gateway for international travel, tourism and trade within East Africa. IDFC is building on its existing airport retail operations while exploring suitable opportunities to expand its presence within Kenya&rsquo;s aviation and travel retail sector.</p>
      </PageHero>
      <section className="wrap places">
        <KenyaMap />
        <div className="places-text">
          <div data-rise>
            <h2 className="label place-now">Current operation</h2>
            <p className="h3">{airports.current.name}, {airports.current.city}</p>
            <div className="prose">
              <p>IDFC currently operates four retail outlets in the departures lounge at Moi International Airport, Mombasa. The outlets serve travellers passing through one of Kenya&rsquo;s important international gateways.</p>
              <p>The retail offering includes international and locally sourced products, wines and spirits, tobacco products, confectionery, snacks, beverages, gifts, souvenirs and travel‑related merchandise.</p>
              <ArrowLink href="/retail#galleries">See inside the outlets</ArrowLink>
            </div>
          </div>
          <div data-rise>
            <h2 className="label place-next">Future opportunities</h2>
            <p>IDFC is interested in exploring further retail and commercial opportunities at suitable airports across Kenya, including:</p>
            <ul className="next-list">
              {airports.future.map((a) => <li key={a.city}>{a.name}{a.city === "Nairobi" && ", Nairobi"}</li>)}
              <li>Other suitable airports and aviation locations in Kenya</li>
            </ul>
            <p className="fine">These are potential future expansion locations and are not represented as current IDFC operating locations.</p>
          </div>
        </div>
      </section>
      <section className="wall-sec">
        <div className="wrap wall-head">
          <Words>The clock wall outside our shop</Words>
          <p data-rise>Nine cities, one wall, in the departures lounge at Moi International Airport. Choose a city to see its time now.</p>
        </div>
        <WorldWall />
      </section>
      <section className="sec mist">
        <div className="wrap ambition">
          <Plate photo={photos.lounge} sizes="(min-width: 900px) 40vw, 100vw" pos="50% 60%" />
          <div>
            <p className="statement" data-rise>Our longer-term ambition is to develop strategic relationships, pursue suitable commercial opportunities <span>and contribute to the growth of Kenya&rsquo;s travel retail sector.</span></p>
            <div data-rise><Button href={enquiryHref("airport-retail")}>Discuss airport retail</Button></div>
          </div>
        </div>
      </section>
    </>
  );
}
