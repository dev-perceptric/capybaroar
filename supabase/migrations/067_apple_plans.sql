-- Run after 066. Plans bought in the iPhone app, through Apple. Only the server reads and writes this table.
-- Running it again changes nothing.

-- One row for each Apple subscription, as Apple last signed it. The workspace comes from Apple's signed purchase.
create table if not exists public.apple_subscriptions (
  id text primary key check (char_length(id) between 1 and 64),
  workspace_id uuid not null references public.workspaces on delete cascade,
  product_id text not null,
  transaction_id text not null,
  environment text not null check (environment in ('Production', 'Sandbox')),
  started_at timestamptz not null,
  purchased_at timestamptz not null,
  expires_at timestamptz not null,
  -- Apple keeps the plan on while it tries the card again.
  grace_until timestamptz,
  -- Paid back, or taken back.
  revoked_at timestamptz,
  -- Apple said it's over.
  ended_at timestamptz,
  renews boolean not null default true,
  signed_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index if not exists apple_subscriptions_workspace on public.apple_subscriptions (workspace_id);

alter table public.apple_subscriptions enable row level security;
revoke all on public.apple_subscriptions from anon, authenticated;
grant all on public.apple_subscriptions to service_role;

-- The Apple subscription a workspace's plan comes from, or null when it comes from Stripe or nowhere. workspaces can
-- belong to another role than our newest files, so ops/db-migrate.sh's own role adds this, and the rest goes on as before.
reset role;
alter table public.workspaces add column if not exists apple_subscription_id text;
do $$ begin
  execute format('set local role %I', (select pg_get_userbyid(proowner) from pg_proc where oid = 'public.schema_version()'::regprocedure));
end $$;

-- Saves what Apple signed, unless something newer is here: the later purchase wins, and for one purchase the later
-- signature. Null for p_renews keeps what we knew. Returns the workspace the subscription was on before, if any.
create or replace function public.save_apple_subscription(
  p_id text, p_workspace uuid, p_product text, p_transaction text, p_environment text, p_started timestamptz,
  p_purchased timestamptz, p_expires timestamptz, p_grace timestamptz, p_revoked timestamptz, p_ended timestamptz,
  p_renews boolean, p_signed timestamptz
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  old public.apple_subscriptions;
begin
  perform pg_advisory_xact_lock(hashtextextended('apple:' || p_id, 0));
  select * into old from public.apple_subscriptions where id = p_id;
  if old.id is null then
    insert into public.apple_subscriptions (id, workspace_id, product_id, transaction_id, environment, started_at, purchased_at, expires_at, grace_until, revoked_at, ended_at, renews, signed_at)
    values (p_id, p_workspace, p_product, p_transaction, p_environment, p_started, p_purchased, p_expires, p_grace, p_revoked, p_ended, coalesce(p_renews, true), p_signed);
    return null;
  end if;
  if (p_purchased, p_signed) < (old.purchased_at, old.signed_at) then
    return old.workspace_id;
  end if;
  update public.apple_subscriptions set
    workspace_id = p_workspace, product_id = p_product, transaction_id = p_transaction, environment = p_environment,
    started_at = p_started, purchased_at = p_purchased, expires_at = p_expires, revoked_at = p_revoked,
    -- The same purchase again, without word on its renewal, keeps what Apple told us about it.
    grace_until = case when p_renews is null and p_transaction = old.transaction_id then old.grace_until else p_grace end,
    ended_at = case when p_renews is null and p_transaction = old.transaction_id then old.ended_at else p_ended end,
    renews = coalesce(p_renews, case when p_transaction = old.transaction_id then old.renews else true end),
    signed_at = p_signed, updated_at = now()
  where id = p_id;
  return old.workspace_id;
end $$;
revoke all on function public.save_apple_subscription(text, uuid, text, text, text, timestamptz, timestamptz, timestamptz, timestamptz, timestamptz, timestamptz, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.save_apple_subscription(text, uuid, text, text, text, timestamptz, timestamptz, timestamptz, timestamptz, timestamptz, timestamptz, boolean, timestamptz) to service_role;

create or replace function public.schema_version() returns int language sql immutable as $$ select 67 $$;

notify pgrst, 'reload schema';
