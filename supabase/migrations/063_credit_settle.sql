-- Run after 062. Two rules of the credit ledger (025_credits.sql). The app works with or without this file; until it
-- runs, the old rules hold. Running it again changes nothing.
-- - An action is paid from the period its credits were held in. It used to be paid from the period it ended in, so one
--   that ran over a refill, or past the end of a trial, took credits from the new month or from the ones people bought.
-- - A brand's credit limit counts only on Agency, the plan that can set one (brandLimits in src/lib/plans.ts, held to
--   this by tests/plans.test.ts). After a move to another plan it stayed on, and nobody could change it any more.
--   The number is kept, so it's back when they are.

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
    where b.id = p_brand and b.workspace_id = ws and w.plan = 'agency';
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

-- As in 025, except where the charge comes from. An agent message can hold in more than one period (it ran over a
-- refill): each period pays up to what was held in it, and the last one pays the rest.
create or replace function public.credit_settle(ws uuid, p_key text, p_amount int, p_period text, p_post uuid default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  prior bigint;
  h record;
  p record;
  due int := coalesce(p_amount, 0);
  got int := 0;
begin
  perform public.credit_lock(ws);
  select -sum(amount) into prior from public.credit_entries where workspace_id = ws and key = p_key and kind = 'charge';
  if prior is not null then return prior; end if;
  select * into h from public.credit_entries where workspace_id = ws and key = p_key and kind = 'hold' order by id limit 1;
  if not found then return 0; end if;
  perform public.credit_release(ws, p_key);
  if due <= 0 then return 0; end if;
  for p in
    select coalesce(period, p_period) as period, (-sum(amount))::int as held, (row_number() over (order by min(id)) - 1)::int as n, count(*) over () as periods
    from public.credit_entries where workspace_id = ws and key = p_key and kind = 'hold'
    group by coalesce(period, p_period) order by min(id)
  loop
    exit when got >= due;
    got := got + public.credit_take(ws, p_key, 'charge', p.n, case when p.n = p.periods - 1 then due - got else least(p.held, due - got) end, p.period, true, h.brand_id, h.user_id, h.tool, h.model, coalesce(p_post, h.post_id), h.note);
  end loop;
  return got;
end $$;

notify pgrst, 'reload schema';
