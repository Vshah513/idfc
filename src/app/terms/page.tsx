import type { Metadata } from "next";
import Link from "next/link";
import { Legal } from "@/components/pages/Legal";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Terms & Conditions", description: "Terms for using the International Duty Free Complex Limited website.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <Legal title="Terms & Conditions" intro={`These terms apply to your use of the website of ${site.name} (“IDFC”, “we”).`} clauses={[
      { id: "purpose", title: "About this website", body: <p>This website gives general information about IDFC, its retail outlets and its business interests. It is not an online shop, and nothing on it is an offer to sell goods.</p> },
      { id: "products", title: "Product information", body: <><p>Product categories and photographs show the kind of merchandise found in our outlets. Availability changes, and items shown may not be in stock.</p><p>Alcohol and tobacco products are supplied only in accordance with applicable laws, including age restrictions. References to them on this website are factual and are not intended as promotion.</p></> },
      { id: "opportunities", title: "Business opportunities", body: <><p>Statements about investment, partnerships, future airport locations, bonded warehousing, distribution and hospitality describe interests and possible opportunities. They are not commitments, forecasts or offers of securities.</p><p>Any arrangement is subject to due diligence, regulatory approvals and a formal written agreement. IDFC does not provide regulated investment, legal, immigration, tax or business advisory services.</p></> },
      { id: "enquiries", title: "Enquiries", body: <p>Sending an enquiry does not create a contract or oblige either party to proceed. Please do not include confidential information in a first enquiry. Personal details are handled as described in our <Link href="/privacy">Privacy Policy</Link>.</p> },
      { id: "content", title: "Content and trade marks", body: <p>The IDFC name, emblem, text and photographs belong to IDFC or are used with permission, and may not be reused without our written consent. Brand names visible in photographs belong to their respective owners and do not imply endorsement.</p> },
      { id: "liability", title: "Accuracy and links", body: <p>We take care to keep this website accurate but do not guarantee that it is complete or always available. To the extent the law allows, we are not liable for loss arising from reliance on it. We are not responsible for external services such as WhatsApp.</p> },
      { id: "law", title: "Governing law", body: <p>These terms are governed by the laws of Kenya.</p> },
    ]} />
  );
}
