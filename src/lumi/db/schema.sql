-- Lumi database tables (Neon Postgres). Safe to run more than once: npm run lumi:db:setup

-- One row per conversation. Website: the browser's conversation id. WhatsApp: "wa:" + number.
create table if not exists lumi_conversations (
  id               text primary key,
  channel          text not null check (channel in ('web', 'whatsapp')),
  contact          text,                       -- WhatsApp number (website chats have none)
  contact_name     text,                       -- WhatsApp profile name, if shared
  started_at       timestamptz not null default now(),
  last_message_at  timestamptz not null default now(),
  message_count    integer not null default 0
);

-- Every message, in order.
create table if not exists lumi_messages (
  id               bigserial primary key,
  conversation_id  text not null references lumi_conversations(id) on delete cascade,
  role             text not null check (role in ('user', 'assistant')),
  content          text not null,
  model            text,                       -- which model wrote an assistant message
  created_at       timestamptz not null default now()
);
create index if not exists lumi_messages_conversation_idx on lumi_messages (conversation_id, created_at);

-- Leads, demo requests and handoffs (also sent to the Google Sheet and by email).
create table if not exists lumi_leads (
  id               bigserial primary key,
  created_at       timestamptz not null default now(),
  type             text not null check (type in ('lead', 'demo', 'handoff')),
  channel          text not null,
  conversation_id  text,
  name             text,
  phone            text,
  email            text,
  interest         text,
  organisation     text,
  need             text,
  summary          text,
  status           text not null default 'new'   -- new, contacted, won, lost
);
create index if not exists lumi_leads_created_idx on lumi_leads (created_at desc);

-- WhatsApp message ids already handled, so a message Meta delivers twice is answered once.
create table if not exists lumi_processed_messages (
  id               text primary key,
  created_at       timestamptz not null default now()
);

-- Small key/value store for housekeeping (for example, when old data was last cleaned up).
create table if not exists lumi_meta (
  key              text primary key,
  value            timestamptz not null default now()
);
create index if not exists lumi_conversations_last_idx on lumi_conversations (last_message_at desc);
