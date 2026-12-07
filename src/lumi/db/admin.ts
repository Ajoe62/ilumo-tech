// Queries for the Lumi admin pages, plus the daily clean-up of old data.

import type { Sql } from "./index";

export const LEAD_STATUSES = ["new", "contacted", "won", "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

import { CHAT_RETENTION_MONTHS } from "../retention";
export { CHAT_RETENTION_MONTHS };

export interface DashboardStats {
  conversationsToday: number;
  conversationsWeek: number;
  messagesWeek: number;
  leadsNew: number;
  leadsWeek: number;
  webWeek: number;
  whatsappWeek: number;
}

export async function dashboardStats(sql: Sql): Promise<DashboardStats> {
  const [row] = (await sql`
    select
      (select count(*) from lumi_conversations where last_message_at >= date_trunc('day', now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos')::int as "conversationsToday",
      (select count(*) from lumi_conversations where last_message_at > now() - interval '7 days')::int as "conversationsWeek",
      (select count(*) from lumi_messages where created_at > now() - interval '7 days')::int as "messagesWeek",
      (select count(*) from lumi_leads where status = 'new')::int as "leadsNew",
      (select count(*) from lumi_leads where created_at > now() - interval '7 days')::int as "leadsWeek",
      (select count(*) from lumi_conversations where channel = 'web' and last_message_at > now() - interval '7 days')::int as "webWeek",
      (select count(*) from lumi_conversations where channel = 'whatsapp' and last_message_at > now() - interval '7 days')::int as "whatsappWeek"
  `) as DashboardStats[];
  return row;
}

export interface LeadRow {
  id: number;
  created_at: string;
  type: "lead" | "demo" | "handoff";
  channel: string;
  conversation_id: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  interest: string | null;
  organisation: string | null;
  need: string | null;
  summary: string | null;
  status: LeadStatus;
}

export async function listLeads(sql: Sql, status?: LeadStatus, limit = 100): Promise<LeadRow[]> {
  return (status
    ? await sql`select * from lumi_leads where status = ${status} order by created_at desc limit ${limit}`
    : await sql`select * from lumi_leads order by created_at desc limit ${limit}`) as LeadRow[];
}

export async function setLeadStatus(sql: Sql, id: number, status: LeadStatus): Promise<void> {
  await sql`update lumi_leads set status = ${status} where id = ${id}`;
}

export interface ConversationRow {
  id: string;
  channel: "web" | "whatsapp";
  contact: string | null;
  contact_name: string | null;
  started_at: string;
  last_message_at: string;
  message_count: number;
  first_message: string | null;
  has_lead: boolean;
}

export async function listConversations(sql: Sql, channel?: "web" | "whatsapp", limit = 50, offset = 0): Promise<ConversationRow[]> {
  return (await sql`
    select c.*,
      (select m.content from lumi_messages m where m.conversation_id = c.id and m.role = 'user' order by m.created_at asc limit 1) as first_message,
      exists (select 1 from lumi_leads l where l.conversation_id = c.id) as has_lead
    from lumi_conversations c
    where ${channel ?? null}::text is null or c.channel = ${channel ?? null}
    order by c.last_message_at desc
    limit ${limit} offset ${offset}`) as ConversationRow[];
}

export interface MessageRow {
  id: number;
  role: "user" | "assistant";
  content: string;
  model: string | null;
  created_at: string;
}

export async function getConversation(sql: Sql, id: string) {
  const [conversation] = (await sql`select * from lumi_conversations where id = ${id}`) as ConversationRow[];
  if (!conversation) return undefined;
  const messages = (await sql`select id, role, content, model, created_at from lumi_messages
                              where conversation_id = ${id} order by created_at asc, id asc`) as MessageRow[];
  const leads = (await sql`select * from lumi_leads where conversation_id = ${id} order by created_at asc`) as LeadRow[];
  return { conversation, messages, leads };
}

// Replies where Lumi said it didn't have the answer. The person's question just before each
// one is a good candidate for a new answer in docs/lumi/company-facts.md (section 8).
const UNSURE_PATTERNS = [
  "%don't have that%",
  "%don’t have that%",
  "%do not have that%",
  "%don't have the exact%",
  "%don’t have the exact%",
  "%don't have specific%",
  "%don't have details%",
  "%not confirmed%",
  "%haven't confirmed%",
  "%not been confirmed%",
  "%i'm not sure%",
  "%i am not sure%",
  "%can't help with that%",
  "%cannot help with that%",
  "%don't have information%",
  "%don't have any information%",
];

export interface UnansweredRow {
  conversation_id: string;
  channel: string;
  question: string;
  answer: string;
  created_at: string;
}

export async function unansweredQuestions(sql: Sql, days = 30, limit = 100): Promise<UnansweredRow[]> {
  return (await sql`
    with ordered as (
      select m.conversation_id, m.role, m.content, m.created_at, c.channel,
             lag(m.content) over (partition by m.conversation_id order by m.created_at, m.id) as previous
      from lumi_messages m join lumi_conversations c on c.id = m.conversation_id
      where m.created_at > now() - make_interval(days => ${days})
    )
    select conversation_id, channel, previous as question, content as answer, created_at
    from ordered
    where role = 'assistant' and previous is not null and lower(content) like any (${UNSURE_PATTERNS})
    order by created_at desc
    limit ${limit}`) as UnansweredRow[];
}

// Deletes chats older than the retention period, at most once a day. Called from the chat
// endpoints in the background, so no scheduled job is needed.
export async function maybeCleanup(sql: Sql | undefined): Promise<void> {
  if (!sql) return;
  try {
    const due = (await sql`
      insert into lumi_meta (key, value) values ('last_cleanup', now())
      on conflict (key) do update set value = now()
        where lumi_meta.value < now() - interval '1 day'
      returning key`) as unknown[];
    if (!due.length) return;
    await sql`delete from lumi_conversations
              where last_message_at < now() - make_interval(months => ${CHAT_RETENTION_MONTHS})`;
    await sql`delete from lumi_processed_messages where created_at < now() - interval '7 days'`;
  } catch (err) {
    console.error("[lumi] cleanup failed:", err instanceof Error ? err.message.slice(0, 200) : err);
  }
}
