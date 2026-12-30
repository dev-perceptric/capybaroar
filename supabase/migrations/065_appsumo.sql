-- Run after 064. Lifetime plans bought on AppSumo (LIFETIME in src/lib/plans.ts, docs/appsumo.md). A license is one
-- purchase there. AppSumo tells us about each change (src/app/api/appsumo/webhook), and the buyer adds the license to a
-- workspace at /appsumo. The tier sits beside the Stripe plan, so neither one can overwrite the other. Running it again
-- changes nothing.
create table if not exists public.appsumo_licenses (
  license_key text primary key,
  -- Empty while a buyer got here before AppSumo's own message did.
  tier int check (tier between 1 and 4),
  plan_name text,
  status text not null default 'inactive' check (status in ('inactive', 'active', 'deactivated')),
  -- Kept after a refund and on a replaced license, so support can see where it was.
  workspace_id uuid references public.workspaces (id) on delete set null,
  linked_at timestamptz,
  -- The license that took this one's place, after an upgrade or a downgrade.
  replaced_by text,
  reason text,
  -- AppSumo's own checks. They never belong to a workspace.
  test boolean not null default false,
  -- The newest message counted: when AppSumo made it, and its rank when two share a millisecond.
  last_event text,
  last_event_at bigint not null default 0,
  last_event_rank int not null default -1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One lifetime plan for each workspace.
create unique index if not exists appsumo_one_live on public.appsumo_licenses (workspace_id) where status <> 'deactivated';
create index if not exists appsumo_workspace on public.appsumo_licenses (workspace_id);
alter table public.appsumo_licenses enable row level security;
revoke all on public.appsumo_licenses from anon, authenticated;
grant all on public.appsumo_licenses to service_role;

alter table public.workspaces add column if not exists appsumo_tier int check (appsumo_tier between 1 and 4);

-- Writes the tier a workspace's live license gives it, or nothing when it has none.
create or replace function public.appsumo_sync(ws uuid) returns void
language sql security definer set search_path = public as $$
  update public.workspaces w set appsumo_tier = l.tier
  from (select max(tier) as tier from public.appsumo_licenses where workspace_id = ws and status <> 'deactivated') l
  where w.id = ws and w.appsumo_tier is distinct from l.tier;
$$;

-- One message from AppSumo. Messages can come twice or out of order, so an older one than the last changes nothing. An
-- upgrade or a downgrade brings a new key, which takes the old one's workspace. The message that turns the old key off
-- comes after that and finds nothing left to do. Answers with the workspace, and its tier before and after.
create or replace function public.appsumo_event(p_key text, p_event text, p_at bigint, p_rank int, p_tier int, p_name text, p_reason text, p_prev text, p_test boolean)
returns table (applied boolean, workspace_id uuid, tier_before int, tier_after int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  l public.appsumo_licenses;
  ws uuid;
  was int;
begin
  -- One at a time: two messages can name the same pair of keys.
  perform pg_advisory_xact_lock(hashtextextended('appsumo', 0));
  insert into public.appsumo_licenses (license_key, test) values (p_key, p_test) on conflict do nothing;
  select * into l from public.appsumo_licenses where license_key = p_key;
  ws := l.workspace_id;
  -- A replaced license can only be turned off.
  if (p_at, p_rank) < (l.last_event_at, l.last_event_rank) or (l.replaced_by is not null and p_event <> 'deactivate') then
    return query select false, ws, w.appsumo_tier, w.appsumo_tier from (select 1) x left join public.workspaces w on w.id = ws;
    return;
  end if;
  if p_prev is not null and p_prev <> p_key then
    insert into public.appsumo_licenses (license_key, test) values (p_prev, p_test) on conflict do nothing;
    if ws is null then select o.workspace_id into ws from public.appsumo_licenses o where o.license_key = p_prev and o.status <> 'deactivated'; end if;
    update public.appsumo_licenses set status = 'deactivated', replaced_by = p_key, updated_at = now() where license_key = p_prev;
  end if;
  -- One that comes back after a refund doesn't push out the one bought since.
  if p_event <> 'deactivate' and exists (select 1 from public.appsumo_licenses o where o.workspace_id = ws and o.license_key <> p_key and o.status <> 'deactivated') then ws := null; end if;
  select w.appsumo_tier into was from public.workspaces w where w.id = ws;
  update public.appsumo_licenses set
    tier = coalesce(p_tier, tier),
    plan_name = coalesce(p_name, plan_name),
    status = case when p_event = 'deactivate' then 'deactivated' when p_event = 'activate' or ws is not null then 'active' else 'inactive' end,
    workspace_id = ws,
    linked_at = case when ws is null then null else coalesce(linked_at, now()) end,
    reason = p_reason, last_event = p_event, last_event_at = p_at, last_event_rank = p_rank, updated_at = now()
  where license_key = p_key;
  if ws is not null then perform public.appsumo_sync(ws); end if;
  return query select true, ws, was, w.appsumo_tier from (select 1) x left join public.workspaces w on w.id = ws;
end $$;

-- Adds a license to a workspace. The caller has checked with AppSumo that it's theirs. A license stays where it was
-- first added. Answers linked, taken (another workspace has it), full (this one has a lifetime plan) or ended.
create or replace function public.appsumo_link(p_key text, ws uuid) returns text
language plpgsql security definer set search_path = public as $$
declare
  k text := p_key;
  l public.appsumo_licenses;
begin
  perform pg_advisory_xact_lock(hashtextextended('appsumo', 0));
  insert into public.appsumo_licenses (license_key) values (k) on conflict do nothing;
  -- It may have been upgraded since they opened the page.
  loop
    select * into l from public.appsumo_licenses where license_key = k;
    exit when l.replaced_by is null;
    k := l.replaced_by;
  end loop;
  if l.status = 'deactivated' then return 'ended'; end if;
  if l.workspace_id = ws then return 'linked'; end if;
  if l.workspace_id is not null then return 'taken'; end if;
  if exists (select 1 from public.appsumo_licenses where workspace_id = ws and status <> 'deactivated') then return 'full'; end if;
  update public.appsumo_licenses set workspace_id = ws, status = 'active', linked_at = now(), updated_at = now() where license_key = k;
  perform public.appsumo_sync(ws);
  return 'linked';
end $$;

-- How much a workspace has in Media, for plans with a storage limit.
create or replace function public.media_bytes(ws uuid) returns bigint
language sql stable security definer set search_path = public as $$
  select coalesce(sum(size), 0)::bigint from public.media where workspace_id = ws;
$$;

-- As in 063, except that a brand's credit limit also counts on Tier 4, the lifetime plan that can set one.
create or replace function public.credit_take(
  ws uuid, p_key text, p_kind text, p_seq int, p_amount int, p_period text, p_partial boolean,
  p_brand uuid default null, p_user uuid default null, p_tool text default null, p_model text default null, p_post uuid default null, p_note text default null
) returns int
language plpgsql security definer set search_path = public as $$
declare
  prior bigint;
  lim int;
  used bigint;
  want int := p_amount;
  plan_left bigint;
  lots_left bigint := 0;
  got int := 0;
  part int;
  r record;
begin
  if p_kind not in ('hold', 'charge') then raise exception 'kind must be hold or charge'; end if;
  if p_amount is null or p_amount < 0 then raise exception 'amount must be 0 or more'; end if;
  perform public.credit_lock(ws);
  select -sum(amount) into prior from public.credit_entries where workspace_id = ws and key = p_key and kind = p_kind and seq = p_seq;
  if prior is not null then return prior; end if;
  if want = 0 then return 0; end if;

  if p_brand is not null then
    select b.credit_limit into lim from public.brands b join public.workspaces w on w.id = b.workspace_id
    where b.id = p_brand and b.workspace_id = ws and (w.plan = 'agency' or w.appsumo_tier = 4);
    if lim is not null then
      select coalesce(-sum(amount), 0) into used from public.credit_entries
      where workspace_id = ws and brand_id = p_brand and period = p_period and kind <> 'grant';
      if used + want > lim then
        if not p_partial then raise exception 'brand_limit' using detail = greatest(lim - used, 0)::text; end if;
        want := greatest(lim - used, 0)::int;
      end if;
    end if;
  end if;

  select coalesce(sum(amount), 0) into plan_left from public.credit_entries where workspace_id = ws and bucket = 'plan' and period = p_period;
  plan_left := greatest(plan_left, 0);
  select coalesce(sum(greatest(0, g.amount + coalesce((select sum(e.amount) from public.credit_entries e where e.lot = g.id), 0))), 0) into lots_left
  from public.credit_entries g
  where g.workspace_id = ws and g.bucket = 'bought' and g.kind = 'grant' and g.expires_at > now();
  if plan_left + lots_left < want then
    if not p_partial then raise exception 'out_of_credits' using detail = (plan_left + lots_left)::text; end if;
    want := (plan_left + lots_left)::int;
  end if;

  part := least(plan_left, want)::int;
  if part > 0 then
    insert into public.credit_entries (workspace_id, key, kind, seq, bucket, period, amount, brand_id, user_id, tool, model, post_id, note)
    values (ws, p_key, p_kind, p_seq, 'plan', p_period, -part, p_brand, p_user, p_tool, p_model, p_post, p_note);
    got := part;
  end if;
  for r in
    select g.id, g.amount + coalesce((select sum(e.amount) from public.credit_entries e where e.lot = g.id), 0) as left_now
    from public.credit_entries g
    where g.workspace_id = ws and g.bucket = 'bought' and g.kind = 'grant' and g.expires_at > now()
    order by g.expires_at, g.id
  loop
    exit when got >= want;
    if r.left_now > 0 then
      part := least(r.left_now, want - got)::int;
      insert into public.credit_entries (workspace_id, key, kind, seq, bucket, period, lot, amount, brand_id, user_id, tool, model, post_id, note)
      values (ws, p_key, p_kind, p_seq, 'bought', p_period, r.id, -part, p_brand, p_user, p_tool, p_model, p_post, p_note);
      got := got + part;
    end if;
  end loop;
  return got;
end $$;

do $$
declare f text;
begin
  foreach f in array array['appsumo_sync(uuid)', 'appsumo_event(text, text, bigint, int, int, text, text, text, boolean)', 'appsumo_link(text, uuid)', 'media_bytes(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- The app reads the tier with every plan, so a release waits until this file is in (ops/check-db.sh).
create or replace function public.schema_version() returns int language sql immutable as $$ select 65 $$;

notify pgrst, 'reload schema';
