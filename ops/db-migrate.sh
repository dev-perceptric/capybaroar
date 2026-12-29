#!/usr/bin/env bash
# Runs new files in supabase/migrations on the live database, by itself. On the server (149.56.19.140), cron starts it
# every minute: it pulls capybaroar-web:db, which CI publishes only after every test passed, and runs what hasn't run.
#
#   bash db-migrate.sh install   once: checks it can reach the database, runs what's new, adds the cron line
#   bash db-migrate.sh           run what's new now
#   bash db-migrate.sh undo      removes the cron line
#
# Each file runs once, in order, in one transaction with the note that it ran: it's all there or nothing is. One that
# fails stops the ones after it and is tried again the next minute; the log is db-migrate.log next to this script.
# Files up to the live schema_version() were run by hand before this existed, so the first run only notes them.
# A file can't have its own begin or commit (tests/migrations.test.ts).
set -euo pipefail
IMAGE=${IMAGE:-ghcr.io/dev-perceptric/capybaroar-web:db}
DB_CONTAINER=${DB_CONTAINER:-sb-capybaroar-db-1}
SELF=$(readlink -f "$0")
LOG=$(dirname "$SELF")/db-migrate.log
MARK="# capybaroar database changes"
say() { echo "$(date -u +%FT%TZ) database: $*"; }
die() { say "STOPPED: $*" >&2; exit 1; }

# As the cluster's superuser, whose password the container has. MIGRATE_PSQL is for tests/db/migrate.test.ts.
sql() {
  if [ -n "${MIGRATE_PSQL:-}" ]; then $MIGRATE_PSQL -X -qAt -v ON_ERROR_STOP=1 "$@"; return; fi
  docker exec -i "$DB_CONTAINER" sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" exec psql -h 127.0.0.1 -U supabase_admin -d postgres "$@"' sh -X -qAt -v ON_ERROR_STOP=1 "$@"
}

# The server's other cron lines stay as they are: read in full first, then written back with ours added or left out.
cron_line() {
  local others
  others=$({ crontab -l 2>/dev/null || true; } | { grep -vF "$MARK" || true; })
  printf '%s\n' "$others" ${1:+"$1"} | sed '/./,$!d' | crontab -
}

run() {
  local dir=$1 file name n at owner new=0
  at=$(sql -c "select public.schema_version()" </dev/null) || die "can't ask the database how new it is"
  [[ "$at" =~ ^[0-9]+$ ]] || die "schema_version() answered '$at'"
  # New tables and functions belong to whoever owns the ones there now, as when they were run in Studio.
  owner=$(sql -c "select quote_ident(pg_get_userbyid(proowner)) from pg_proc where oid = 'public.schema_version()'::regprocedure" </dev/null)
  if [ "$(sql -c "select to_regclass('deploys.migrations') is null" </dev/null)" = t ]; then
    {
      echo "create schema deploys; revoke all on schema deploys from public;"
      echo "create table deploys.migrations (file text primary key, ran_at timestamptz not null default now(), by_hand boolean not null default false);"
      for file in "$dir"/[0-9]*_*.sql; do
        name=$(basename "$file" .sql); n=$((10#${name%%_*}))
        [[ "$name" =~ ^[0-9]+_[a-z0-9_]+$ ]] || die "odd file name: $name"
        [ "$n" -gt "$at" ] || echo "insert into deploys.migrations (file, by_hand) values ('$name', true);"
      done
    } | sql --single-transaction || die "couldn't start the list of changes"
    say "the database is at $at. Files up to there were run by hand"
    new=1
  fi
  local done_; done_=$(sql -c "select file from deploys.migrations" </dev/null)
  for file in "$dir"/[0-9]*_*.sql; do
    name=$(basename "$file" .sql); n=$((10#${name%%_*}))
    [[ "$name" =~ ^[0-9]+_[a-z0-9_]+$ ]] || die "odd file name: $name"
    grep -qxF "$name" <<< "$done_" && continue
    say "running $name"
    # The note comes first: if another run got there before this one, the file isn't run again.
    { echo "set local lock_timeout = '10s'; insert into deploys.migrations (file) values ('$name'); set local role $owner;"; cat "$file"; printf '\n;reset role;\n'; } |
      sql --single-transaction >/dev/null || die "$name failed, and nothing of it was kept"
    say "$name is in"
    new=1
  done
  if [ "$new" = 1 ]; then
    # What ops/check-db.sh asks, to know a change arrived. Holds only a number.
    sql --single-transaction >/dev/null <<'Q' || die "couldn't note the newest change"
select format('create or replace function public.newest_migration() returns int language sql immutable as $f$ select %s $f$', max(split_part(file, '_', 1)::int)) from deploys.migrations \gexec
revoke all on function public.newest_migration() from public;
grant execute on function public.newest_migration() to anon, authenticated, service_role;
notify pgrst, 'reload schema';
Q
  fi
}

if [ "${1:-}" = undo ]; then
  cron_line ""
  say "off. New database changes have to be run by hand again"
  exit
fi
if [ -n "${MIGRATE_DIR:-}" ]; then run "$MIGRATE_DIR"; exit; fi

exec 9>"${TMPDIR:-/tmp}/capybaroar-db-migrate.$(id -u).lock"
if [ "${1:-}" = install ]; then flock -w 120 9; else flock -n 9 || exit 0; fi
docker pull -q "$IMAGE" >/dev/null || die "couldn't pull $IMAGE"
tmp=$(mktemp -d); box=""
trap 'rm -rf "$tmp"; [ -z "$box" ] || docker rm "$box" >/dev/null' EXIT
box=$(docker create "$IMAGE")
docker cp "$box:/db/." "$tmp" >/dev/null 2>&1
run "$tmp/migrations"
if [ "${1:-}" = install ]; then
  command -v crontab >/dev/null || die "there's no cron on this server"
  cron_line "* * * * * PATH=/usr/local/bin:/usr/bin:/bin bash $SELF >> $LOG 2>&1 $MARK"
  say "on. New database changes run by themselves within a minute of a deploy"
fi
# The newest copy of this script, for the next run. Moved into place, so a run never reads half of one.
if bash -n "$tmp/db-migrate.sh" && ! cmp -s "$tmp/db-migrate.sh" "$SELF"; then cp "$tmp/db-migrate.sh" "$SELF.new" && mv "$SELF.new" "$SELF"; fi
