// Chat with Lumi in the terminal:   npm run lumi:chat
// Options:
//   --whatsapp     reply in WhatsApp style instead of website style
//   --save-leads   really write leads to the Google Sheet (default: just print them)
// Type "exit" to quit, "reset" to start a new conversation.

import { createInterface } from "node:readline/promises";
import { randomUUID } from "node:crypto";
import { runLumi, type ChatTurn } from "../src/lumi/engine";
import { nodeLumiDeps } from "./lib/lumi-node";

const args = new Set(process.argv.slice(2));
const channel = args.has("--whatsapp") ? "whatsapp" : "web";

const deps = nodeLumiDeps(
  args.has("--save-leads")
    ? {}
    : {
        saveLead: async (lead) => {
          console.log(`\n  [lead not saved, test mode] ${JSON.stringify(lead)}`);
          return { ok: true };
        },
      },
);

const rl = createInterface({ input: process.stdin, output: process.stdout });
let conversationId = randomUUID();
let turns: ChatTurn[] = [];

console.log(`Lumi (${channel}). Type "exit" to quit, "reset" for a new conversation.\n`);

for (;;) {
  const input = (await rl.question("You: ")).trim();
  if (!input) continue;
  if (input === "exit") break;
  if (input === "reset") {
    conversationId = randomUUID();
    turns = [];
    console.log("(new conversation)\n");
    continue;
  }

  turns.push({ role: "user", content: input });
  process.stdout.write("Lumi: ");
  let reply = "";
  const started = Date.now();
  for await (const event of runLumi({ channel, conversationId, turns, whatsappNumber: channel === "whatsapp" ? "+2340000000000" : undefined }, deps)) {
    if (event.type === "text") {
      reply += event.text;
      process.stdout.write(event.text);
    } else if (event.type === "tool") {
      process.stdout.write(`\n  [tool ${event.name}] ${JSON.stringify(event.input)}\n`);
    } else if (event.type === "projects") {
      process.stdout.write(`\n  [cards] ${event.projects.map((p) => p.title).join(" | ")}\n`);
    } else if (event.type === "error") {
      process.stdout.write(`\n  [error] ${event.message}`);
    } else if (event.type === "done") {
      process.stdout.write(`\n  (${event.model}${event.usedFallback ? ", backup" : ""}, ${((Date.now() - started) / 1000).toFixed(1)}s)`);
    }
  }
  console.log("\n");
  if (reply) turns.push({ role: "assistant", content: reply });
}
rl.close();
