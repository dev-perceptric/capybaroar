-- Automatic replies to comments. Safe to run twice. Nothing answers anyone until a person turns a channel on.
-- 1. auto_replies: one row per channel that was set up, with its keyword rules and what AI may use.
-- 2. auto_reply_log: one row per comment looked at, written before anything is sent, so no comment is answered twice.
-- 3. claim_auto_replies: hands each waiting comment to one server, once.

create table if not exists public.auto_replies (
  channel_id uuid primary key references public.channels on delete cascade,
  workspace_id uuid not null references public.workspaces on delete cascade,
  active boolean not null default false,
  -- [{ "words": ["price", "how much"], "reply": "..." }]: the first rule whose words are in a comment answers it.
  rules jsonb not null default '[]' check (jsonb_typeof(rules) = 'array'),
  -- AI answers what no rule matches, using only these facts and the brand's posts.
  ai boolean not null default false,
  facts text not null default '' check (char_length(facts) <= 4000),
  -- When it was last turned on: comments from before are never answered automatically.
  since timestamptz,
  -- Why it can't answer right now (out of credits, a network's refusal). Cleared by the next answer that goes out.
  error text,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  check (not active or since is not null)
);
create index if not exists auto_replies_ws on public.auto_replies (workspace_id);
alter table public.auto_replies enable row level security;
drop policy if exists read_auto_replies on public.auto_replies;
create policy read_auto_replies on public.auto_replies for select to authenticated
  using (exists (select 1 from public.channels c where c.id = channel_id and public.sees_brand(c.workspace_id, c.brand_id)));
grant select on public.auto_replies to authenticated;
grant all on public.auto_replies to service_role;

create table if not exists public.auto_reply_log (
  item_id uuid primary key references public.inbox_items on delete cascade,
  workspace_id uuid not null references public.workspaces on delete cascade,
  channel_id uuid not null references public.channels on delete cascade,
  thread_id text not null,
  author_key text not null,
  -- working: claimed. sent: answered. left: waits for a person. failed: the network's answer was unclear, so it may
  -- have gone out; it is never sent again.
  status text not null default 'working' check (status in ('working', 'sent', 'left', 'failed')),
  how text check (how in ('rule', 'ai')),
  reason text,
  -- The network's id of our answer, to show it as automatic in the Inbox.
  reply_id text,
  created_at timestamptz not null default now()
);
-- One automatic answer per person in a thread, even when two servers look at once.
create unique index if not exists auto_reply_log_once on public.auto_reply_log (channel_id, thread_id, author_key) where status <> 'left';
create index if not exists auto_reply_log_recent on public.auto_reply_log (channel_id, created_at);
create index if not exists auto_reply_log_thread on public.auto_reply_log (channel_id, thread_id);
alter table public.auto_reply_log enable row level security;
revoke all on public.auto_reply_log from anon, authenticated;
grant all on public.auto_reply_log to service_role;

create index if not exists inbox_items_waiting on public.inbox_items (channel_id, created_at) where status = 'open' and not mine;

-- The comments that wait for an automatic answer, each claimed by writing its log row. A comment qualifies when it's
-- open, newer than the switch and than a day, from someone who isn't one of the workspace's own accounts, and the
-- newest of theirs in its thread. A thread stops for a person once anything but "no rule matched" was decided there.
-- At most 200 answers (or AI looks) a channel and 5 a person in 24 hours.
create or replace function public.claim_auto_replies(p_networks text[], n int)
returns table (item_id uuid, workspace_id uuid, channel_id uuid)
language sql security definer set search_path = public as $$
  insert into public.auto_reply_log as l (item_id, workspace_id, channel_id, thread_id, author_key)
  select i.id, i.workspace_id, i.channel_id, i.thread_id, k.author
  from public.auto_replies a
  join public.channels c on c.id = a.channel_id and c.status = 'active' and c.network = any (p_networks)
  join public.inbox_items i on i.channel_id = a.channel_id
  cross join lateral (select coalesce(nullif(i.author_id, ''), lower(nullif(i.author_handle, ''))) as author) k
  where a.active
    and i.status = 'open' and not i.mine and not i.hidden
    and i.kind in ('comment', 'reply')
    and i.created_at > greatest(a.since, now() - interval '24 hours')
    and btrim(i.text) <> ''
    and k.author is not null
    and not exists (
      select 1 from public.channels own
      where own.workspace_id = i.workspace_id and own.network = c.network
        and (own.account_id = i.author_id or lower(own.username) = lower(i.author_handle)))
    and not exists (select 1 from public.auto_reply_log d where d.item_id = i.id)
    and not exists (
      select 1 from public.auto_reply_log d
      where d.channel_id = i.channel_id and d.thread_id = i.thread_id and d.author_key = k.author
        and (d.status <> 'left' or d.reason is distinct from 'no_match'))
    and not exists (
      select 1 from public.inbox_items newer
      where newer.channel_id = i.channel_id and newer.thread_id = i.thread_id and not newer.mine and newer.status = 'open'
        and coalesce(nullif(newer.author_id, ''), lower(nullif(newer.author_handle, ''))) = k.author
        and (newer.created_at, newer.id) > (i.created_at, i.id))
    and (select count(*) from public.auto_reply_log d
         where d.channel_id = i.channel_id and d.created_at > now() - interval '24 hours'
           and not (d.status = 'left' and coalesce(d.reason, '') in ('no_match', 'sensitive'))) < 200
    and (select count(*) from public.auto_reply_log d
         where d.channel_id = i.channel_id and d.author_key = k.author and d.status <> 'left'
           and d.created_at > now() - interval '24 hours') < 5
  order by i.created_at
  limit n
  on conflict do nothing
  returning l.item_id, l.workspace_id, l.channel_id
$$;
revoke all on function public.claim_auto_replies(text[], int) from public, anon, authenticated;
grant execute on function public.claim_auto_replies(text[], int) to service_role;

notify pgrst, 'reload schema';
