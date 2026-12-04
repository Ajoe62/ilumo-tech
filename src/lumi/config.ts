// Lumi settings that are not secrets. Secrets come from the environment (see .env.example).

export const LUMI_CONFIG = {
  // Tried in order; the next one is used only if the previous one fails before replying.
  // Checked against the free keys on 2026-12-04:
  //   - gemini-3.5-flash replied in ~1.7 s. gemini-flash-latest / 3.8-flash took over 80 s.
  //   - Gemini free limits are per model, so flash-lite is a separate quota on the same key.
  //   - Groq's free tier allows only 8,000 tokens per minute, so it gets the compact knowledge.
  models: [
    { provider: "google", id: "gemini-3.5-flash", compact: false },
    { provider: "google", id: "gemini-3.5-flash-lite", compact: false },
    { provider: "groq", id: "openai/gpt-oss-120b", compact: true },
  ],
  // Chat needs quick, concise answers, not deep reasoning.
  reasoning: "low",
  maxOutputTokens: 1200,
  // At most this many model calls per reply (a tool call plus the answer after it is 2).
  maxSteps: 4,
  // Retries on each model before moving to the next one.
  retriesPerModel: 1,

  // Limits on what a visitor can send
  maxMessages: 24, // older messages are dropped
  maxMessageChars: 2000,

  timeZone: "Africa/Lagos", // WAT, for "are you open now?"
} as const;

export interface LumiEnv {
  geminiApiKey?: string;
  groqApiKey?: string;
  siteUrl?: string;
  sheetsWebhookUrl?: string;
  sheetsSecret?: string;
}

// Reads settings from any source that looks like process.env / import.meta.env.
export function readLumiEnv(source: Record<string, string | undefined>): LumiEnv {
  const get = (name: string) => source[name]?.trim() || undefined;
  return {
    geminiApiKey: get("GEMINI_API_KEY"),
    groqApiKey: get("GROQ_API_KEY"),
    siteUrl: get("PUBLIC_SITE_URL")?.replace(/\/$/, ""),
    sheetsWebhookUrl: get("GOOGLE_SHEETS_WEBHOOK_URL"),
    sheetsSecret: get("GOOGLE_SHEETS_SECRET"),
  };
}
