-- Automations: when something happens on a channel (a new comment, mention or message, or a post reaching a number of
-- engagements), do one thing (reply, hide, mark as done, or comment on the post). Rules in src/lib/automationRules.ts,
-- the engine in src/lib/automations.ts.
--
-- App only: not in the REST API or MCP. The app reads and writes with the service role (030_lockdown.sql). Safe to run twice.
create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  brand_id uuid not null references public.brands on delete cascade,
  trigger text not null check (trigger in ('comment', 'mention', 'message', 'engagement')),
  keywords text[] not null default '{}',
  threshold integer check (threshold is null or threshold between 1 and 1000000),
  channel_ids uuid[] not null default '{}',
  action text not null check (action in ('reply', 'hide', 'done', 'comment')),
  text text not null default '' check (char_length(text) <= 2000),
  active boolean not null default true,
  -- When it was last switched on: nothing from before this is acted on.
  enabled_at timestamptz not null default now(),
  runs integer not null default 0,
  last_run_at timestamptz,
  error text,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists automations_ws on public.automations (workspace_id, created_at);
create index if not exists automations_channels on public.automations using gin (channel_ids) where active;

-- One row each time an automation acts. `subject` is the inbox item or the post target. The unique indexes are what
-- stops a double: a rule acts once per subject, replies once per person on a post, and an item gets one automatic reply.
create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations on delete cascade,
  workspace_id uuid not null references public.workspaces on delete cascade,
  channel_id uuid not null references public.channels on delete cascade,
  action text not null,
  subject uuid not null,
  person text not null,
  status text not null default 'pending' check (status in ('pending', 'running', 'done', 'skipped', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create unique index if not exists automation_runs_subject on public.automation_runs (automation_id, subject);
create unique index if not exists automation_runs_person on public.automation_runs (automation_id, person);
create unique index if not exists automation_runs_one_reply on public.automation_runs (subject) where action = 'reply';
create index if not exists automation_runs_pending on public.automation_runs (created_at) where status = 'pending';
create index if not exists automation_runs_channel on public.automation_runs (channel_id, created_at);

alter table public.automations enable row level security;
alter table public.automation_runs enable row level security;
revoke all on public.automations, public.automation_runs from public, anon, authenticated;
grant all on public.automations, public.automation_runs to service_role;

-- Takes runs to act on. A run is taken once and never again, so a server that stops half way can't answer twice.
create or replace function public.claim_automation_runs(n int) returns setof public.automation_runs
language sql security definer set search_path = public as $$
  update public.automation_runs set status = 'running'
  where id in (select id from public.automation_runs where status = 'pending' order by created_at limit n for update skip locked)
  returning *
$$;

-- Ends a run, and keeps the count and the last error on its automation.
create or replace function public.finish_automation_run(run uuid, result text, why text) returns void
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  update public.automation_runs set status = result, error = left(why, 500), done_at = now() where id = run and status = 'running' returning automation_id into a;
  if a is null then return; end if;
  if result = 'done' then
    update public.automations set runs = runs + 1, last_run_at = now(), error = null where id = a;
  elsif result = 'failed' then
    update public.automations set error = left(why, 500) where id = a;
  end if;
end $$;
revoke all on function public.claim_automation_runs(int) from public, anon, authenticated;
revoke all on function public.finish_automation_run(uuid, text, text) from public, anon, authenticated;
grant execute on function public.claim_automation_runs(int) to service_role;
grant execute on function public.finish_automation_run(uuid, text, text) to service_role;

notify pgrst, 'reload schema';
