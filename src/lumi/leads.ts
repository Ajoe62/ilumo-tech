// Where Lumi's leads, demo requests, handoffs and contact form messages go: the Google Sheet,
// an email alert, and the database, all at once. A lead counts as saved if at least one of
// them worked, so one service being down never loses a lead.

import type { Channel } from "./prompt";
import type { LumiEnv } from "./config";
import { saveLeadRow, type Sql } from "./db";

export type LeadType = "lead" | "demo" | "handoff";

export interface Lead {
  type: LeadType;
  channel: Channel | "form"; // "form" is the contact page
  conversationId: string;
  name?: string;
  phone?: string;
  email?: string;
  interest?: string; // service or product
  organisation?: string;
  need?: string;
  summary?: string;
}

export interface LeadResult {
  ok: boolean;
  error?: string;
}

export type SaveLead = (lead: Lead) => Promise<LeadResult>;

const describe = (err: unknown) => (err instanceof Error ? err.message.slice(0, 200) : String(err));

async function toSheet(env: LumiEnv, lead: Lead): Promise<boolean> {
  if (!env.sheetsWebhookUrl || !env.sheetsSecret) return false;
  try {
    const res = await fetch(env.sheetsWebhookUrl, {
      method: "POST",
      // text/plain avoids a CORS preflight that Apps Script cannot answer
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ secret: env.sheetsSecret, lead }),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as LeadResult;
    if (!data.ok) console.error("[lumi] Google Sheets refused the lead:", data.error ?? res.status);
    return !!data.ok;
  } catch (err) {
    console.error("[lumi] Google Sheets failed:", describe(err));
    return false;
  }
}

const TITLES: Record<LeadType, string> = {
  lead: "New lead",
  demo: "Demo request",
  handoff: "Someone wants to talk to a person",
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function leadEmail(lead: Lead): { subject: string; html: string; text: string } {
  const who = lead.name || lead.phone || lead.email || "a visitor";
  const isForm = lead.channel === "form";
  const title = isForm ? "New message from the contact form" : TITLES[lead.type];
  const subject = `${title}${isForm ? "" : " from Lumi"}: ${who}${lead.interest ? ` (${lead.interest})` : ""}`;
  const rows: Array<[string, string | undefined]> = [
    ["Name", lead.name],
    ["Phone / WhatsApp", lead.phone],
    ["Email", lead.email],
    ["Service or product", lead.interest],
    ["School / business", lead.organisation],
    [isForm ? "Message" : lead.type === "handoff" ? "Reason" : "What they need", lead.need],
    ["Conversation summary", lead.summary],
    ["Channel", isForm ? "Contact form" : lead.channel === "whatsapp" ? "WhatsApp" : "Website chat"],
    [isForm ? "Reference" : "Conversation ID", lead.conversationId],
  ];
  const filled = rows.filter(([, v]) => v);
  const waLink = lead.phone ? `https://wa.me/${lead.phone.replace(/[^\d]/g, "").replace(/^0/, "234")}` : undefined;

  const html = `<div style="font-family:Inter,Arial,sans-serif;color:#3a465a;max-width:560px">
  <h2 style="font-family:Outfit,Arial,sans-serif;color:#001129;margin:0 0 12px">${escapeHtml(title)}</h2>
  <table style="border-collapse:collapse;width:100%">
    ${filled
      .map(
        ([k, v]) =>
          `<tr><td style="padding:6px 10px;border-bottom:1px solid #e4e9f0;color:#66748a;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 10px;border-bottom:1px solid #e4e9f0;white-space:pre-line">${escapeHtml(v!)}</td></tr>`,
      )
      .join("\n    ")}
  </table>
  ${waLink ? `<p style="margin:16px 0"><a href="${waLink}" style="background:#1fae88;color:#fff;padding:10px 16px;border-radius:999px;text-decoration:none">Reply on WhatsApp</a></p>` : ""}
  <p style="color:#66748a;font-size:13px">${isForm ? "Sent from the contact page. Reply to this email to answer the visitor." : "Sent by Lumi, the ilumo assistant. This lead is also in the Lumi Leads sheet."}</p>
</div>`;
  const text = `${title}\n\n${filled.map(([k, v]) => `${k}: ${v}`).join("\n")}${waLink ? `\n\nReply on WhatsApp: ${waLink}` : ""}`;
  return { subject, html, text };
}

async function toEmail(env: LumiEnv, lead: Lead): Promise<boolean> {
  if (!env.resendApiKey || !env.leadNotifyEmail) return false;
  try {
    const { subject, html, text } = leadEmail(lead);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.resendFrom,
        to: env.leadNotifyEmail.split(",").map((s) => s.trim()),
        reply_to: lead.email || undefined,
        subject,
        html,
        text,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      console.error(`[lumi] lead email failed (${res.status}): ${body.message ?? "unknown error"}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[lumi] lead email failed:", describe(err));
    return false;
  }
}

export function createLeadSaver(env: LumiEnv, sql?: Sql): SaveLead {
  return async (lead) => {
    const [sheet, email, db] = await Promise.all([toSheet(env, lead), toEmail(env, lead), saveLeadRow(sql, lead)]);
    if (!sheet && !email && !db) {
      console.error("[lumi] lead could not be saved anywhere:", lead.type, lead.conversationId);
      return { ok: false, error: "all-destinations-failed" };
    }
    return { ok: true };
  };
}
