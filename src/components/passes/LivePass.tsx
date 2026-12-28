"use client";

import { enquiryTypes, type EnquiryType } from "@/content/site";
import { usePass } from "@/lib/pass";
import { Ticket } from "./Ticket";

/** Fills in as the visitor types; stamped and torn once the enquiry has really been accepted. */
export function LivePass() {
  const p = usePass();
  const kind = enquiryTypes[p.type as EnquiryType];
  return (
    <div className="live-pass" data-sent={p.sent} aria-hidden="true">
      <Ticket name="Enquiry pass" from={p.country.trim() || "Your country"} stamp="Received"
        fields={[["Name", p.name.trim() || "Your name"], ["Company", p.company.trim() || "Your company"], ["Enquiry", kind ?? "Choose one in the form"]]}
        stub={<p className="tk-code">{(p.name.trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 3) || "YOU").toUpperCase()}<span>to</span>IDFC</p>} />
    </div>
  );
}
