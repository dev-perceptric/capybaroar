// The times notifications sort by (054_notifications.sql) on a real Postgres. They prove: what already failed or needs
// a reconnect gets the best time known when the migration runs, a channel's part of a post is stamped when it fails
// and keeps that time while it stays failed, a channel is stamped when it starts needing a reconnect, both are cleared
// when the status moves on, and running the migration twice changes nothing.
//
// It starts its own Postgres from the binaries on this machine (initdb and pg_ctl, run as the postgres user when the
// tests run as root) and skips when there are none.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function findBin(name: string): string | null {
  const r = spawnSync("which", [name], { encoding: "utf8" });
  if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  const root = "/usr/lib/postgresql";
  if (!existsSync(root)) return null;
  for (const v of readdirSync(root).sort().reverse()) {
    const p = join(root, v, "bin", name);
    if (existsSync(p)) return p;
  }
  return null;
}

const initdb = findBin("initdb");
const pgCtl = findBin("pg_ctl");
const psqlBin = findBin("psql");
const root = process.getuid?.() === 0;
const asPg = root && spawnSync("id", ["postgres"]).status === 0 ? ["runuser", "-u", "postgres", "--"] : [];
const ready = !!(initdb && pgCtl && psqlBin) && (!root || asPg.length > 0);
const skip = ready ? false : "no Postgres binaries here";

let dir = "";
const port = 55000 + Math.floor(Math.random() * 900);

