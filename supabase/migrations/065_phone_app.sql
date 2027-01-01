-- Run after 064. The iPhone app: its sign-in, the phones that get alerts, and the alerts waiting to go out.
-- Only the server reads these tables. Running it again changes nothing.

-- Our own app, so it's here instead of registering itself. The id and address are in src/lib/oauth/rules.ts.
insert into public.oauth_clients (id, name, redirect_uris)
values ('cbc_capybaroar_iphone', 'Capybaroar for iPhone', array['https://app.capybaroar.com/app/signed-in'])
on conflict (id) do update set name = excluded.name, redirect_uris = excluded.redirect_uris;

-- As in 032, but the iPhone app stays even while nobody is signed in to it.
create or replace function public.prune_limits() returns void
language sql security definer set search_path = public as $$
  delete from public.rate_counts where window_start < now() - interval '2 days';
  delete from public.oauth_clients c
  where c.created_at < now() - interval '7 days'
    and c.id <> 'cbc_capybaroar_iphone'
    and not exists (select 1 from public.oauth_grants g where g.client_id = c.id)
    and not exists (select 1 from public.oauth_codes k where k.client_id = c.id and k.expires_at > now());
  delete from public.oauth_codes where expires_at < now() - interval '1 day';
$$;
revoke all on function public.prune_limits() from public, anon, authenticated;
grant execute on function public.prune_limits() to service_role;

-- A phone signed in to a workspace. It belongs to its sign-in (oauth_grants), so signing out stops its alerts.
-- events: the alerts this phone wants.
create table if not exists public.push_devices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  grant_id uuid not null references public.oauth_grants on delete cascade,
  token text not null check (char_length(token) between 10 and 200),
  events text[] not null,
  seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (workspace_id, token)
);
create index if not exists push_devices_grant on public.push_devices (grant_id);

-- Alerts waiting to go out. One open row for each key, so a burst of the same thing becomes one alert.
create table if not exists public.push_alerts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  key text not null,
  type text not null,
  data jsonb not null default '{}',
  run_after timestamptz not null default now(),
  attempts int not null default 0,
  claimed_at timestamptz,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists push_alerts_open on public.push_alerts (workspace_id, key) where claimed_at is null and done_at is null;
create index if not exists push_alerts_due on public.push_alerts (run_after) where done_at is null;
create index if not exists push_alerts_done on public.push_alerts (workspace_id, key, done_at) where done_at is not null;

alter table public.push_devices enable row level security;
alter table public.push_alerts enable row level security;
revoke all on public.push_devices, public.push_alerts from anon, authenticated;
grant all on public.push_devices, public.push_alerts to service_role;

-- Takes alerts to send. One that was taken 2 minutes ago and isn't done failed, so it's taken again, 5 times at most.
create or replace function public.claim_push_alerts(n int) returns setof public.push_alerts
language sql security definer set search_path = public as $$
  update public.push_alerts set claimed_at = now(), attempts = attempts + 1
  where id in (
    select id from public.push_alerts
    where done_at is null and run_after <= now() and attempts < 5
      and (claimed_at is null or claimed_at < now() - interval '2 minutes')
    order by run_after limit n for update skip locked
  )
  returning *;
$$;
revoke all on function public.claim_push_alerts(int) from public, anon, authenticated;
grant execute on function public.claim_push_alerts(int) to service_role;

create or replace function public.schema_version() returns int language sql immutable as $$ select 65 $$;

notify pgrst, 'reload schema';
