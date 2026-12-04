// Lumi's engine: one function every channel (website, WhatsApp, tests) uses.
//
// It streams the reply as simple events. If the main model fails before anything has been
// sent to the person, it retries the same request on the backup model.

import { streamText, isStepCount, type LanguageModel, type ModelMessage } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { LUMI_CONFIG, type LumiEnv } from "./config";
import { buildSystemPrompt, LUMI_TOOLS, type Channel } from "./prompt";
import { createTools, type ProjectCard, type ToolContext } from "./tools";
import type { SaveLead } from "./leads";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface LumiRequest {
  channel: Channel;
  conversationId: string;
  turns: ChatTurn[]; // the conversation so far, ending with the person's new message
  whatsappNumber?: string;
}

export type LumiEvent =
  | { type: "text"; text: string }
  | { type: "projects"; projects: ProjectCard[] }
  | { type: "action"; action: "lead" | "demo" | "handoff"; saved: boolean }
  | { type: "tool"; name: string; input: unknown; output: unknown } // for tests and logs
  | { type: "error"; message: string }
  | { type: "done"; model: string; usedFallback: boolean };

export interface LumiDeps {
  env: LumiEnv;
  knowledge: string; // from buildKnowledge()
  compactKnowledge: string; // from buildKnowledge({ compact: true }), for models with small limits
  saveLead: SaveLead;
  now?: () => Date;
}

// One short line per error, never whole response objects (they can be long and contain request details).
function describeError(error: unknown): string {
  if (error instanceof Error) {
    const status = (error as { statusCode?: number }).statusCode;
    return `${error.name}${status ? ` ${status}` : ""}: ${error.message.slice(0, 200)}`;
  }
  return String(error).slice(0, 200);
}

const FRIENDLY_ERROR =
  "Sorry, I'm having trouble replying right now. Please try again in a moment, or reach the team at ilumotechnologies@gmail.com or 0901 747 1535.";

interface ModelOption {
  label: string;
  model: LanguageModel;
  compact: boolean;
}

// The models from LUMI_CONFIG, in order, skipping any provider without a key.
function modelChain(env: LumiEnv): ModelOption[] {
  const google = env.geminiApiKey ? createGoogle({ apiKey: env.geminiApiKey }) : undefined;
  const groq = env.groqApiKey ? createGroq({ apiKey: env.groqApiKey }) : undefined;
  const chain: ModelOption[] = [];
  for (const m of LUMI_CONFIG.models) {
    const provider = m.provider === "google" ? google : groq;
    if (provider) chain.push({ label: `${m.provider}/${m.id}`, model: provider(m.id), compact: m.compact });
  }
  return chain;
}

// Keeps the request within limits: recent messages only, each trimmed, starting with the person.
export function prepareMessages(turns: ChatTurn[]): ModelMessage[] {
  const recent = turns
    .filter((t) => t.content.trim())
    .slice(-LUMI_CONFIG.maxMessages)
    .map((t) => ({ role: t.role, content: t.content.slice(0, LUMI_CONFIG.maxMessageChars) }));
  while (recent.length && recent[0].role !== "user") recent.shift();
  return recent;
}

// A short note with the current time in WAT, so Lumi can answer "are you open now?".
// It goes after the knowledge, so the long, unchanging start of the prompt stays cacheable.
function timeNote(now: Date): string {
  const when = new Intl.DateTimeFormat("en-GB", {
    timeZone: LUMI_CONFIG.timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);
  return `Current date and time in Nigeria (WAT): ${when}.`;
}

const ACTIONS: Record<string, "lead" | "demo" | "handoff"> = {
  [LUMI_TOOLS.captureLead]: "lead",
  [LUMI_TOOLS.requestDemo]: "demo",
  [LUMI_TOOLS.handoff]: "handoff",
};

export async function* runLumi(req: LumiRequest, deps: LumiDeps): AsyncGenerator<LumiEvent> {
  const messages = prepareMessages(req.turns);
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    yield { type: "error", message: "Please type a message." };
    return;
  }

  const chain = modelChain(deps.env);
  if (!chain.length) {
    console.error("[lumi] no model keys configured");
    yield { type: "error", message: FRIENDLY_ERROR };
    return;
  }

  const time = timeNote(deps.now?.() ?? new Date());
  const instructionsFor = (compact: boolean) =>
    `${buildSystemPrompt(req.channel, compact ? deps.compactKnowledge : deps.knowledge)}\n\n${time}`;
  const ctx: ToolContext = {
    channel: req.channel,
    conversationId: req.conversationId,
    siteUrl: deps.env.siteUrl,
    whatsappNumber: req.whatsappNumber,
    saveLead: deps.saveLead,
  };

  for (let i = 0; i < chain.length; i++) {
    const option = chain[i];
    const isLast = i === chain.length - 1;
    let sentSomething = false;
    let failure: unknown;

    try {
      const result = streamText({
        model: option.model,
        instructions: instructionsFor(option.compact),
        messages,
        tools: createTools(ctx),
        stopWhen: isStepCount(LUMI_CONFIG.maxSteps),
        reasoning: LUMI_CONFIG.reasoning,
        maxOutputTokens: LUMI_CONFIG.maxOutputTokens,
        maxRetries: LUMI_CONFIG.retriesPerModel,
        onError: ({ error }) => console.error(`[lumi] ${option.label} error: ${describeError(error)}`),
      });

      for await (const part of result.stream) {
        if (part.type === "text-delta") {
          if (part.text) {
            sentSomething = true;
            yield { type: "text", text: part.text };
          }
        } else if (part.type === "tool-result") {
          sentSomething = true; // a tool may have saved a lead: never repeat it on another model
          const output = part.output as { saved?: boolean; projects?: ProjectCard[] };
          yield { type: "tool", name: part.toolName, input: part.input, output: part.output };
          if (part.toolName === LUMI_TOOLS.showProjects && output.projects?.length) {
            yield { type: "projects", projects: output.projects };
          }
          const action = ACTIONS[part.toolName];
          if (action) yield { type: "action", action, saved: !!output.saved };
        } else if (part.type === "tool-error") {
          console.error(`[lumi] tool ${part.toolName} failed: ${describeError(part.error)}`);
        } else if (part.type === "error") {
          failure = part.error;
          break;
        }
      }
    } catch (err) {
      failure = err;
    }

    if (!failure) {
      yield { type: "done", model: option.label, usedFallback: i > 0 };
      return;
    }
    if (sentSomething || isLast) {
      // Part of the reply already went out (or nothing is left to try): end politely.
      yield { type: "error", message: FRIENDLY_ERROR };
      return;
    }
    console.warn(`[lumi] ${option.label} failed before replying; trying ${chain[i + 1].label}`);
  }
}
