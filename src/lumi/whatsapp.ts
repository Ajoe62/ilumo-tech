// WhatsApp Cloud API helpers: check that a webhook call really came from Meta, read the
// incoming messages, send replies, and turn Lumi's formatting into WhatsApp formatting.

import { createHmac, timingSafeEqual } from "node:crypto";
import type { LumiEnv } from "./config";

export interface IncomingMessage {
  id: string;
  from: string; // sender's number, digits only, e.g. "2348031234567"
  name?: string; // WhatsApp profile name
  type: string; // "text", "image", "audio", ...
  text?: string;
  timestamp: number; // seconds
}

// Meta signs every webhook call with the app secret (header X-Hub-Signature-256).
export function verifySignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const given = Buffer.from(header.slice("sha256=".length), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

interface WebhookPayload {
  entry?: Array<{
    changes?: Array<{
      field?: string;
      value?: {
        contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>;
        messages?: Array<{
          id: string;
          from: string;
          timestamp: string;
          type: string;
          text?: { body?: string };
          button?: { text?: string };
          interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
        }>;
      };
    }>;
  }>;
}

// Only real incoming messages; delivery and read receipts ("statuses") are ignored.
export function parseIncoming(payload: unknown): IncomingMessage[] {
  const out: IncomingMessage[] = [];
  for (const entry of (payload as WebhookPayload)?.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages" || !change.value?.messages) continue;
      const names = new Map((change.value.contacts ?? []).map((c) => [c.wa_id, c.profile?.name]));
      for (const m of change.value.messages) {
        const text =
          m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title;
        out.push({
          id: m.id,
          from: m.from,
          name: names.get(m.from) ?? undefined,
          type: text ? "text" : m.type,
          text: text?.trim(),
          timestamp: Number(m.timestamp) || 0,
        });
      }
    }
  }
  return out;
}

async function graph(env: LumiEnv, body: object): Promise<boolean> {
  const { accessToken, phoneNumberId, graphVersion } = env.whatsapp;
  if (!accessToken || !phoneNumberId) {
    console.error("[lumi] WhatsApp settings are missing");
    return false;
  }
  try {
    const res = await fetch(`https://graph.facebook.com/${graphVersion}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string; code?: number } };
      console.error(`[lumi] WhatsApp API ${res.status}: ${data.error?.message ?? "unknown error"} (code ${data.error?.code ?? "-"})`);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[lumi] WhatsApp API failed:", err instanceof Error ? err.message : err);
    return false;
  }
}

// Shows the blue ticks and "typing…" while Lumi writes the reply.
export function markReadAndTyping(env: LumiEnv, messageId: string) {
  return graph(env, { status: "read", message_id: messageId, typing_indicator: { type: "text" } });
}

const MAX_LENGTH = 4000; // WhatsApp allows 4,096 characters per text message

export async function sendText(env: LumiEnv, to: string, text: string, replyTo?: string): Promise<boolean> {
  let ok = true;
  for (const [i, part] of splitMessage(text).entries()) {
    ok =
      (await graph(env, {
        recipient_type: "individual",
        to,
        type: "text",
        text: { body: part, preview_url: true },
        ...(i === 0 && replyTo ? { context: { message_id: replyTo } } : {}),
      })) && ok;
  }
  return ok;
}

function splitMessage(text: string): string[] {
  const parts: string[] = [];
  let rest = text.trim();
  while (rest.length > MAX_LENGTH) {
    let cut = rest.lastIndexOf("\n", MAX_LENGTH);
    if (cut < MAX_LENGTH / 2) cut = rest.lastIndexOf(" ", MAX_LENGTH);
    if (cut <= 0) cut = MAX_LENGTH;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

// Lumi is told to write WhatsApp style, but models slip: this fixes common Markdown leftovers.
export function toWhatsAppFormat(text: string, siteUrl?: string): string {
  const absolute = (href: string) => (href.startsWith("/") && siteUrl ? `${siteUrl}${href}` : href);
  return text
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) => {
      const url = absolute(href);
      return url.startsWith("/") ? label : label === url ? url : `${label}: ${url}`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "*$1*") // **bold** -> *bold*
    .replace(/__([^_]+)__/g, "*$1*")
    .replace(/^#{1,6}\s+(.+)$/gm, "*$1*") // headings -> bold line
    .replace(/^\s*[*•]\s+/gm, "- ") // bullet styles -> "- "
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
