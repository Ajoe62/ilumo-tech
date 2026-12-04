// Server-side setup for the website (Astro/Vercel). The documents are bundled at build time,
// so the serverless function needs no file access.

import brandDoc from "../../docs/ilumo-brand-info-bank.md?raw";
import factsDoc from "../../docs/lumi/company-facts.md?raw";
import { readLumiEnv, type LumiEnv } from "./config";
import { buildKnowledge } from "./knowledge";
import { createLeadSaver } from "./leads";
import { getSql, type Sql } from "./db";
import type { LumiDeps } from "./engine";

export interface LumiServer {
  env: LumiEnv;
  sql?: Sql;
  deps: LumiDeps;
}

let cached: LumiServer | undefined;

export function getLumiServer(): LumiServer {
  if (cached) return cached;
  // Vercel provides process.env at runtime; astro dev provides import.meta.env from the .env
  // files. Use whichever has a value: process.env can hold empty copies of .env lines in dev.
  const meta = import.meta.env as Record<string, string | undefined>;
  const merged: Record<string, string | undefined> = {};
  for (const key of new Set([...Object.keys(meta), ...Object.keys(process.env)])) {
    merged[key] = process.env[key]?.trim() || meta[key];
  }
  const env = readLumiEnv(merged);
  const sql = getSql(env.databaseUrl);
  const deps: LumiDeps = {
    env,
    knowledge: buildKnowledge({ brandDoc, factsDoc, siteUrl: env.siteUrl }),
    compactKnowledge: buildKnowledge({ brandDoc, factsDoc, siteUrl: env.siteUrl, compact: true }),
    saveLead: createLeadSaver(env, sql),
  };
  cached = { env, sql, deps };
  return cached;
}
