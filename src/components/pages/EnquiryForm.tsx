"use client";

import { track } from "@vercel/analytics";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { WhatsAppGlyph } from "@/components/layout/WhatsApp";
import { enquiryTypes, site, whatsappHref, type EnquiryType } from "@/content/site";
import { resetPass, setPass } from "@/lib/pass";
import { asText, limit, validate, type Enquiry, type Errors } from "@/lib/enquiry";

type State = "idle" | "sending" | "sent" | "failed";

function Field({ id, label, error, optional, wide, children }: { id: string; label: string; error?: string; optional?: boolean; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`field${wide ? " wide" : ""}`} data-error={Boolean(error)}>
      <label htmlFor={id}>{label}{optional && <span> (optional)</span>}</label>
      {children}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

/** Let's Get In Touch: hairline fields that share their place with the thank-you panel. */
export function EnquiryForm() {
  const asked = useSearchParams().get("type") ?? "";
  const preset = Object.hasOwn(enquiryTypes, asked) ? (asked as EnquiryType) : "";
  const [type, setType] = useState<string>(preset);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<State>("idle");
  const [kept, setKept] = useState<Enquiry | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const began = useRef(0);

  useEffect(() => { began.current = Date.now(); }, []);
  useEffect(() => { if (preset) setType(preset); }, [preset]);
  useEffect(() => { setPass({ type }); }, [type]);
  useEffect(() => resetPass, []);
  useEffect(() => { if (state === "sent") done.current?.focus(); }, [state]);

  const read = () => Object.fromEntries(new FormData(form.current!)) as Record<string, string>;
  const check = () => {
    const r = validate(read());
    setErrors(r.errors);
    const first = (["name", "company", "country", "email", "phone", "type", "message"] as const).find((k) => r.errors[k]);
    if (first) document.getElementById(`f-${first}`)?.focus();
    return first ? null : r.data;
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    const data = check();
    if (!data) return;
    setState("sending");
    setKept(data);
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, website: read().website, elapsed: Date.now() - began.current }),
        signal: AbortSignal.timeout(35_000),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        setState("sent");
        setPass({ sent: true });
        track("enquiry_submitted", { type: enquiryTypes[data.type] });
      } else {
        if (body.errors) setErrors(body.errors);
        setState("failed");
      }
    } catch {
      setState("failed");
    }
  }

  const viaWhatsApp = () => {
    const data = check();
    if (data) window.open(whatsappHref(`Hello IDFC, I would like to make an enquiry.\n\n${asText(data)}`), "_blank", "noopener");
  };

  const props = (k: keyof Enquiry) => ({
    id: `f-${k}`, name: k, "aria-invalid": Boolean(errors[k]), "aria-describedby": errors[k] ? `f-${k}-error` : undefined,
    onInput: (e: FormEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      if (k === "name" || k === "company" || k === "country") setPass({ [k]: e.currentTarget.value });
      if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
    },
  });

  return (
    <div className="form-stack" data-state={state}>
      <form ref={form} className="form" onSubmit={submit} noValidate inert={state === "sent"} aria-label="Enquiry form">
        <div className="fields">
          <Field id="f-name" label="Name" error={errors.name}><input {...props("name")} type="text" autoComplete="name" maxLength={limit("name")} required /></Field>
          <Field id="f-company" label="Company / Organisation" optional error={errors.company}><input {...props("company")} type="text" autoComplete="organization" maxLength={limit("company")} /></Field>
          <Field id="f-email" label="Email Address" error={errors.email}><input {...props("email")} type="email" autoComplete="email" maxLength={limit("email")} required /></Field>
          <Field id="f-phone" label="Telephone Number" optional error={errors.phone}><input {...props("phone")} type="tel" autoComplete="tel" maxLength={limit("phone")} /></Field>
          <Field id="f-country" label="Country" optional error={errors.country}><input {...props("country")} type="text" autoComplete="country-name" maxLength={limit("country")} /></Field>
          <Field id="f-type" label="Nature of Enquiry" error={errors.type}>
            <select {...props("type")} value={type} onChange={(e) => { setType(e.target.value); setErrors((x) => ({ ...x, type: undefined })); }} required>
              <option value="" disabled>Please choose</option>
              {Object.entries(enquiryTypes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </Field>
          <Field id="f-message" label="Message" wide error={errors.message}><textarea {...props("message")} rows={5} maxLength={limit("message")} required /></Field>
          <div className="trap" aria-hidden="true"><label htmlFor="f-website">Leave this empty</label><input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
        </div>
        <div role="alert">
          {state === "failed" && kept && (
            <div className="form-fail">
              <p><strong>Your enquiry has not been sent.</strong> Your message is still here. Please try again, or send it directly:</p>
              <p className="form-fail-links">
                <a href={whatsappHref(`Hello IDFC, I would like to make an enquiry.\n\n${asText(kept)}`)} target="_blank" rel="noopener">Send by WhatsApp</a>
                <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Enquiry: ${enquiryTypes[kept.type]}`)}&body=${encodeURIComponent(asText(kept))}`}>Send by email</a>
              </p>
            </div>
          )}
        </div>
        <div className="form-actions">
          <button className="btn btn-ink" type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending your enquiry" : "Submit Enquiry"}</button>
          <button className="btn btn-light" type="button" onClick={viaWhatsApp}><WhatsAppGlyph />Send by WhatsApp instead</button>
        </div>
        <p className="fine">We use these details only to respond to your enquiry. See our <Link href="/privacy">Privacy Policy</Link>.</p>
      </form>
      <div className="form-sent" inert={state !== "sent"}>
        <h2 className="h2" ref={done} tabIndex={-1}>Thank you</h2>
        <p className="lead">Your enquiry has reached IDFC. Our team will review it and respond where there is a potential basis for further discussion.</p>
        <button type="button" className="btn btn-light" onClick={() => { form.current?.reset(); resetPass(); setType(""); setKept(null); began.current = Date.now(); setState("idle"); }}>Send another enquiry</button>
      </div>
    </div>
  );
}
