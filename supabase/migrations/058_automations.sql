-- Automations: a workflow on a canvas. A trigger (a new comment, mention or message, a published post, or a post
-- reaching a number of engagements), then steps, with branches. The draft saves as it's edited; what runs is the
-- published version. Rules in src/lib/automationRules.ts, the engine in src/lib/automations.ts.
--
-- App only: not in the REST API or MCP. The app reads and writes with the service role (030_lockdown.sql). Safe to run twice.
create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  brand_id uuid not null references public.brands on delete cascade,
  name text not null default 'Untitled automation' check (char_length(name) between 1 and 80),
  status text not null default 'draft' check (status in ('draft', 'live', 'paused')),
  draft jsonb not null default '{}',
  -- Goes up with each save, so two people editing at once don't overwrite each other.
  revision integer not null default 0,
  live jsonb,
  version integer not null default 0,
  -- From the published version, to find what listens on a channel.
  trigger text,
  channel_ids uuid[] not null default '{}',
  -- When it was last switched on: nothing from before this starts it.
  enabled_at timestamptz,
  runs integer not null default 0,
  last_run_at timestamptz,
  error text,
  created_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists automations_ws on public.automations (workspace_id, created_at);
create index if not exists automations_channels on public.automations using gin (channel_ids) where status = 'live';

-- Every published version: a run keeps to the one it started on.
create table if not exists public.automation_versions (
  automation_id uuid not null references public.automations on delete cascade,
  version integer not null,
  workspace_id uuid not null references public.workspaces on delete cascade,
  body jsonb not null,
  created_at timestamptz not null default now(),
  primary key (automation_id, version)
);

-- One comment, message or post going through an automation. `subject` is the inbox item or the post target, `log` how
-- each step went, `step_id` where it is. An automation runs once per subject, and once per person on a post.
create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations on delete cascade,
  version integer not null,
  workspace_id uuid not null references public.workspaces on delete cascade,
  channel_id uuid not null references public.channels on delete cascade,
  subject uuid not null,
  person text not null,
  label text not null default '',
  status text not null default 'pending' check (status in ('pending', 'running', 'waiting', 'done', 'failed', 'stopped')),
  step_id text,
  log jsonb not null default '[]',
  wake_at timestamptz not null default now(),
  locked_at timestamptz,
  tries integer not null default 0,
  reason text,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists automation_runs_subject on public.automation_runs (automation_id, subject);
create unique index if not exists automation_runs_person on public.automation_runs (automation_id, person);
create index if not exists automation_runs_due on public.automation_runs (wake_at) where status in ('pending', 'running', 'waiting');
create index if not exists automation_runs_recent on public.automation_runs (automation_id, created_at desc);

-- Written before anything leaves for a network, so a step never sends twice, even after a crash, and a comment gets one
-- automatic reply whichever automations it goes through. Also counts what a channel sent in the last hour.
create table if not exists public.automation_sends (
  run_id uuid not null references public.automation_runs on delete cascade,
  step_id text not null,
  workspace_id uuid not null references public.workspaces on delete cascade,
  channel_id uuid not null references public.channels on delete cascade,
  kind text not null,
  subject uuid not null,
  created_at timestamptz not null default now(),
  primary key (run_id, step_id)
);
create unique index if not exists automation_sends_one_reply on public.automation_sends (subject) where kind = 'reply';
create index if not exists automation_sends_channel on public.automation_sends (channel_id, created_at);

alter table public.automations enable row level security;
alter table public.automation_versions enable row level security;
alter table public.automation_runs enable row level security;
alter table public.automation_sends enable row level security;
revoke all on public.automations, public.automation_versions, public.automation_runs, public.automation_sends from public, anon, authenticated;
grant all on public.automations, public.automation_versions, public.automation_runs, public.automation_sends to service_role;

-- Takes runs that are due. One whose server stopped comes back after 10 minutes; `tries` tells the two apart.
create or replace function public.claim_automation_runs(n int) returns setof public.automation_runs
language sql security definer set search_path = public as $$
  update public.automation_runs r set status = 'running', locked_at = now(), tries = r.tries + 1
  where id in (
    select id from public.automation_runs
    where (status in ('pending', 'waiting') and wake_at <= now()) or (status = 'running' and locked_at < now() - interval '10 minutes')
    order by wake_at limit n for update skip locked
  )
  returning *
$$;

-- Saves where a run is. False when another server took it over, or a person stopped it. Counts it once when it ends.
create or replace function public.save_automation_run(run uuid, try int, to_status text, step text, entries jsonb, wake timestamptz, why text) returns boolean
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  update public.automation_runs set
    status = to_status, step_id = step, log = entries, wake_at = coalesce(wake, wake_at), reason = left(why, 500),
    locked_at = case when to_status = 'running' then now() end,
    ended_at = case when to_status in ('done', 'failed', 'stopped') then now() end
  where id = run and tries = try and status = 'running' returning automation_id into a;
  if a is null then return false; end if;
  if to_status = 'done' then
    update public.automations set runs = runs + 1, last_run_at = now(), error = null where id = a;
  elsif to_status = 'failed' then
    update public.automations set runs = runs + 1, last_run_at = now(), error = left(why, 500) where id = a;
  end if;
  return true;
end $$;
revoke all on function public.claim_automation_runs(int) from public, anon, authenticated;
revoke all on function public.save_automation_run(uuid, int, text, text, jsonb, timestamptz, text) from public, anon, authenticated;
grant execute on function public.claim_automation_runs(int) to service_role;
grant execute on function public.save_automation_run(uuid, int, text, text, jsonb, timestamptz, text) to service_role;

notify pgrst, 'reload schema';
