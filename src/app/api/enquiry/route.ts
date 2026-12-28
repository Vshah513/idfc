import nodemailer from "nodemailer";
import { enquiryTypes, site } from "@/content/site";
import { asText, validate } from "@/lib/enquiry";

export const runtime = "nodejs";
export const maxDuration = 30;

// Best-effort limit per server instance: 5 enquiries per address in 10 minutes.
const WINDOW = 600_000, MAX = 5;
const seen = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, t] of seen) if (now - t[t.length - 1] > WINDOW) seen.delete(k);
  const hits = (seen.get(ip) ?? []).filter((t) => now - t < WINDOW);
  hits.push(now);
  seen.set(ip, hits.slice(-MAX - 1));
  return hits.length > MAX;
}

const reply = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 40_000) return reply(413, { code: "too-long" });
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw 0;
  } catch {
    return reply(400, { code: "bad-request" });
  }

  // Never claims success: a person caught by mistake is offered WhatsApp or email instead.
  if (body.website || typeof body.elapsed !== "number" || body.elapsed < 2500) return reply(422, { code: "blocked" });

  const { data, errors } = validate(body);
  if (Object.keys(errors).length) return reply(400, { code: "invalid", errors });

  const ip = (req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown").trim();
  if (tooMany(ip)) return reply(429, { code: "rate-limited" });

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, ENQUIRY_TO, ENQUIRY_FROM } = process.env;
  const from = ENQUIRY_FROM || SMTP_USER;
  if (!SMTP_HOST || !from) {
    console.error("Enquiry form: SMTP settings are missing, so nothing was sent.");
    return reply(503, { code: "unavailable" });
  }
  const port = Number(SMTP_PORT) || 465;
  const to = ENQUIRY_TO || site.email;
  try {
    const info = await nodemailer
      .createTransport({
        host: SMTP_HOST, port, secure: port === 465,
        // Passwords only ever travel encrypted.
        requireTLS: port !== 465 && Boolean(SMTP_USER),
        auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
        connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
      })
      .sendMail({
        from: { name: "IDFC website", address: from },
        to,
        replyTo: { name: data.name, address: data.email },
        subject: `Website enquiry: ${enquiryTypes[data.type]}, ${data.name}`,
        text: `${asText(data)}\n\n--\nSent from the enquiry form on ${site.url}`,
      });
    if (!info.accepted.length) throw new Error("recipient not accepted");
  } catch (e) {
    // Log the reason only, never the visitor's details.
    console.error("Enquiry form: mail was not accepted:", e instanceof Error ? ((e as { code?: string }).code ?? e.name) : "unknown");
    return reply(502, { code: "not-sent" });
  }
  return reply(200, { ok: true });
}
