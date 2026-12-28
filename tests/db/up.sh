#!/usr/bin/env bash
# A real Postgres with every file in supabase/migrations, and PostgREST in front of it, for tests/db (npm run test:db).
# Needs PostgreSQL 16's programs. PostgREST is downloaded once, checked against its hash. Everything lives in $DIR and
# is gone after "down".
#   tests/db/up.sh up      start (from nothing, every time)
#   tests/db/up.sh down    stop and remove
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
DIR=${TEST_DB_DIR:-/tmp/capybaroar-test-db}
BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
PG=${TEST_PG_PORT:-55997}
REST=${TEST_REST_PORT:-3998}
SECRET=test-only-secret-test-only-secret-32
VERSION=v12.2.3
SHA=9f71269e61ac3a940281e93ff415760f5957e430e475ba4c3889f3ede7d5527c
# Postgres won't run as root.
as() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
q() { as psql -h "$DIR" -p "$PG" -U postgres -d postgres -v ON_ERROR_STOP=1 -qAt "$@"; }
down() {
  [ -f "$DIR/rest.pid" ] && kill "$(cat "$DIR/rest.pid")" 2>/dev/null || true
  [ -f "$DIR/d/postmaster.pid" ] && as "$BIN/pg_ctl" -D "$DIR/d" -m immediate stop >/dev/null || true
  rm -rf "$DIR/d" "$DIR/rest.pid"
}
if [ "${1:-up}" = down ]; then down; exit; fi
down
mkdir -p "$DIR"
[ "$(id -u)" = 0 ] && chown postgres "$DIR"
chmod 755 "$DIR"
if [ ! -x "$DIR/postgrest" ]; then
  curl -fsSL -o "$DIR/postgrest.tar.xz" "https://github.com/PostgREST/postgrest/releases/download/$VERSION/postgrest-$VERSION-linux-static-x64.tar.xz"
  echo "$SHA  $DIR/postgrest.tar.xz" | sha256sum -c - >/dev/null
  tar -xJf "$DIR/postgrest.tar.xz" -C "$DIR"
  rm "$DIR/postgrest.tar.xz"
fi
as "$BIN/initdb" -U postgres -D "$DIR/d" >/dev/null
as "$BIN/pg_ctl" -w -D "$DIR/d" -o "-p $PG -k $DIR -c listen_addresses=127.0.0.1" -l "$DIR/pg.log" start >/dev/null
# What Supabase brings itself and the migrations build on.
q < "$ROOT/tests/db/supabase.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do q < "$f" >/dev/null 2>"$DIR/err" || { echo "Failed: $f"; cat "$DIR/err"; exit 1; }; done
# The newest one again: running a file twice by mistake must be harmless.
q < "$f" >/dev/null 2>"$DIR/err" || { echo "Can't run twice: $f"; cat "$DIR/err"; exit 1; }
cat > "$DIR/rest.conf" <<C
db-uri = "postgres://authenticator:x@127.0.0.1:$PG/postgres"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "$SECRET"
server-port = $REST
db-max-rows = 1000
C
(setsid "$DIR/postgrest" "$DIR/rest.conf" >"$DIR/rest.log" 2>&1 & echo $! >"$DIR/rest.pid")
for _ in $(seq 50); do curl -fs -o /dev/null "http://127.0.0.1:$REST/" && exit 0; sleep 0.2; done
echo "PostgREST didn't start"; cat "$DIR/rest.log"; exit 1
