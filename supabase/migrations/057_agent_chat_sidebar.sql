-- The Agents chat panel (AgentChats.tsx): starred chats on top, the rest by when they were last used.
alter table public.agent_chats add column if not exists starred boolean not null default false;
alter table public.agent_chats add column if not exists updated_at timestamptz not null default now();
update public.agent_chats c set updated_at = coalesce((select max(m.created_at) from public.agent_messages m where m.chat_id = c.id), c.created_at);
create index if not exists agent_chats_recent on public.agent_chats (workspace_id, user_id, updated_at desc);
