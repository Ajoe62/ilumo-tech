// POST /api/chat: the website chat. Streams Lumi's reply as server-sent events.
//
// Request:  { "conversationId": "…", "messages": [{ "role": "user" | "assistant", "content": "…" }] }
// Response: text/event-stream, one JSON LumiEvent per "data:" line (see src/lumi/engine.ts).

import type { APIRoute } from "astro";
import { z } from "zod";
import { runLumi } from "../../lumi/engine";
import { waitUntil } from "@vercel/functions";
import { getLumiServer } from "../../lumi/server";
import { logTurn } from "../../lumi/db";
import { maybeCleanup } from "../../lumi/db/admin";
import { LUMI_CONFIG } from "../../lumi/config";

export const prerender = false; // the rest of the site stays static

const Body = z.object({
  conversationId: z.string().trim().min(8).max(64).regex(/^[\w-]+$/),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(LUMI_CONFIG.maxMessageChars * 2),
      }),
    )
    .min(1)
    .max(60),
});

// Best-effort limit per visitor: 20 messages per 10 minutes. It lives in one server
// instance's memory, so it slows casual abuse; Phase 4 can move it to the database.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return recent.length > MAX_PER_WINDOW;
}

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  // Only the ilumo site itself may use this endpoint from a browser.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json(403, { error: "forbidden" });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || clientAddress || "unknown";
  if (rateLimited(ip)) {
    return json(429, { error: "You're sending messages quickly. Please wait a few minutes and try again." });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(400, { error: "invalid request" });

  const { deps, sql } = getLumiServer();
  const { conversationId, messages } = parsed.data;
  const events = runLumi({ channel: "web", conversationId, turns: messages }, deps);

  // Collected while streaming, saved to the database once the reply is complete.
  let reply = "";
  let model: string | undefined;
  const userMessage = messages[messages.length - 1];
  const saveTurn = () => {
    if (userMessage.role !== "user") return;
    waitUntil(
      logTurn(sql, { conversationId, channel: "web", user: userMessage.content, assistant: reply, model }).then(() => maybeCleanup(sql)),
    );
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        // Skip internal events, and always send something before returning (or the stream stalls).
        for (;;) {
          const { value, done } = await events.next();
          if (done) {
            saveTurn();
            return controller.close();
          }
          if (value.type === "text") reply += value.text;
          if (value.type === "done") model = value.model;
          if (value.type === "tool") continue; // internal detail, not sent to the browser
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(value)}\n\n`));
          return;
        }
      } catch (err) {
        console.error("[lumi] stream failed:", err);
        controller.close();
      }
    },
    async cancel() {
      await events.return(undefined); // visitor closed the chat: stop generating
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
};
