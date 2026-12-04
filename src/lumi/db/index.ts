// Lumi's database (Neon Postgres over HTTP, which suits serverless functions).
// Every function quietly does nothing when DATABASE_URL is not set, so Lumi keeps working
// without a database (WhatsApp then has no memory of earlier messages).

import { neon } from "@neondatabase/serverless";
import type { ChatTurn } from "../engine";
import type { Lead } from "../leads";
import type { Channel } from "../prompt";

export type Sql = ReturnType<typeof neon>;

const clients = new Map<string, Sql>();
export function getSql(databaseUrl: string | undefined): Sql | undefined {
  if (!databaseUrl) return undefined;
  let sql = clients.get(databaseUrl);
  if (!sql) {
    sql = neon(databaseUrl);
    clients.set(databaseUrl, sql);
  }
  return sql;
}

const log = (what: string, err: unknown) =>
  console.error(`[lumi] database ${what} failed: ${err instanceof Error ? err.message.slice(0, 200) : String(err)}`);

export interface TurnLog {
  conversationId: string;
  channel: Channel;
  contact?: string;
  contactName?: string;
  user: string;
  assistant: string;
  model?: string;
}

// Saves one exchange (the person's message and Lumi's reply).
export async function logTurn(sql: Sql | undefined, t: TurnLog): Promise<void> {
  if (!sql) return;
  try {
    const rows: Array<[string, string, string | null]> = [["user", t.user, null]];
    if (t.assistant) rows.push(["assistant", t.assistant, t.model ?? null]);
    await sql.transaction([
      sql`insert into lumi_conversations (id, channel, contact, contact_name)
          values (${t.conversationId}, ${t.channel}, ${t.contact ?? null}, ${t.contactName ?? null})
          on conflict (id) do update set
            last_message_at = now(),
            message_count = lumi_conversations.message_count + ${rows.length},
            contact_name = coalesce(excluded.contact_name, lumi_conversations.contact_name)`,
      ...rows.map(
        ([role, content, model]) =>
          sql`insert into lumi_messages (conversation_id, role, content, model)
              values (${t.conversationId}, ${role}, ${content}, ${model})`,
      ),
    ]);
  } catch (err) {
    log("logTurn", err);
  }
}

// Recent messages of a conversation, oldest first (used for WhatsApp memory).
export async function recentTurns(sql: Sql | undefined, conversationId: string, sinceHours: number, limit: number): Promise<ChatTurn[]> {
  if (!sql) return [];
  try {
    const rows = (await sql`
      select role, content from (
        select role, content, created_at from lumi_messages
        where conversation_id = ${conversationId}
          and created_at > now() - make_interval(hours => ${sinceHours})
        order by created_at desc
        limit ${limit}
      ) recent order by created_at asc`) as Array<{ role: "user" | "assistant"; content: string }>;
    return rows.map((r) => ({ role: r.role, content: r.content }));
  } catch (err) {
    log("recentTurns", err);
    return [];
  }
}

export async function saveLeadRow(sql: Sql | undefined, lead: Lead): Promise<boolean> {
  if (!sql) return false;
  try {
    await sql`insert into lumi_leads (type, channel, conversation_id, name, phone, email, interest, organisation, need, summary)
              values (${lead.type}, ${lead.channel}, ${lead.conversationId}, ${lead.name ?? null}, ${lead.phone ?? null},
                      ${lead.email ?? null}, ${lead.interest ?? null}, ${lead.organisation ?? null}, ${lead.need ?? null},
                      ${lead.summary ?? null})`;
    return true;
  } catch (err) {
    log("saveLeadRow", err);
    return false;
  }
}

// Returns true the first time a WhatsApp message id is seen, false for repeats.
// Without a database, falls back to this server instance's memory.
const seenInMemory = new Set<string>();
export async function claimMessage(sql: Sql | undefined, messageId: string): Promise<boolean> {
  if (sql) {
    try {
      const rows = (await sql`insert into lumi_processed_messages (id) values (${messageId})
                              on conflict (id) do nothing returning id`) as unknown[];
      return rows.length > 0;
    } catch (err) {
      log("claimMessage", err);
    }
  }
  if (seenInMemory.has(messageId)) return false;
  seenInMemory.add(messageId);
  if (seenInMemory.size > 10_000) seenInMemory.clear();
  return true;
}
