import type { Metadata } from "next";
import { Words } from "@/components/fx/Words";
import { Board } from "@/components/board/Board";
import { Sky } from "@/components/sky/Sky";
import { PageHero } from "@/components/gold/PageHero";
import { Plate } from "@/components/ui/bits";
import { ArrowLink, Button } from "@/components/ui/links";
import { areas } from "@/content/copy";
import { photos } from "@/content/photos";
import { enquiryHref } from "@/content/site";

export const metadata: Metadata = {
  title: "Investment & Business Partnerships Kenya",
  description: "IDFC welcomes investors, manufacturers, suppliers and strategic partners, and international businesses exploring the Kenyan market through local partnerships and trade.",
  alternates: { canonical: "/partnerships" },
};

export default function Partnerships() {
  return (
    <>
      <PageHero shape="plane" title="Explore Business Opportunities in Kenya">
        <p className="lead">Kenya offers opportunities for businesses seeking access to East African markets, international travellers and the wider regional economy. We welcome enquiries from investors, manufacturers, suppliers, distributors and strategic partners.</p>
        <Button href={enquiryHref("investor")} tone="gold">Submit an Investment or Partnership Enquiry</Button>
      </PageHero>
      <section className="sec wrap">
        <Words className="h2 two-title">Our approach works in both directions</Words>
        <div className="two">
          <div data-rise>
            <h3 className="h3">Investment in IDFC and new ventures</h3>
            <p>IDFC welcomes discussions with investors and strategic partners interested in supporting the development of its existing business, expanding airport retail operations and evaluating new commercial ventures.</p>
            <ArrowLink href={enquiryHref("investor")}>Start an investor enquiry</ArrowLink>
          </div>
          <div data-rise>
            <h3 className="h3">Helping international businesses explore Kenya</h3>
            <p>We welcome international companies seeking a local business connection and a practical starting point for exploring commercial opportunities in Kenya. Discussions may include local partnerships, distribution arrangements, product supply, joint ventures and other mutually beneficial structures.</p>
            <ArrowLink href={enquiryHref("joint-venture")}>Discuss a local partnership</ArrowLink>
          </div>
        </div>
      </section>
      <section className="sec night" id="areas">
        <div className="wrap">
          <div className="sec-head">
            <Words>Areas of Business Interest</Words>
            <p className="lead" data-rise>Areas marked &ldquo;Under exploration&rdquo; are opportunities we would like to discuss. They are not services IDFC provides today.</p>
          </div>
          <Board title="Areas of interest" rows={areas.map((a) => ({ ...a, href: enquiryHref(a.type), action: "Make an enquiry" }))} />
        </div>
      </section>
      <section className="sec wrap values">
        <div className="values-head"><Words>Why explore a partnership with IDFC?</Words></div>
        <ul className="reasons">
          {["A Kenyan business connection and understanding of the local commercial environment.", "An established airport retail presence at Moi International Airport, Mombasa.", "Opportunities to explore the introduction of international brands and products to Kenya.", "Potential collaboration with local businesses and international partners.", "A platform for discussing longer-term commercial relationships and new ventures."].map((t) => <li key={t} data-rise>{t}</li>)}
        </ul>
      </section>
      <section className="discuss-band">
        <Sky />
        <div className="wrap discuss">
          <Words>Let&rsquo;s Discuss Opportunities</Words>
          <div className="prose" data-rise>
            <p>We welcome enquiries from serious investors, manufacturers, suppliers, brand owners and organisations interested in working with IDFC or exploring business opportunities in Kenya.</p>
            <p>Please introduce your organisation, outline your proposed area of interest and provide your contact details. Our team will review your enquiry and respond where there is a potential basis for further discussion.</p>
            <div className="btns"><Button href={enquiryHref("joint-venture")} tone="gold">Submit a partnership enquiry</Button></div>
            <p className="fine">Any proposed arrangement is subject to due diligence, regulatory approvals and formal agreement between the parties. IDFC does not provide regulated investment, legal, immigration, tax or business advisory services, and nothing on this website is an offer of securities.</p>
          </div>
        </div>
      </section>
    </>
  );
}
