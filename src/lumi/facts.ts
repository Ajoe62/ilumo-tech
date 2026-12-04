// Reads docs/lumi/company-facts.md (the fill-in form) into structured facts for Lumi.
//
// Form format (see the file itself):
//   ## 2. Pricing                      -> section
//   ### ★ 2.3 Question text            -> item (★ = needed before launch)
//   Example: ...                       -> ignored (may run over several lines)
//   If blank: "..."                    -> what Lumi says when there is no answer
//   Answer: ...                        -> the answer (may run over several lines)
//   - Label: value                     -> list entries (social links)
//   | table | rows |                   -> table entries (pricing)
//   - Q: ... / A: ...                  -> question-and-answer pairs (section 8)

export interface FactEntry {
  label: string;
  value: string;
}

export interface FactItem {
  id: string; // "2.3"
  section: string; // "Pricing"
  question: string;
  required: boolean; // marked ★
  answer?: string;
  private: boolean; // answer is PRIVATE
  fallback?: string; // the "If blank" line
  entries: FactEntry[];
}

export interface ParsedFacts {
  items: FactItem[];
  faqs: { question: string; answer: string }[];
}

const SECTION = /^##\s+\d+\.\s+(.+)$/;
const ITEM = /^###\s+(★\s*)?(\d+(?:\.\d+)?)\s+(.+)$/;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const stripQuotes = (s: string) => s.replace(/^["“]|["”]$/g, "");

export function parseFacts(markdown: string): ParsedFacts {
  const items: FactItem[] = [];
  const faqs: ParsedFacts["faqs"] = [];
  let section = "";
  let item: FactItem | undefined;
  // which multi-line field the following plain lines belong to
  let mode: "none" | "example" | "fallback" | "answer" = "none";
  let tableHeader: string[] | undefined;
  let pendingQ: string | undefined;

  const finishAnswer = () => {
    if (item?.answer !== undefined) {
      item.answer = clean(item.answer);
      if (!item.answer) item.answer = undefined;
      else if (/^private$/i.test(item.answer)) {
        item.private = true;
        item.answer = undefined;
      }
    }
  };

  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();

    const sec = line.match(SECTION);
    if (sec) {
      finishAnswer();
      section = clean(sec[1]);
      item = undefined;
      mode = "none";
      tableHeader = undefined;
      continue;
    }

    const it = line.match(ITEM);
    if (it) {
      finishAnswer();
      item = { id: it[2], section, question: clean(it[3]), required: !!it[1], private: false, entries: [] };
      items.push(item);
      mode = "none";
      tableHeader = undefined;
      continue;
    }

    if (line === "---") {
      finishAnswer();
      item = undefined;
      mode = "none";
      continue;
    }

    // Free-form question-and-answer pairs (section 8 has no ### items)
    if (!item) {
      const q = line.match(/^-\s*Q:\s*(.*)$/);
      const a = line.match(/^A:\s*(.*)$/);
      if (q) pendingQ = clean(q[1]);
      else if (a && pendingQ && clean(a[1])) {
        faqs.push({ question: pendingQ, answer: clean(a[1]) });
        pendingQ = undefined;
      }
      continue;
    }

    if (line.startsWith("Example:")) {
      mode = "example";
      continue;
    }
    if (line.startsWith("If blank:")) {
      item.fallback = stripQuotes(clean(line.slice("If blank:".length)));
      mode = "fallback";
      continue;
    }
    if (line.startsWith("Answer:")) {
      item.answer = line.slice("Answer:".length);
      mode = "answer";
      continue;
    }

    // Table rows (pricing)
    if (line.startsWith("|")) {
      const cells = line.slice(1, line.endsWith("|") ? -1 : undefined).split("|").map(clean);
      if (cells.every((c) => /^-*$/.test(c))) continue; // |---|---| divider
      if (!tableHeader) {
        tableHeader = cells;
        continue;
      }
      const [label, ...rest] = cells;
      const parts = rest
        .map((v, i) => (v ? `${tableHeader![i + 1]}: ${v}` : ""))
        .filter(Boolean);
      if (label && parts.length) item.entries.push({ label, value: parts.join("; ") });
      continue;
    }

    // List entries (social links)
    const entry = line.match(/^-\s*(?:★\s*)?([^:]+):\s*(.*)$/);
    if (entry && mode !== "answer") {
      const value = clean(entry[2]);
      if (value) item.entries.push({ label: clean(entry[1]), value });
      continue;
    }

    if (mode === "answer") item.answer += "\n" + line;
    else if (mode === "fallback" && line) item.fallback = clean(`${item.fallback} ${line}`);
    // "example" lines and instruction text are ignored
  }
  finishAnswer();

  return { items, faqs };
}

export const isAnswered = (item: FactItem) => !!item.answer || item.entries.length > 0;
