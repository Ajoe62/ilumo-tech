// The actions Lumi can take. Names match LUMI_TOOLS in prompt.ts.

import { tool } from "ai";
import { z } from "zod";
import { publishedProjects, inPillar, workHref, type PillarId, type Industry } from "../data/work";
import { LUMI_TOOLS, type Channel } from "./prompt";
import type { Lead, SaveLead } from "./leads";

export interface ToolContext {
  channel: Channel;
  conversationId: string;
  siteUrl?: string;
  whatsappNumber?: string; // on WhatsApp we already know the person's number
  saveLead: SaveLead;
}

export interface ProjectCard {
  slug: string;
  title: string;
  client: string;
  type: string;
  summary: string;
  url: string;
  image?: string;
}

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).optional();

const contactFields = {
  name: text(80).describe("The person's name"),
  phone: optionalText(30).describe("Phone or WhatsApp number, if they gave one"),
  email: optionalText(120).describe("Email address, if they gave one"),
};

const PHONE = /^\+?[\d\s()-]{7,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Checks the contact details; returns a message for the model when something is missing.
function checkContact(input: { phone?: string; email?: string }, ctx: ToolContext): string | undefined {
  const phone = input.phone || ctx.whatsappNumber;
  if (!phone && !input.email) return "Missing contact: ask for a phone/WhatsApp number or an email, then try again.";
  if (input.phone && !PHONE.test(input.phone)) return "That phone number doesn't look right. Ask the person to check it.";
  if (input.email && !EMAIL.test(input.email)) return "That email address doesn't look right. Ask the person to check it.";
  return undefined;
}

async function save(ctx: ToolContext, lead: Omit<Lead, "channel" | "conversationId">) {
  const result = await ctx.saveLead({
    ...lead,
    phone: lead.phone || ctx.whatsappNumber,
    channel: ctx.channel,
    conversationId: ctx.conversationId,
  });
  return result.ok
    ? { saved: true, message: "Saved. Tell the person the team will reach out, and when they usually reply." }
    : {
        saved: false,
        message:
          "Saving failed. Apologise briefly and give the direct contacts instead: ilumotechnologies@gmail.com or call/WhatsApp 0901 747 1535.",
      };
}

const PILLARS = ["software-ai", "automation-agents", "social-media", "own-product"] as const satisfies readonly PillarId[];
const INDUSTRIES = ["Education", "Businesses", "Non-profits"] as const satisfies readonly Industry[];

export function createTools(ctx: ToolContext) {
  const url = (path: string) => `${ctx.siteUrl ?? ""}${path}`;

  return {
    [LUMI_TOOLS.captureLead]: tool({
      description:
        "Save a lead for the ilumo team to follow up: someone who wants a quote, wants to start a project or training, or asked to be contacted. Only call after the person agreed and confirmed their details.",
      inputSchema: z.object({
        ...contactFields,
        interest: text(80).describe("The service they are interested in, e.g. 'Software Development'"),
        need: text(500).describe("One or two sentences on what they need, in their words"),
        organisation: optionalText(120).describe("Their business, school or organisation, if given"),
      }),
      execute: async (input) => {
        const problem = checkContact(input, ctx);
        if (problem) return { saved: false, message: problem };
        return save(ctx, { type: "lead", ...input });
      },
    }),

    [LUMI_TOOLS.requestDemo]: tool({
      description:
        "Book a product demo (ResultPeak AI or JDSmartLearn AI) or a free automation consult. Only call after the person agreed and confirmed their details.",
      inputSchema: z.object({
        ...contactFields,
        product: z.enum(["ResultPeak AI", "JDSmartLearn AI", "Automation consult"]),
        organisation: text(120).describe("The school or business name"),
        need: optionalText(500).describe("Anything they said about what they want to see or solve"),
      }),
      execute: async ({ product, ...input }) => {
        const problem = checkContact(input, ctx);
        if (problem) return { saved: false, message: problem };
        return save(ctx, { type: "demo", interest: product, ...input });
      },
    }),

    [LUMI_TOOLS.handoff]: tool({
      description:
        "Bring in a human from the ilumo team: the person asked for a human, is ready to buy, has a complaint, or you could not help after two tries.",
      inputSchema: z.object({
        reason: z.enum(["asked-for-human", "ready-to-buy", "complaint", "could-not-answer", "other"]),
        summary: text(600).describe("A short summary of the conversation and what the person needs"),
        name: optionalText(80),
        phone: optionalText(30),
        email: optionalText(120),
      }),
      execute: async ({ reason, summary, ...contact }) => {
        // On the website, a handoff needs a way to reach the person.
        const problem = checkContact(contact, ctx);
        if (problem) return { saved: false, message: problem };
        return save(ctx, { type: "handoff", need: reason, summary, ...contact });
      },
    }),

    [LUMI_TOOLS.showProjects]: tool({
      description: "Show cards of ilumo's published work. Use when examples would help the person.",
      inputSchema: z.object({
        industry: z.enum(INDUSTRIES).optional(),
        service: z
          .enum(PILLARS)
          .optional()
          .describe("software-ai: websites and software; automation-agents: AI and automation; social-media; own-product: ilumo's own products"),
        limit: z.number().int().min(1).max(4).optional(),
      }),
      execute: async ({ industry, service, limit = 3 }) => {
        const projects: ProjectCard[] = publishedProjects
          .filter((p) => (!industry || p.industry === industry) && (!service || inPillar(p, service)))
          .slice(0, limit)
          .map((p) => ({
            slug: p.slug,
            title: p.title,
            client: p.client,
            type: p.type,
            summary: p.summary,
            url: url(workHref(p.slug)),
            image: p.cover?.src ? url(p.cover.src) : undefined,
          }));
        if (!projects.length) {
          return { shown: 0, projects, message: "No matching projects. Describe the closest relevant work instead." };
        }
        return {
          shown: projects.length,
          projects,
          message:
            ctx.channel === "web"
              ? "The cards are now visible to the person. Mention them briefly; don't repeat every detail."
              : "WhatsApp shows no cards. List each project's title, one short line, and its full link in your reply.",
        };
      },
    }),
  };
}

export type LumiTools = ReturnType<typeof createTools>;
