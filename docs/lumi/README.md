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
| `npm run lumi:db:setup` | Creates Lumi's database tables (run once after adding `DATABASE_URL`; safe to repeat) |
| `npm run dev` | The website with the chat widget and the live `/api/chat` endpoint |

## Models

Set in `src/lumi/config.ts`. Lumi tries them in order and moves on only if one fails before replying:

1. Gemini `gemini-3.5-flash-lite` (main)
2. Gemini `gemini-3.5-flash` (reserve: the free tier allows only 20 requests a day)
3. Groq `openai/gpt-oss-120b` with the compact knowledge (Groq's free tier allows only 8,000 tokens a minute)

Free Gemini limits are per Google project, and `npm run lumi:eval` uses the same quota as the live
site. Put a key from a second Google project in `GEMINI_EVAL_API_KEY` to keep them apart.

A lead that was already saved is never saved again by another model.

## Files

- `src/lumi/facts.ts` reads the facts form.
- `src/lumi/knowledge.ts` builds Lumi's knowledge from all the sources above (full and compact versions).
- `src/lumi/prompt.ts` holds Lumi's instructions, with separate formatting for the website and WhatsApp.
- `src/lumi/config.ts` holds models and limits; `.env` holds the keys.
- `src/lumi/engine.ts` runs a conversation turn and streams the reply. Every channel uses it.
- `src/lumi/tools.ts` holds Lumi's actions: save a lead, book a demo, hand over to a person, show projects.
- `src/lumi/leads.ts` sends each lead to the Google Sheet, an email alert (Resend) and the database at once.
  A lead counts as saved if any one of them works.
- `src/lumi/db/` holds the database tables (`schema.sql`) and queries. Without `DATABASE_URL`
  everything still works, but conversations aren't stored and WhatsApp has no memory between messages.
- `src/lumi/whatsapp.ts` checks Meta's signature, reads incoming messages, sends replies and fixes formatting.
- `src/pages/api/chat.ts` is the website endpoint (`POST /api/chat`, streams server-sent events).
- `src/pages/api/whatsapp.ts` is the WhatsApp webhook (`GET` for Meta's check, `POST` for messages).
- `src/components/LumiChat.astro` is the chat widget on every page.
- `docs/lumi/google-sheets-webhook.gs` is the Apps Script behind the leads Sheet.
- `src/lumi/evals/cases.json` holds the test conversations Lumi must pass before each release.
  When you answer a fact in the form, update the test cases tagged with that fact's number.

## Switching on each part

| Part | Needs | Then |
|---|---|---|
| Lead emails | `RESEND_API_KEY`, `LEAD_NOTIFY_EMAIL` | Until a domain is verified in Resend, emails only reach the address the Resend account was created with |
| Database | `DATABASE_URL` | Run `npm run lumi:db:setup` once |
| WhatsApp | The four `WHATSAPP_*` values, and the site live on Vercel | In Meta's app dashboard → WhatsApp → Configuration: Callback URL `https://<your-site>/api/whatsapp`, Verify token = `WHATSAPP_VERIFY_TOKEN`, then subscribe to the **messages** field |

WhatsApp works best with the database: it is how Lumi remembers the last 24 hours of a chat
(for example, to confirm a lead's details across messages) and avoids answering a message twice.

## Admin page

`https://www.ilumotechnologies.com/admin` (needs `ADMIN_PASSWORD` and the database).

- **Overview**: conversations and leads this week, the latest leads, and questions Lumi couldn't answer.
- **Leads**: everyone who asked for a quote, a demo or a person. Change the status (new, contacted, won, lost) as you follow up.
- **Conversations**: every chat, website and WhatsApp, with the full transcript.
- **Unanswered**: replies where Lumi said it didn't have a detail. Add the answer to `docs/lumi/company-facts.md`, redeploy, and Lumi uses it from then on.

Sign-in lasts 12 hours. Changing `ADMIN_PASSWORD` signs everyone out. After 8 wrong passwords, sign-in is paused for 15 minutes.

## Privacy and data retention

- The Privacy Policy is at `/privacy` (`src/pages/privacy.astro`). Update it if you change providers or what Lumi stores.
- Chats are deleted automatically 12 months after the last message (`src/lumi/retention.ts`). The clean-up runs at most once a day, in the background after a chat, so no scheduled job is needed.
- Leads are kept until you delete them.

## Case study

The portfolio entry "Lumi, the ilumo AI Assistant" is in `src/data/work.ts` with `draft: true`. To publish it: add
`public/work/lumi-ai-assistant/cover.webp` (1440×900 screenshot) and `mobile.webp` (390×844), approve the text, and
remove `draft: true`. Once published, Lumi can mention it too.
