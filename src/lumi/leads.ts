// Where Lumi's leads, demo requests and handoffs go.
// Now: the "Lumi Leads" Google Sheet. Phase 3 adds an email alert and the database.

import type { Channel } from "./prompt";
import type { LumiEnv } from "./config";

export type LeadType = "lead" | "demo" | "handoff";

export interface Lead {
  type: LeadType;
  channel: Channel;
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

export function createLeadSaver(env: LumiEnv): SaveLead {
  return async (lead) => {
    if (!env.sheetsWebhookUrl || !env.sheetsSecret) {
      console.error("[lumi] lead not saved: Google Sheets settings are missing");
      return { ok: false, error: "not-configured" };
    }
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
      return { ok: !!data.ok, error: data.error };
    } catch (err) {
      console.error("[lumi] lead not saved:", err);
      return { ok: false, error: "network" };
    }
  };
}
