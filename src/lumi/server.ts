// Server-side setup for the website (Astro/Vercel). The documents are bundled at build time,
// so the serverless function needs no file access.

import brandDoc from "../../docs/ilumo-brand-info-bank.md?raw";
import factsDoc from "../../docs/lumi/company-facts.md?raw";
import { readLumiEnv, type LumiEnv } from "./config";
import { buildKnowledge } from "./knowledge";
import { createLeadSaver } from "./leads";
import type { LumiDeps } from "./engine";

let cached: { env: LumiEnv; deps: LumiDeps } | undefined;

export function getLumiDeps(): LumiDeps {
  if (cached) return cached.deps;
  // Vercel provides process.env at runtime; astro dev provides import.meta.env from .env.
  const env = readLumiEnv({ ...import.meta.env, ...process.env });
  const deps: LumiDeps = {
    env,
    knowledge: buildKnowledge({ brandDoc, factsDoc, siteUrl: env.siteUrl }),
    compactKnowledge: buildKnowledge({ brandDoc, factsDoc, siteUrl: env.siteUrl, compact: true }),
    saveLead: createLeadSaver(env),
  };
  cached = { env, deps };
  return deps;
}
