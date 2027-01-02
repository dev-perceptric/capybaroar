-- Run after 067. Our own workspace posts to X with no monthly number and no credits for links: X bills us for those
-- posts directly (src/lib/xLimits.ts). Off for everyone else. Only the server can change it: signed-in people can read
-- their workspace and never write to it (001_init.sql), and nothing in the app sets it.
-- The app works without this column. Running it again changes nothing.

-- workspaces can belong to another role than our newest files, so ops/db-migrate.sh's own role does this (as in 067).
reset role;
alter table public.workspaces add column if not exists x_unmetered boolean not null default false;
-- Ours is the workspace with our own X account in it.
update public.workspaces set x_unmetered = true
where not x_unmetered and id in (select workspace_id from public.channels where network = 'x' and lower(username) = 'theperceptric');
do $$ begin
  execute format('set local role %I', (select pg_get_userbyid(proowner) from pg_proc where oid = 'public.schema_version()'::regprocedure));
end $$;

notify pgrst, 'reload schema';
