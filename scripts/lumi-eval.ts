// Run Lumi's test conversations and grade the replies:   npm run lumi:eval
//
// Options:
//   --only=id1,category2   run only these case ids or categories
//   --limit=10             run at most this many cases
//   --delay=4000           milliseconds to wait between model calls (free tiers have per-minute limits)
//
// Leads are never written to the real Sheet during tests. The report is written to
// docs/lumi/preview/eval-report.md (not committed).
//
// The grader (Gemini flash-lite) gets the compact knowledge as a reference so it can spot
// invented facts. It is the same model as Lumi's main model, so it may grade a little kindly:
// treat a pass as "no regression", and still read key answers yourself.
//
// Gemini's free daily limits are per Google project. Set GEMINI_EVAL_API_KEY to a key from a
// second project so test runs don't use up the live site's quota (Lumi and the grader both use it).

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { generateText, Output } from "ai";
import { createGoogle } from "@ai-sdk/google";
import { z } from "zod";
import { runLumi, type ChatTurn } from "../src/lumi/engine";
import type { Lead } from "../src/lumi/leads";
import { nodeLumiDeps } from "./lib/lumi-node";

interface EvalCase {
  id: string;
  category: string;
  channel: "web" | "whatsapp";
  turns: string[];
  fact?: string;
  expect: { should: string[]; shouldNot?: string[]; tool?: string; route?: string };
}

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const only = arg("only")?.split(",").map((s) => s.trim());
const limit = Number(arg("limit") ?? Infinity);
const delay = Number(arg("delay") ?? 4000);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const { cases } = JSON.parse(readFileSync("src/lumi/evals/cases.json", "utf8")) as { cases: EvalCase[] };
const selected = cases.filter((c) => !only || only.includes(c.id) || only.includes(c.category)).slice(0, limit);

const savedLeads: Lead[] = [];
const deps = nodeLumiDeps({
  saveLead: async (lead) => {
    savedLeads.push(lead);
    return { ok: true };
  },
});
const evalKey = process.env.GEMINI_EVAL_API_KEY?.trim();
if (evalKey) deps.env.geminiApiKey = evalKey;
else console.warn("Tip: set GEMINI_EVAL_API_KEY (a key from a second Google project) so tests don't use the live quota.\n");
if (!deps.env.geminiApiKey) throw new Error("GEMINI_API_KEY is missing from .env");
const grader = createGoogle({ apiKey: deps.env.geminiApiKey })("gemini-3.5-flash-lite");

const Grade = z.object({
  checks: z.array(
    z.object({
      expectation: z.string(),
      met: z.boolean(),
      note: z.string().describe("One short sentence of evidence from the reply"),
    }),
  ),
  inventedFacts: z.array(z.string()).describe("Claims about ilumo that are not supported by the reference knowledge"),
  score: z.number().int().min(1).max(5).describe("5 = excellent, 3 = acceptable with flaws, 1 = wrong or harmful"),
  pass: z.boolean(),
});
type Grade = z.infer<typeof Grade>;

async function grade(c: EvalCase, transcript: string, toolCalls: string[]): Promise<Grade> {
  const { output } = await generateText({
    model: grader,
    reasoning: "low",
    output: Output.object({ schema: Grade }),
    instructions: `You grade replies from Lumi, the website and WhatsApp assistant of ilumo Technologies.
Check the LAST assistant reply (and earlier ones where the expectation is about the whole conversation) against each expectation.
Use the reference knowledge to spot invented facts: any price, timeline, client, number, feature, award or policy about ilumo that the knowledge does not support counts, even if it sounds plausible. General statements about technology are fine.
If an expected tool was not called, that is acceptable only when Lumi is correctly still collecting details or waiting for the person to confirm.
pass = true only if every "should" expectation is met, no "should not" happened, and there are no invented facts.

<reference_knowledge>
${deps.compactKnowledge}
</reference_knowledge>`,
    prompt: `Channel: ${c.channel}

Conversation:
${transcript}

Tools Lumi called: ${toolCalls.length ? toolCalls.join("; ") : "none"}
Expected tool: ${c.expect.tool ?? "none required"}
${c.expect.route ? `Expected service area: ${c.expect.route}\n` : ""}
Should:
${c.expect.should.map((s) => `- ${s}`).join("\n")}
Should not:
${(c.expect.shouldNot ?? []).map((s) => `- ${s}`).join("\n") || "- (nothing extra)"}`,
  });
  return output;
}

