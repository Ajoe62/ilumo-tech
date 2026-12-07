// /api/whatsapp: the WhatsApp Cloud API webhook.
//
// GET  Meta calls this once when you save the webhook settings, to check the verify token.
// POST Meta sends incoming messages here. We answer Meta straight away (it expects a quick
//      200) and let Lumi reply in the background with waitUntil.

import type { APIRoute } from "astro";
import { waitUntil } from "@vercel/functions";
import { getLumiServer, type LumiServer } from "../../lumi/server";
import { runLumi, type ChatTurn } from "../../lumi/engine";
import { claimMessage, logTurn, recentTurns } from "../../lumi/db";
import { maybeCleanup } from "../../lumi/db/admin";
import {
  markReadAndTyping,
  parseIncoming,
  sendText,
  toWhatsAppFormat,
  verifySignature,
  type IncomingMessage,
} from "../../lumi/whatsapp";

export const prerender = false;

// How much of the chat Lumi remembers on WhatsApp (needs the database).
const MEMORY_HOURS = 24;
const MEMORY_MESSAGES = 20;
// Ignore messages older than this (for example, ones Meta re-sends after an outage).
const MAX_AGE_SECONDS = 15 * 60;

const NOT_TEXT_REPLY =
  "Thanks for your message! I can only read text for now. Please type your question, and I'll be happy to help.";
const BUSY_REPLY =
  "You're sending messages quickly. Please give me a few minutes, then try again. You can also email ilumotechnologies@gmail.com.";

// Best-effort limit per number: 15 messages per 10 minutes, per server instance.
const WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();
function rateLimited(from: string): boolean {
  const now = Date.now();
  const recent = (hits.get(from) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(from, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > 15;
}

export const GET: APIRoute = ({ url }) => {
  const { env } = getLumiServer();
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  if (mode === "subscribe" && env.whatsapp.verifyToken && token === env.whatsapp.verifyToken && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
};

export const POST: APIRoute = async ({ request }) => {
  const server = getLumiServer();
  const { appSecret } = server.env.whatsapp;
  if (!appSecret) {
    console.error("[lumi] WHATSAPP_APP_SECRET is not set; refusing webhook calls");
    return new Response("Not configured", { status: 503 });
  }

  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-hub-signature-256"), appSecret)) {
    return new Response("Invalid signature", { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  for (const message of parseIncoming(payload)) {
    waitUntil(handleMessage(server, message).catch((err) => console.error("[lumi] WhatsApp handler failed:", err)));
  }
  return new Response("OK", { status: 200 });
};

async function handleMessage(server: LumiServer, msg: IncomingMessage): Promise<void> {
  const { env, sql, deps } = server;

  if (Date.now() / 1000 - msg.timestamp > MAX_AGE_SECONDS) return;
  if (!(await claimMessage(sql, msg.id))) return; // Meta delivered it twice

  void markReadAndTyping(env, msg.id);

  if (msg.type !== "text" || !msg.text) {
    await sendText(env, msg.from, NOT_TEXT_REPLY);
    return;
  }
  if (rateLimited(msg.from)) {
    await sendText(env, msg.from, BUSY_REPLY);
    return;
  }

  const conversationId = `wa:${msg.from}`;
  const history = await recentTurns(sql, conversationId, MEMORY_HOURS, MEMORY_MESSAGES);
  const turns: ChatTurn[] = [...history, { role: "user", content: msg.text }];

  let reply = "";
  let model: string | undefined;
  let errorMessage: string | undefined;
  for await (const event of runLumi(
    { channel: "whatsapp", conversationId, turns, whatsappNumber: `+${msg.from}` },
    deps,
  )) {
    if (event.type === "text") reply += event.text;
    else if (event.type === "done") model = event.model;
    else if (event.type === "error") errorMessage = event.message;
  }

  const text = reply.trim() ? toWhatsAppFormat(reply, env.siteUrl) : errorMessage;
  if (text) await sendText(env, msg.from, text, msg.id);

  await logTurn(sql, {
    conversationId,
    channel: "whatsapp",
    contact: `+${msg.from}`,
    contactName: msg.name,
    user: msg.text,
    assistant: reply.trim() ? text ?? "" : "",
    model,
  });
  await maybeCleanup(sql);
}
