-- What each workspace has sent to X (src/lib/xUsage.ts). X bills us for every post, and far more for one with a link, so
-- plans have a monthly number of both (plans.ts). One row per post that went out: a thread's later posts and Inbox
-- replies too. Rows stay when the post or the channel is removed, so removing one never gives posts back. Server only.
-- Safe to run twice. Apply before the code that reads it goes live: until then, posts to X are refused.
create table if not exists public.x_usage (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces on delete cascade,
  -- The post_targets row, with no foreign key so the count outlives it. Null for an Inbox reply.
  target_id uuid,
  -- 0 is the post itself, 1 and up are a thread's later posts.
  part int not null default 0,
  has_link boolean not null default false,
  posted_at timestamptz not null default now(),
  unique (target_id, part)
);
create index if not exists x_usage_month on public.x_usage (workspace_id, posted_at);
alter table public.x_usage enable row level security;
revoke all on public.x_usage from anon, authenticated;
grant all on public.x_usage to service_role;