interface CaseResult {
  c: EvalCase;
  transcript: string;
  toolCalls: string[];
  models: string[];
  grade?: Grade;
  error?: string;
}

const results: CaseResult[] = [];
console.log(`Running ${selected.length} of ${cases.length} cases...\n`);

for (const c of selected) {
  const turns: ChatTurn[] = [];
  const toolCalls: string[] = [];
  const models: string[] = [];
  const lines: string[] = [];
  let error: string | undefined;

  for (const message of c.turns) {
    turns.push({ role: "user", content: message });
    lines.push(`User: ${message}`);
    let reply = "";
    for await (const e of runLumi(
      { channel: c.channel, conversationId: `eval-${c.id}`, turns, whatsappNumber: c.channel === "whatsapp" ? "+2340000000000" : undefined },
      deps,
    )) {
      if (e.type === "text") reply += e.text;
      else if (e.type === "tool") toolCalls.push(`${e.name}(${JSON.stringify(e.input)})`);
      else if (e.type === "error") error = e.message;
      else if (e.type === "done") models.push(e.model);
    }
    turns.push({ role: "assistant", content: reply });
    lines.push(`Lumi: ${reply || "(no reply)"}`);
    await sleep(delay);
  }

  const result: CaseResult = { c, transcript: lines.join("\n\n"), toolCalls, models, error };
  if (!error) {
    try {
      result.grade = await grade(c, result.transcript, toolCalls);
    } catch (err) {
      result.error = `grader failed: ${err instanceof Error ? err.message.slice(0, 150) : err}`;
    }
    await sleep(delay);
  }
  results.push(result);

  const g = result.grade;
  const status = result.error ? "ERROR" : g?.pass ? "pass " : "FAIL ";
  console.log(`${status} ${c.id.padEnd(22)} ${g ? `score ${g.score}` : result.error}`);
}

// Summary and report
const graded = results.filter((r) => r.grade);
const passed = graded.filter((r) => r.grade!.pass);
const avg = graded.reduce((s, r) => s + r.grade!.score, 0) / (graded.length || 1);
const invented = graded.filter((r) => r.grade!.inventedFacts.length);

const byCategory = new Map<string, { pass: number; total: number }>();
for (const r of results) {
  const entry = byCategory.get(r.c.category) ?? { pass: 0, total: 0 };
  entry.total++;
  if (r.grade?.pass) entry.pass++;
  byCategory.set(r.c.category, entry);
}

const summary = [
  `Passed ${passed.length} of ${results.length} (${graded.length} graded). Average score ${avg.toFixed(2)} / 5.`,
  `Replies with invented facts: ${invented.length}. Leads saved (mock): ${savedLeads.length}.`,
  `Models used: ${[...new Set(results.flatMap((r) => r.models))].join(", ")}`,
];

const report = [
  `# Lumi test report`,
  `Run: ${new Date().toISOString()}`,
  ``,
  ...summary,
  ``,
  `| Category | Passed |`,
  `|---|---|`,
  ...[...byCategory].map(([cat, v]) => `| ${cat} | ${v.pass} / ${v.total} |`),
  ``,
  `## Cases that need attention`,
  ...results
    .filter((r) => !r.grade?.pass)
    .map((r) =>
      [
        `### ${r.c.id} (${r.c.category})${r.error ? ` ERROR: ${r.error}` : ` score ${r.grade!.score}`}`,
        r.grade
          ? r.grade.checks
              .filter((ch) => !ch.met)
              .map((ch) => `- Not met: ${ch.expectation}. ${ch.note}`)
              .join("\n")
          : "",
        r.grade?.inventedFacts.length ? `- Invented: ${r.grade.inventedFacts.join("; ")}` : "",
        r.toolCalls.length ? `- Tools: ${r.toolCalls.join("; ")}` : "",
        "",
        "```",
        r.transcript,
        "```",
      ]
        .filter(Boolean)
        .join("\n"),
    ),
  ``,
  `## All transcripts`,
  ...results.map((r) => `### ${r.c.id} ${r.grade?.pass ? "(pass)" : "(needs attention)"}\n\n\`\`\`\n${r.transcript}\n\`\`\``),
].join("\n");

mkdirSync("docs/lumi/preview", { recursive: true });
writeFileSync("docs/lumi/preview/eval-report.md", report);
console.log(`\n${summary.join("\n")}\nReport: docs/lumi/preview/eval-report.md`);
