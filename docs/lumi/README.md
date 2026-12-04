# Lumi: the ilumo assistant

Lumi answers visitors on the ilumo website and on WhatsApp. It is also the live demo of the AI
assistants ilumo builds for clients.

## What to edit

| To change... | Edit |
|---|---|
| Services, products, process, contact details | `src/data/site.ts` (the website uses the same file) |
| Portfolio projects and product features | `src/data/work.ts` (drafts are never shown to Lumi) |
| Business facts: pricing, hours, payment, policies, FAQs | `docs/lumi/company-facts.md` |
| Brand summary, who we serve, how services connect | `docs/ilumo-brand-info-bank.md` (sections 1, 6 and 8) |
| How Lumi behaves and writes | `src/lumi/prompt.ts` |

Lumi never guesses. Anything left blank in `company-facts.md` becomes "not confirmed yet", and
Lumi offers to connect the person with the team instead.

## Check what Lumi knows

```
npm run lumi:preview
```

This writes the full knowledge and instructions to `docs/lumi/preview/` (not committed) and lists
the ★ facts that are still blank. Set `PUBLIC_SITE_URL` first to preview full links, as WhatsApp
will show them.

## Commands

All commands read settings from `.env` (see `.env.example`).

| Command | What it does |
|---|---|
| `npm run lumi:preview` | Shows what Lumi knows and which ★ facts are blank |
| `npm run lumi:chat` | Chat with Lumi in the terminal. Add `-- --whatsapp` for WhatsApp style, `-- --save-leads` to really write leads to the Sheet |
| `npm run lumi:eval` | Runs all test conversations and grades them. Add `-- --only=pricing,lead-1` or `-- --limit=10` to run fewer |
| `npm run dev` | The website with the live `/api/chat` endpoint |

## Models

Set in `src/lumi/config.ts`. Lumi tries them in order and moves on only if one fails before replying:

1. Gemini `gemini-3.5-flash` (main)
2. Gemini `gemini-3.5-flash-lite` (separate free quota on the same key)
3. Groq `openai/gpt-oss-120b` with the compact knowledge (Groq's free tier allows only 8,000 tokens a minute)

A lead that was already saved is never saved again by another model.

## Files

- `src/lumi/facts.ts` reads the facts form.
- `src/lumi/knowledge.ts` builds Lumi's knowledge from all the sources above (full and compact versions).
- `src/lumi/prompt.ts` holds Lumi's instructions, with separate formatting for the website and WhatsApp.
- `src/lumi/config.ts` holds models and limits; `.env` holds the keys.
- `src/lumi/engine.ts` runs a conversation turn and streams the reply. Every channel uses it.
- `src/lumi/tools.ts` holds Lumi's actions: save a lead, book a demo, hand over to a person, show projects.
- `src/lumi/leads.ts` sends leads to the Google Sheet (email and database come in Phase 3).
- `src/pages/api/chat.ts` is the website endpoint (`POST /api/chat`, streams server-sent events).
- `docs/lumi/google-sheets-webhook.gs` is the Apps Script behind the leads Sheet.
- `src/lumi/evals/cases.json` holds the test conversations Lumi must pass before each release.
  When you answer a fact in the form, update the test cases tagged with that fact's number.
