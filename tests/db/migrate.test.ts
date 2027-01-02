// ops/db-migrate.sh on a real Postgres (up.sh): what a server that turns it on goes through.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const PORT = process.env.TEST_PG_PORT ?? "55997";
const psql = (db: string) => `psql -h 127.0.0.1 -p ${PORT} -U postgres -d ${db}`;
const DB = `migrate_${process.pid}`;
const STUDIO = `studio_${process.pid}`;
let dir = "";
const q = (sql: string, db = DB) => {
  const r = spawnSync("psql", [...psql(db).split(" ").slice(1), "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-c", sql], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim();
};
const run = () => {
  const r = spawnSync("bash", [join(root, "ops/db-migrate.sh")], { encoding: "utf8", env: { ...process.env, MIGRATE_DIR: dir, MIGRATE_PSQL: psql(DB) } });
  return { code: r.status, out: r.stdout + r.stderr };
};

before(() => {
  dir = mkdtempSync(join(tmpdir(), "migrations-"));
  cpSync(join(root, "supabase/migrations"), dir, { recursive: true });
  // The test database in a copy of its own, set back to 62, where the live one was when this was turned on.
  q(`create database ${DB}`, "postgres");
  const copy = spawnSync("bash", ["-c", `set -o pipefail; pg_dump -h 127.0.0.1 -p ${PORT} -U postgres -s postgres | ${psql(DB)} -X -q`], { encoding: "utf8" });
  assert.equal(copy.status, 0, copy.stderr);
  q("drop function public.credit_settle(uuid, text, int, text, uuid)");
  q("drop function public.x_take(uuid, uuid, int, int); drop table public.x_posts");
  q("drop function public.claim_push_alerts(int); drop table public.push_alerts, public.push_devices");
  q("drop table public.apple_subscriptions; drop function public.save_apple_subscription; alter table public.workspaces drop column apple_subscription_id, drop column x_unmetered");
  // Two teams with X accounts: ours and someone else's.
  q("with w as (insert into public.workspaces (name) values ('ours'), ('theirs') returning id, name) insert into public.channels (workspace_id, network, account_id, name, username) select id, 'x', name, name, case name when 'ours' then 'ThePerceptric' else 'someone' end from w");
  q("create or replace function public.schema_version() returns int language sql immutable as 'select 62'");
  // As on the live server: what Studio made belongs to a role that isn't a superuser, and older things, like
  // prune_limits(), to another one. A new file can't replace those.
  q(`create role ${STUDIO} bypassrls; grant usage, create on schema public to ${STUDIO}; grant usage on schema auth to ${STUDIO}; grant all on all tables in schema public to ${STUDIO}; grant references on auth.users to ${STUDIO}; grant anon, authenticated, service_role to ${STUDIO}`);
  q(`do $d$ declare f regprocedure; begin for f in select oid from pg_proc where pronamespace = 'public'::regnamespace and proname <> 'prune_limits' and prokind = 'f' loop execute format('alter function %s owner to ${STUDIO}', f); end loop; end $d$`);
});
after(() => {
  q(`drop database if exists ${DB} with (force)`, "postgres");
  q(`drop role if exists ${STUDIO}`, "postgres");
  rmSync(dir, { recursive: true, force: true });
});

test("the first run notes what was run by hand and runs only what's newer", () => {
  const r = run();
  assert.equal(r.code, 0, r.out);
  assert.equal(q("select string_agg(file, ',' order by file) from deploys.migrations where not by_hand and file < '065'"), "063_credit_settle,064_x_posts");
  assert.equal(q("select count(*) from pg_proc where proname = 'credit_settle'"), "1");
  assert.ok(Number(q("select public.newest_migration()")) >= 64);
  assert.ok(Number(q("select public.schema_version()")) >= 64);
  assert.equal(q("select to_regclass('public.x_posts') is not null and has_function_privilege('service_role', 'public.x_take(uuid, uuid, int, int)', 'execute') and not has_function_privilege('anon', 'public.x_take(uuid, uuid, int, int)', 'execute')"), "t");
  // workspaces belongs to another role here, and 067 still adds its column.
  assert.equal(q("select count(*) from information_schema.columns where table_name = 'workspaces' and column_name = 'apple_subscription_id'"), "1");
  assert.equal(q("select tableowner from pg_tables where tablename = 'apple_subscriptions'"), STUDIO);
  // 068: no X limits for our own workspace, and only that one.
  assert.equal(q("select string_agg(name, ',') from public.workspaces where x_unmetered"), "ours");
  assert.equal(q("select has_function_privilege('anon', 'public.newest_migration()', 'execute') and not has_schema_privilege('anon', 'deploys', 'usage')"), "t");
});

test("nothing new does nothing", () => assert.deepEqual(run(), { code: 0, out: "" }));

test("a file that fails leaves nothing, holds up the next, and runs once it's fixed", () => {
  writeFileSync(join(dir, "901_a.sql"), "create table public.a_new (id int);\nselect nope();");
  writeFileSync(join(dir, "902_b.sql"), "create table public.b_new (id int) -- no semicolon");
  const r = run();
  assert.equal(r.code, 1);
  assert.match(r.out, /901_a failed/);
  assert.equal(q("select to_regclass('public.a_new') is null and to_regclass('public.b_new') is null"), "t");
  assert.equal(q("select count(*) from deploys.migrations where file > '9'"), "0");
  writeFileSync(join(dir, "901_a.sql"), "create table public.a_new (id int);");
  assert.equal(run().code, 0);
  assert.equal(q("select public.newest_migration()"), "902");
  assert.equal(q("select tableowner from pg_tables where tablename = 'b_new'"), q("select pg_get_userbyid(proowner) from pg_proc where proname = 'schema_version'"));
});
