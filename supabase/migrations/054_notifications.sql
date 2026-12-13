-- Notifications (GET /api/v1/notifications, list_notifications) are read from records that already exist: published
-- and failed channels of a post, posts waiting for approval, approval decisions and channels to reconnect. Two of
-- those had no time to sort by: when a channel's part of a post failed, and when a channel started needing a
-- reconnect. Triggers stamp both, so every path that changes a status (the publisher, the daily token check, a
-- partner, a reconnect) keeps them right without its own code.

alter table public.post_targets add column if not exists failed_at timestamptz;
alter table public.channels add column if not exists reconnect_at timestamptz;

-- What already failed or needs a reconnect gets the best time known: the post's last change, the last reconnect
-- email, or now.
update public.post_targets t set failed_at = p.updated_at
  from public.posts p
  where p.id = t.post_id and t.status = 'failed' and t.failed_at is null;
update public.channels c set reconnect_at = coalesce(
    (select max(a.sent_at) from public.alerts a where a.kind = 'reconnect' and a.workspace_id = c.workspace_id and a.ref like c.id::text || ':%'),
    now())
  where c.status = 'reconnect' and c.reconnect_at is null;

create or replace function public.stamp_target_failed() returns trigger language plpgsql as $$
begin
  if new.status <> 'failed' then new.failed_at := null;
  elsif tg_op = 'INSERT' then new.failed_at := coalesce(new.failed_at, now());
  elsif old.status is distinct from 'failed' then new.failed_at := now();
  else new.failed_at := coalesce(new.failed_at, old.failed_at, now());
  end if;
  return new;
end $$;
drop trigger if exists stamp_target_failed on public.post_targets;
create trigger stamp_target_failed before insert or update of status, failed_at on public.post_targets
  for each row execute function public.stamp_target_failed();

create or replace function public.stamp_channel_reconnect() returns trigger language plpgsql as $$
begin
  if new.status <> 'reconnect' then new.reconnect_at := null;
  elsif tg_op = 'INSERT' then new.reconnect_at := coalesce(new.reconnect_at, now());
  elsif old.status is distinct from 'reconnect' then new.reconnect_at := now();
  else new.reconnect_at := coalesce(new.reconnect_at, old.reconnect_at, now());
  end if;
  return new;
end $$;
drop trigger if exists stamp_channel_reconnect on public.channels;
create trigger stamp_channel_reconnect before insert or update of status, reconnect_at on public.channels
  for each row execute function public.stamp_channel_reconnect();

-- Newest first per workspace, for each kind of event (published targets already have post_targets_published).
create index if not exists post_targets_failed on public.post_targets (workspace_id, failed_at desc) where status = 'failed';
create index if not exists posts_in_review on public.posts (workspace_id, updated_at desc) where status = 'review';
create index if not exists post_comments_decisions on public.post_comments (workspace_id, created_at desc) where kind in ('approved', 'rejected');