const run = (cmd: string, args: string[]) => {
  const [bin, ...rest] = [...asPg, cmd, ...args];
  return execFileSync(bin, rest, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
};
const conn = () => ["-h", dir, "-p", String(port), "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1"];

function sql(q: string): string[][] {
  const out = execFileSync(psqlBin!, [...conn(), "-tA", "-F", "\t", "-c", q], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return out
    .split("\n")
    .filter((l) => l.length)
    .map((l) => l.split("\t"));
}

// The columns 054 reads and writes, as the earlier migrations made them.
const STUB = `
create extension if not exists pgcrypto;
create table public.workspaces (id uuid primary key default gen_random_uuid());
create table public.channels (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces, name text not null default 'Page', network text not null default 'x', brand_id uuid, status text not null default 'active');
create table public.posts (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces, brand_id uuid, text text not null default '', status text not null default 'draft', updated_at timestamptz not null default now());
create table public.post_targets (id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts on delete cascade, workspace_id uuid not null, channel_id uuid not null references public.channels, status text not null default 'pending', error text, published_at timestamptz);
create table public.alerts (id bigserial primary key, workspace_id uuid not null, kind text not null, ref text not null, sent_at timestamptz not null default now());
create table public.post_comments (id bigserial primary key, post_id uuid not null references public.posts on delete cascade, workspace_id uuid not null, kind text not null default 'comment', created_at timestamptz not null default now());
`;

const load = (file: string) => execFileSync(psqlBin!, [...conn(), "-q"], { input: readFileSync(join(import.meta.dirname, "../supabase/migrations", file), "utf8"), encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });
const one = (q: string) => sql(q)[0]?.[0] ?? "";

let ws = "";
let oldFailed = "";
let oldReconnect = "";
let quietReconnect = "";

before(() => {
  if (!ready) return;
  dir = mkdtempSync(join(tmpdir(), "notices-pg-"));
  chmodSync(dir, 0o777);
  const data = join(dir, "data");
  run(initdb!, ["-D", data, "-U", "postgres", "--auth=trust", "-E", "UTF8"]);
  run(pgCtl!, ["-D", data, "-o", `-p ${port} -k ${dir} -c listen_addresses='' -c fsync=off`, "-w", "-l", join(dir, "log"), "start"]);
  sql(STUB);
  // What a workspace already has when the migration runs.
  ws = one("insert into public.workspaces default values returning id");
  const ch = one(`insert into public.channels (workspace_id, status) values ('${ws}', 'reconnect') returning id`);
  oldReconnect = ch;
  quietReconnect = one(`insert into public.channels (workspace_id, status) values ('${ws}', 'reconnect') returning id`);
  sql(`insert into public.alerts (workspace_id, kind, ref, sent_at) values ('${ws}', 'reconnect', '${ch}:2030-01-01', '2030-01-01T08:00:00Z'), ('${ws}', 'reconnect', '${ch}:2030-01-03', '2030-01-03T08:00:00Z')`);
  const post = one(`insert into public.posts (workspace_id, status, updated_at) values ('${ws}', 'failed', '2030-01-02T10:00:00Z') returning id`);
  oldFailed = one(`insert into public.post_targets (post_id, workspace_id, channel_id, status, error) values ('${post}', '${ws}', '${ch}', 'failed', 'Too long') returning id`);
  load("054_notifications.sql");
  // Running it twice changes nothing.
  load("054_notifications.sql");
});

after(() => {
  if (!ready || !dir) return;
  try {
    run(pgCtl!, ["-D", join(dir, "data"), "-m", "immediate", "stop"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const iso = (v: string) => new Date(v).toISOString();

test("what already failed or needs a reconnect gets the best time known", { skip }, () => {
  assert.equal(iso(one(`select failed_at from public.post_targets where id = '${oldFailed}'`)), "2030-01-02T10:00:00.000Z");
  assert.equal(iso(one(`select reconnect_at from public.channels where id = '${oldReconnect}'`)), "2030-01-03T08:00:00.000Z");
  assert.ok(one(`select reconnect_at from public.channels where id = '${quietReconnect}'`));
  assert.equal(one("select count(*) from public.channels where status = 'active' and reconnect_at is not null"), "0");
});

test("a channel's part of a post is stamped when it fails, kept while it stays failed, cleared when it goes again", { skip }, () => {
  const ch = one(`insert into public.channels (workspace_id) values ('${ws}') returning id`);
  const post = one(`insert into public.posts (workspace_id, status) values ('${ws}', 'scheduled') returning id`);
  const t = one(`insert into public.post_targets (post_id, workspace_id, channel_id) values ('${post}', '${ws}', '${ch}') returning id`);
  assert.equal(one(`select failed_at is null from public.post_targets where id = '${t}'`), "t");
  sql(`update public.post_targets set status = 'failed', error = 'Network said no' where id = '${t}'`);
  const first = one(`select failed_at from public.post_targets where id = '${t}'`);
  assert.ok(first);
  sql("select pg_sleep(0.02)");
  sql(`update public.post_targets set status = 'failed', error = 'Again' where id = '${t}'`);
  assert.equal(one(`select failed_at from public.post_targets where id = '${t}'`), first);
  sql(`update public.post_targets set status = 'pending', error = null where id = '${t}'`);
  assert.equal(one(`select failed_at is null from public.post_targets where id = '${t}'`), "t");
  sql(`update public.post_targets set status = 'failed' where id = '${t}'`);
  assert.ok(Date.parse(one(`select failed_at from public.post_targets where id = '${t}'`)) > Date.parse(first));
  const inserted = one(`insert into public.post_targets (post_id, workspace_id, channel_id, status) values ('${post}', '${ws}', '${oldReconnect}', 'failed') returning failed_at`);
  assert.ok(inserted);
  assert.equal(one(`insert into public.post_targets (post_id, workspace_id, channel_id, status, failed_at) values ('${post}', '${ws}', '${quietReconnect}', 'published', now()) returning failed_at is null`), "t");
});

test("a channel is stamped when it starts needing a reconnect and cleared once it's connected again", { skip }, () => {
  const ch = one(`insert into public.channels (workspace_id) values ('${ws}') returning id`);
  assert.equal(one(`select reconnect_at is null from public.channels where id = '${ch}'`), "t");
  sql(`update public.channels set status = 'reconnect' where id = '${ch}'`);
  const first = one(`select reconnect_at from public.channels where id = '${ch}'`);
  assert.ok(first);
  sql("select pg_sleep(0.02)");
  sql(`update public.channels set status = 'reconnect', name = 'Renamed' where id = '${ch}'`);
  assert.equal(one(`select reconnect_at from public.channels where id = '${ch}'`), first);
  sql(`update public.channels set status = 'active' where id = '${ch}'`);
  assert.equal(one(`select reconnect_at is null from public.channels where id = '${ch}'`), "t");
  assert.ok(one(`insert into public.channels (workspace_id, status) values ('${ws}', 'reconnect') returning reconnect_at`));
});
