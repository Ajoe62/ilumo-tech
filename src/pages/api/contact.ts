// POST /api/contact: the contact page form. Delivers through the same route as Lumi's leads
// (email via Resend, the Google Sheet and the database; see src/lumi/leads.ts).
//
// Request:  { "name", "email", "interest", "message", "reference", "elapsedMs" }
// Response: { "ok": true } or { "error": "…" } with a 4xx/5xx status.

import type { APIRoute } from "astro";
import { z } from "zod";
import { domains } from "../../data/site";
import { getLumiServer } from "../../lumi/server";

export const prerender = false; // the rest of the site stays static

const MIN_FILL_MS = 2000; // nobody fills in the form faster than this

const Body = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(200).pipe(z.email()),
  interest: z.string().max(60).refine((id) => id === "other" || domains.some((d) => d.id === id)),
  message: z.string().trim().min(1).max(5000),
  reference: z.string().max(200).optional(), // hidden field: people never see it, bots fill it in
  elapsedMs: z.number().nonnegative(),
});

// Best-effort limit per visitor: 5 messages per 10 minutes, in this server instance's memory.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return true;
  recent.push(now);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  hits.set(key, recent);
  return false;
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Only the ilumo site itself may use this endpoint from a browser.
  const origin = request.headers.get("origin");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== new URL(request.url).host)) {
    return json(403, { error: "forbidden" });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return json(400, { error: "Please check your name, email and message, then try again." });
  }
  const { name, email, interest, message, reference, elapsedMs } = parsed.data;

  // Say it failed rather than pretending it sent, in case a real person is ever caught by this.
  if (reference || elapsedMs < MIN_FILL_MS) {
    return json(400, { error: "We couldn't send your message. Please try again in a few seconds." });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || clientAddress || "unknown";
  if (rateLimited(ip)) {
    return json(429, { error: "You've sent several messages already. Please wait a few minutes and try again." });
  }

  const result = await getLumiServer().deps.saveLead({
    type: "lead",
    channel: "form",
    conversationId: `form-${crypto.randomUUID()}`,
    name: name.replace(/\s+/g, " "), // goes in the email subject, so keep it on one line
    email,
    interest: domains.find((d) => d.id === interest)?.title ?? "Something else",
    need: message,
  });
  if (!result.ok) return json(502, { error: "We couldn't send your message right now." });

  return json(200, { ok: true });
};
