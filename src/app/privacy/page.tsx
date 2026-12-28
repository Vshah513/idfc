import type { Metadata } from "next";
import { Legal } from "@/components/pages/Legal";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Privacy Policy", description: "How International Duty Free Complex Limited handles the personal information you send through this website.", alternates: { canonical: "/privacy" } };

const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;

export default function Privacy() {
  return (
    <Legal title="Privacy Policy" intro={`How ${site.name} (“IDFC”, “we”) handles personal information collected through this website, in line with Kenya’s Data Protection Act, 2019.`} clauses={[
      { id: "collect", title: "What we collect", body: <><p>When you use the enquiry form we receive the details you enter: your name, email address, nature of enquiry and message, and, if you choose to give them, your company, country and telephone number.</p><p>If you contact us by WhatsApp, telephone or email, we receive the details you share there.</p><p>Our hosting provider processes technical data such as your IP address to deliver the site and keep it secure. The enquiry form uses your IP address briefly, in memory, to limit repeated submissions.</p></> },
      { id: "use", title: "How we use it", body: <><p>We use your details to read, assess and respond to your enquiry, and to keep a record of our business correspondence. We do not sell your information or use it for unrelated marketing.</p><p>We rely on your request that we respond, and on our legitimate interest in handling business enquiries.</p></> },
      { id: "share", title: "Who handles it", body: <><p>Enquiries are delivered to an IDFC-controlled mailbox. Our website hosting and email providers process the information on our behalf. WhatsApp messages are also handled by WhatsApp under its own terms.</p><p>Some of these providers may store or process information outside Kenya. Where that happens, we expect appropriate safeguards to be in place.</p></> },
      { id: "analytics", title: "Website statistics", body: <p>We use Vercel Web Analytics to count page visits and completed enquiry forms. It does not use cookies. We record the type of enquiry submitted, but not your name, contact details or message.</p> },
      { id: "keep", title: "How long we keep it", body: <p>We keep enquiries for as long as needed to deal with them and any resulting business relationship, or as the law requires, and then delete them.</p> },
      { id: "rights", title: "Your rights", body: <><p>You may ask to see the information we hold about you, have it corrected or deleted, object to its use, or withdraw your request. Write to {mail}.</p><p>If you are not satisfied with our response, you may complain to the Office of the Data Protection Commissioner in Kenya.</p></> },
      { id: "contact", title: "Contact", body: <p>{site.name}<br />{mail}<br /><a href={site.phone.href}>{site.phone.label}</a></p> },
    ]} />
  );
}
