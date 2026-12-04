// Lumi setup for command-line scripts (chat and tests). Run them with: node --env-file=.env
// (the npm scripts do this for you).

import { readFileSync } from "node:fs";
import { readLumiEnv } from "../../src/lumi/config";
import { buildKnowledge } from "../../src/lumi/knowledge";
import { createLeadSaver, type SaveLead } from "../../src/lumi/leads";
import { getSql } from "../../src/lumi/db";
import type { LumiDeps } from "../../src/lumi/engine";

export function nodeLumiDeps(options: { saveLead?: SaveLead } = {}): LumiDeps {
  const env = readLumiEnv(process.env);
  const sources = {
    brandDoc: readFileSync("docs/ilumo-brand-info-bank.md", "utf8"),
    factsDoc: readFileSync("docs/lumi/company-facts.md", "utf8"),
    siteUrl: env.siteUrl,
  };
  return {
    env,
    knowledge: buildKnowledge(sources),
    compactKnowledge: buildKnowledge({ ...sources, compact: true }),
    saveLead: options.saveLead ?? createLeadSaver(env, getSql(env.databaseUrl)),
  };
}
