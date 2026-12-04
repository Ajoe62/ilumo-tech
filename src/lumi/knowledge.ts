// Builds the knowledge document Lumi answers from.
//
// Sources, so the website and Lumi can never disagree:
//   - src/data/site.ts   services, products, process, contact details
//   - src/data/work.ts   published portfolio projects and product details (drafts are left out)
//   - docs/ilumo-brand-info-bank.md   brand summary, who we serve, how the services connect
//   - docs/lumi/company-facts.md      business facts and policies (blank answers become "unknown")
//
// The output is deterministic (same inputs, same text) so it can sit in a cached prompt prefix.

import { contact, contactHref, domainHref, domains, products, site, steps } from "../data/site";
import { publishedProjects, getPillar, workHref, type Project } from "../data/work";
import { isAnswered, parseFacts } from "./facts";

export interface KnowledgeSources {
  brandDoc: string; // contents of docs/ilumo-brand-info-bank.md
  factsDoc: string; // contents of docs/lumi/company-facts.md
  siteUrl?: string; // e.g. "https://example.com"; without it links are site paths like /services/ai-automation
  // A shorter version (about half the size) for backup models with small limits:
  // one-line projects, no brand summary or ecosystem notes.
  compact?: boolean;
}

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, "");
const bullets = (items: string[], indent = "") => items.map((i) => `${indent}- ${i}`).join("\n");

