-- The notification bell needs two things the feed (054_notifications.sql) can't give: how far each person has read, and
-- what happened to a channel once it was fixed. A reconnect event vanished the moment the channel went back to active,
-- so channel_lost keeps one row per disconnect (open until the channel is fixed), and notification_seen keeps one
-- "read up to" time per person per workspace. A trigger writes channel_lost, so every path that changes a channel's
-- status (the daily token check, a partner, a reconnect) keeps it right without its own code.

create table if not exists public.notification_seen (
  user_id uuid not null references auth.users on delete cascade,
  workspace_id uuid not null references public.workspaces on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (user_id, workspace_id)
);

alter table public.notification_seen enable row level security;
drop policy if exists own_seen_read on public.notification_seen;
create policy own_seen_read on public.notification_seen for select to authenticated
  using (user_id = auth.uid() and public.is_member(workspace_id));
drop policy if exists own_seen_insert on public.notification_seen;
create policy own_seen_insert on public.notification_seen for insert to authenticated
  with check (user_id = auth.uid() and public.is_member(workspace_id));
drop policy if exists own_seen_update on public.notification_seen;
create policy own_seen_update on public.notification_seen for update to authenticated
  using (user_id = auth.uid() and public.is_member(workspace_id))
  with check (user_id = auth.uid() and public.is_member(workspace_id));
revoke all on public.notification_seen from anon, authenticated;
grant select, insert, update on public.notification_seen to authenticated;
grant all on public.notification_seen to service_role;

-- The seen time only moves forward, so a late or out-of-order request never makes read events unread again.
create or replace function public.mark_notifications_seen(p_user uuid, p_workspace uuid, p_at timestamptz) returns void
language sql security definer set search_path = public as $$
  insert into public.notification_seen (user_id, workspace_id, seen_at) values (p_user, p_workspace, p_at)
  on conflict (user_id, workspace_id) do update set seen_at = greatest(public.notification_seen.seen_at, excluded.seen_at)
$$;
revoke all on function public.mark_notifications_seen(uuid, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.mark_notifications_seen(uuid, uuid, timestamptz) to service_role;

-- One row per disconnect. resolved_at stays empty while the channel still needs a reconnect.
create table if not exists public.channel_lost (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces on delete cascade,
  channel_id uuid not null references public.channels on delete cascade,
  brand_id uuid,
  lost_at timestamptz not null,
  resolved_at timestamptz
);
create index if not exists channel_lost_recent on public.channel_lost (workspace_id, lost_at desc);
-- A channel has at most one open loss.
create unique index if not exists channel_lost_open on public.channel_lost (channel_id) where resolved_at is null;

alter table public.channel_lost enable row level security;
drop policy if exists read_channel_lost on public.channel_lost;
create policy read_channel_lost on public.channel_lost for select to authenticated using (public.is_member(workspace_id));
revoke all on public.channel_lost from anon, authenticated;
grant select on public.channel_lost to authenticated;
grant all on public.channel_lost to service_role;

-- After the BEFORE trigger of 054 has stamped reconnect_at: a channel that starts in or changes into reconnect opens a loss at that time, a change
-- out of it closes the open one.
create or replace function public.channel_lost_track() returns trigger language plpgsql as $$
begin
  if new.status = 'reconnect' and (tg_op = 'INSERT' or old.status is distinct from 'reconnect') then
    insert into public.channel_lost (workspace_id, channel_id, brand_id, lost_at)
      values (new.workspace_id, new.id, new.brand_id, coalesce(new.reconnect_at, now()))
      on conflict (channel_id) where resolved_at is null do nothing;
  elsif tg_op = 'UPDATE' and old.status = 'reconnect' and new.status <> 'reconnect' then
    update public.channel_lost set resolved_at = now() where channel_id = new.id and resolved_at is null;
  end if;
  return new;
end $$;
drop trigger if exists channel_lost_track on public.channels;
create trigger channel_lost_track after insert or update of status on public.channels
  for each row execute function public.channel_lost_track();

-- Channels already waiting for a reconnect get an open loss from the time 054 stamped.
insert into public.channel_lost (workspace_id, channel_id, brand_id, lost_at)
  select c.workspace_id, c.id, c.brand_id, coalesce(c.reconnect_at, now()) from public.channels c where c.status = 'reconnect'
  on conflict (channel_id) where resolved_at is null do nothing;

notify pgrst, 'reload schema';
