import { enquiryTypes, type EnquiryType } from "@/content/site";

export interface Enquiry {
  name: string; company: string; country: string; email: string; phone: string; type: EnquiryType; message: string;
}
export type Errors = Partial<Record<keyof Enquiry, string>>;

const LIMITS: Record<Exclude<keyof Enquiry, "type">, number> = { name: 100, company: 150, country: 80, email: 200, phone: 40, message: 5000 };
export const limit = (k: keyof typeof LIMITS) => LIMITS[k];

/** Shared by the form and the server, so both apply the same rules. */
export function validate(input: Record<string, unknown>): { data: Enquiry; errors: Errors } {
  const text = (k: keyof typeof LIMITS) => {
    const v = typeof input[k] === "string" ? (input[k] as string).trim() : "";
    return k === "message" ? v : v.replace(/[\r\n\t]+/g, " ");
  };
  const type = typeof input.type === "string" && Object.hasOwn(enquiryTypes, input.type) ? (input.type as EnquiryType) : undefined;
  const data = { name: text("name"), company: text("company"), country: text("country"), email: text("email"), phone: text("phone"), message: text("message"), type: type ?? "general" };
  const errors: Errors = {};
  if (!data.name) errors.name = "Please enter your name.";
  if (!data.email) errors.email = "Please enter your email address.";
  else if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(data.email)) errors.email = "Please check this email address.";
  if (!type) errors.type = "Please choose the nature of your enquiry.";
  if (!data.message) errors.message = "Please write a short message.";
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) if (data[k].length > LIMITS[k]) errors[k] = `Please keep this under ${LIMITS[k]} characters.`;
  return { data, errors };
}

export function asText(e: Enquiry) {
  const lines: [string, string][] = [["Nature of enquiry", enquiryTypes[e.type]], ["Name", e.name], ["Company / Organisation", e.company], ["Country", e.country], ["Email", e.email], ["Telephone", e.phone]];
  return `${lines.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${e.message}`;
}
