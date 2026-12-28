import type { Metadata } from "next";
import { Suspense } from "react";
import { EnquiryForm } from "@/components/pages/EnquiryForm";
import { PageHero } from "@/components/gold/PageHero";
import { LivePass } from "@/components/passes/LivePass";
import { MombasaTime } from "@/components/pages/MombasaTime";
import { site, whatsappHref, whatsappOpeners } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact Us | Supplier, Investor & Partner Enquiries",
  description: "Contact International Duty Free Complex Limited in Mombasa, Kenya by enquiry form, WhatsApp, phone or email about retail, product supply, investment and partnerships.",
  alternates: { canonical: "/contact" },
};

const topics = ["International brands and product supply", "Distribution and commercial partnerships", "Airport retail opportunities", "Investment and joint ventures", "Bonded warehousing and international trade opportunities", "Hotel and resort development opportunities", "General corporate enquiries"];

export default function Contact() {
  return (
    <>
    <PageHero compact shape="paper" title="Let’s Connect">
        <p className="lead">Whether you are an international supplier, manufacturer, investor, business partner or customer, we would be pleased to hear from you.</p>
    </PageHero>
    <section className="contact wrap">
      <div className="contact-side">
        <LivePass />
        <dl className="lines">
          <div><dt>WhatsApp</dt><dd><a href={whatsappHref(whatsappOpeners["/"])} target="_blank" rel="noopener">{site.phone.label}</a></dd></div>
          <div><dt>Email</dt><dd><a href={`mailto:${site.email}`}>{site.email}</a></dd></div>
          <div><dt>Telephone</dt><dd><a href={site.phone.href}>{site.phone.label}</a><a href={site.phoneAlt.href}>{site.phoneAlt.label}</a></dd></div>
          <div><dt>Time in Mombasa</dt><dd className="num"><MombasaTime /></dd></div>
        </dl>
        <div className="topics">
          <h2 className="label">We welcome enquiries relating to</h2>
          <ul>{topics.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      <div className="contact-form" id="enquiry">
        <Suspense fallback={null}><EnquiryForm /></Suspense>
      </div>
    </section>
    </>
  );
}
