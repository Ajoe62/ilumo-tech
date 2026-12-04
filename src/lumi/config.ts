// Lumi settings that are not secrets. Secrets come from the environment (see .env.example).

export const LUMI_CONFIG = {
  // Tried in order; the next one is used only if the previous one fails before replying.
  // Checked against the free keys on 2026-12-04:
  //   - gemini-3.5-flash-lite replies in ~1.5 s and handled 100+ requests in a day of testing.
  //   - gemini-3.5-flash allows only 20 requests a day on the free tier, so it is a reserve.
  //     (Limits are per Google project; exact numbers are on the AI Studio rate-limit page.)
  //   - gemini-flash-latest / 3.8-flash took over 80 s per reply: not suitable for chat.
  //   - Groq's free tier allows only 8,000 tokens per minute, so it gets the compact knowledge.
  // With paid Gemini billing, put gemini-3.5-flash first for slightly richer answers.
  models: [
    { provider: "google", id: "gemini-3.5-flash-lite", compact: false },
    { provider: "google", id: "gemini-3.5-flash", compact: false },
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
  // Leads
  sheetsWebhookUrl?: string;
  sheetsSecret?: string;
  resendApiKey?: string;
  resendFrom: string;
  leadNotifyEmail?: string;
  databaseUrl?: string;
  // WhatsApp Cloud API
  whatsapp: {
    accessToken?: string;
    phoneNumberId?: string;
    appSecret?: string;
    verifyToken?: string;
    graphVersion: string;
  };
  adminPassword?: string;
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
    resendApiKey: get("RESEND_API_KEY"),
    // Until ilumo verifies its own domain in Resend, only Resend's test sender works,
    // and it can only send to the email address the Resend account was created with.
    resendFrom: get("RESEND_FROM") ?? "Lumi <onboarding@resend.dev>",
    leadNotifyEmail: get("LEAD_NOTIFY_EMAIL"),
    databaseUrl: get("DATABASE_URL"),
    whatsapp: {
      accessToken: get("WHATSAPP_ACCESS_TOKEN"),
      phoneNumberId: get("WHATSAPP_PHONE_NUMBER_ID"),
      appSecret: get("WHATSAPP_APP_SECRET"),
      verifyToken: get("WHATSAPP_VERIFY_TOKEN"),
      graphVersion: get("WHATSAPP_GRAPH_VERSION") ?? "v23.0",
    },
    adminPassword: get("ADMIN_PASSWORD"),
  };
}
