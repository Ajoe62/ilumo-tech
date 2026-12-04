// npm run lumi:preview
// Writes what Lumi will know to docs/lumi/preview/ so you can read it, and lists the
// ★ facts that are still blank. Set PUBLIC_SITE_URL to preview full links (as WhatsApp will use).

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildKnowledge } from "../src/lumi/knowledge";
import { isAnswered, parseFacts } from "../src/lumi/facts";
import { buildSystemPrompt } from "../src/lumi/prompt";

const brandDoc = readFileSync("docs/ilumo-brand-info-bank.md", "utf8");
const factsDoc = readFileSync("docs/lumi/company-facts.md", "utf8");
const siteUrl = process.env.PUBLIC_SITE_URL;

const knowledge = buildKnowledge({ brandDoc, factsDoc, siteUrl });
const outDir = "docs/lumi/preview";
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/knowledge.md`, knowledge);
writeFileSync(`${outDir}/system-prompt-web.md`, buildSystemPrompt("web", knowledge));
writeFileSync(`${outDir}/system-prompt-whatsapp.md`, buildSystemPrompt("whatsapp", knowledge));

const { items, faqs } = parseFacts(factsDoc);
const answered = items.filter(isAnswered);
const missingRequired = items.filter((i) => i.required && !isAnswered(i) && !i.private);

// Rough size: about 4 characters per token for English text.
const approxTokens = (s: string) => Math.round(s.length / 4);

console.log(`Lumi preview written to ${outDir}/`);
console.log(`  knowledge: ~${approxTokens(knowledge).toLocaleString()} tokens`);
console.log(`  full web prompt: ~${approxTokens(buildSystemPrompt("web", knowledge)).toLocaleString()} tokens`);
const compact = buildKnowledge({ brandDoc, factsDoc, siteUrl, compact: true });
writeFileSync(`${outDir}/knowledge-compact.md`, compact);
console.log(`  compact web prompt (backup model): ~${approxTokens(buildSystemPrompt("web", compact)).toLocaleString()} tokens`);
console.log(`  facts answered: ${answered.length} of ${items.length}; customer Q&As: ${faqs.length}`);
if (missingRequired.length) {
  console.log(`\n★ items still blank (Lumi will use the fallback line for these):`);
  for (const i of missingRequired) console.log(`  ${i.id.padEnd(4)} ${i.question}`);
}
