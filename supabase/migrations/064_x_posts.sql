-- Run after 063. X bills us for every post, so each plan has a number of X posts a month (xPosts in src/lib/plans.ts).
-- One row for each post, or part of a thread, sent to X. It has no link to post_targets on purpose: deleting a post
-- doesn't give its place back, because X was already paid. Running it again changes nothing.
create table if not exists public.x_posts (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  target_id uuid not null,
  part int not null default 0,
  -- The first day of the calendar month (UTC) it counts in.
  month date not null,
  created_at timestamptz not null default now(),
  primary key (target_id, part)
);
create index if not exists x_posts_month on public.x_posts (workspace_id, month);
alter table public.x_posts enable row level security;
revoke all on public.x_posts from anon, authenticated;
grant all on public.x_posts to service_role;

-- Takes a place in this month for one post about to be sent. False when the month is full. One at a time for each
-- workspace, so posts going out together can't pass the limit. A retry of the same post keeps the place it has.
create or replace function public.x_take(ws uuid, tid uuid, p_part int, p_max int) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  m date := date_trunc('month', now() at time zone 'utc')::date;
begin
  perform pg_advisory_xact_lock(hashtextextended('x_posts:' || ws::text, 0));
  if exists (select 1 from public.x_posts where target_id = tid and part = p_part) then return true; end if;
  if (select count(*) from public.x_posts where workspace_id = ws and month = m) >= p_max then return false; end if;
  insert into public.x_posts (workspace_id, target_id, part, month) values (ws, tid, p_part, m);
  return true;
end $$;
revoke all on function public.x_take(uuid, uuid, int, int) from public, anon, authenticated;
grant execute on function public.x_take(uuid, uuid, int, int) to service_role;

-- The app can't send to X without this file, so a release waits until it's in (ops/check-db.sh).
create or replace function public.schema_version() returns int language sql immutable as $$ select 64 $$;

notify pgrst, 'reload schema';