// Pulls "## N. TITLE" sections out of the brand doc by number.
function brandSection(doc: string, num: number): string {
  const lines = doc.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^##\\s+${num}\\.\\s`).test(l));
  if (start === -1) return "";
  const end = lines.findIndex((l, i) => i > start && /^##\s+\d+\.\s/.test(l));
  return lines
    .slice(start + 1, end === -1 ? undefined : end)
    .filter((l) => l.trim() !== "---")
    .join("\n")
    .trim();
}

function projectBlock(p: Project, url: (path: string) => string, isProduct = false, compact = false): string {
  if (compact) {
    return [
      `### ${p.title}`,
      `- ${p.type} for ${p.client}${p.status ? ` (${p.status})` : ""}. ${p.summary}`,
      isProduct && p.highlights?.length ? `- Features: ${p.highlights.join("; ")}` : "",
      `- Page: ${url(workHref(p.slug))}`,
      ...(p.links ?? []).map((l) => `- Live link: ${l.href}`),
    ]
      .filter(Boolean)
      .join("\n");
  }
  const lines = [
    `### ${p.title}`,
    `- Client: ${p.client}`,
    `- What it is: ${p.type}`,
    p.status ? `- Status: ${p.status}` : "",
    p.year ? `- Year: ${p.year}` : "",
    `- Industry: ${p.industry}`,
    isProduct ? "" : `- Service: ${getPillar(p.pillar).title}`,
    `- In one line: ${p.summary}`,
    `- The problem: ${p.challenge}`,
    `- What we built or did: ${p.built}`,
    p.highlights?.length ? `- Highlights:\n${bullets(p.highlights, "  ")}` : "",
    `- How it works:\n${bullets(p.howItWorks.map((s) => `${s.title}: ${s.text}`), "  ")}`,
    `- Result: ${p.result}`,
    p.metrics?.length ? `- Key figures:\n${bullets(p.metrics.map((m) => `${m.value} ${m.label}`), "  ")}` : "",
    p.stack?.length ? `- Built with: ${p.stack.join(", ")}` : "",
    `- Case study page: ${url(workHref(p.slug))}`,
    ...(p.links ?? []).map((l) => `- Live link: ${l.href}`),
  ];
  return lines.filter(Boolean).join("\n");
}

export function buildKnowledge({ brandDoc, factsDoc, siteUrl, compact = false }: KnowledgeSources): string {
  const base = siteUrl?.replace(/\/$/, "") ?? "";
  const url = (path: string) => `${base}${path}`;
  const facts = parseFacts(factsDoc);

  const ownProducts = publishedProjects.filter((p) => p.alsoIn?.includes("own-product") || p.pillar === "own-product");
  const clientWork = publishedProjects.filter((p) => !ownProducts.includes(p));

  const out: string[] = [];

  out.push(`# ilumo Technologies: knowledge for Lumi`);

  out.push(`## Company at a glance
- Name: ${site.name} (always write "ilumo" in lowercase)
- Positioning: Technology That Works for People and Businesses
- Motto: ${site.motto}
- Summary: ${site.description}${compact ? "" : `\n\n${brandSection(brandDoc, 1)}`}`);

  out.push(`## Contact
- Email: ${contact.email}
- Phone and WhatsApp: ${contact.phoneDisplay} (international: +234 901 747 1535)
- Contact page: ${url("/contact")}
- Services overview: ${url("/services")}
- Products page: ${url("/products")}
- Portfolio ("Our Work"): ${url("/work")}
- About page: ${url("/about")}`);

  // Services
  out.push(`## Services (${domains.length} areas, in official order)`);
  for (const d of domains) {
    if (compact) {
      out.push(`### ${d.num}. ${d.title} (${d.shortTitle})
- ${d.tagline}. Offers: ${d.offers.join("; ")}
- For: ${d.whoFor} Call to action: ${d.cta.label}. Page: ${url(domainHref(d.id))}`);
      continue;
    }
    out.push(`### ${d.num}. ${d.title}
- Short name: ${d.shortTitle}
- Tagline: ${d.tagline}
- Description: ${stripHtml(d.description)}
- What we offer:
${bullets(d.offers, "  ")}
- Who it's for: ${d.whoFor}
- Main call to action: ${d.cta.label}
- Service page: ${url(domainHref(d.id))}
- Contact form for this service: ${url(contactHref(d.id, d.cta.subject))}`);
  }
  out.push(`Note: Lumi itself is a live example of the "${domains.find((d) => d.id === "ai-automation")?.title}" service. ilumo builds assistants like Lumi for other businesses' websites, WhatsApp and Instagram.`);

  // Products
  out.push(`## Our own products (built and run by ilumo; these are products, not client services)`);
  for (const pr of products) {
    const detail = ownProducts.find((p) => p.slug === pr.id);
    out.push(
      [`### ${pr.name}`, `- Summary: ${pr.description}`, `- Call to action: Request a demo (${url(contactHref("education-technology", `${pr.name} demo request`))})`].join("\n") +
        (detail ? "\n" + projectBlock(detail, url, true, compact).split("\n").slice(1).join("\n") : ""),
    );
  }

  // Portfolio
  out.push(`## Client work (published portfolio)
Only these projects may be mentioned as ilumo's work. Never name any other client.`);
  for (const p of clientWork) out.push(projectBlock(p, url, false, compact));

  out.push(`## How we work (4 steps)
${steps.map((s, i) => `${i + 1}. ${s.title}. ${s.text}`).join("\n")}`);

  out.push(`## Who we serve, and where to send them
${brandSection(brandDoc, 6)}`);

  if (!compact) {
    out.push(`## How the services connect
${brandSection(brandDoc, 8)}`);
  }

  // Business facts
  const answered = facts.items.filter((i) => isAnswered(i));
  const unknown = facts.items.filter((i) => !isAnswered(i));

  const factLines: string[] = [];
  let lastSection = "";
  for (const i of answered) {
    if (i.section !== lastSection) {
      factLines.push(`### ${i.section}`);
      lastSection = i.section;
    }
    const body = [i.answer, ...i.entries.map((e) => `  - ${e.label}: ${e.value}`)].filter(Boolean).join("\n");
    factLines.push(`- ${i.question}\n  ${body.replace(/\n/g, "\n  ")}`);
  }
  out.push(`## Confirmed business facts\n${factLines.join("\n") || "(none yet)"}`);

  if (facts.faqs.length) {
    out.push(`## Questions customers often ask, with the team's usual answers
${facts.faqs.map((f) => `- Q: ${f.question}\n  A: ${f.answer}`).join("\n")}`);
  }

  out.push(`## Not confirmed yet: do not guess
The team has not confirmed the facts below. If someone asks about one, say you don't have that detail, use the suggested line where there is one, and offer to connect them with the team.
${unknown
  .map((i) => {
    if (i.private) return `- ${i.question} (private: the team shares this directly)`;
    return `- ${i.question}${i.fallback ? ` Suggested line: "${i.fallback}"` : ""}`;
  })
  .join("\n")}`);

  return out.join("\n\n") + "\n";
}
