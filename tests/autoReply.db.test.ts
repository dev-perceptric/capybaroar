// claim_auto_replies (060_auto_replies.sql) on a real Postgres: servers claiming at once never share a comment, and
// only comments that may be answered are handed out. Starts its own Postgres; skips when there are no binaries.
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function findBin(name: string): string | null {
  const r = spawnSync("which", [name], { encoding: "utf8" });
  if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  const root = "/usr/lib/postgresql";
  if (!existsSync(root)) return null;
  for (const v of readdirSync(root).sort().reverse()) if (existsSync(join(root, v, "bin", name))) return join(root, v, "bin", name);
  return null;
}
const [initdb, pgCtl, psqlBin] = ["initdb", "pg_ctl", "psql"].map(findBin);
const root = process.getuid?.() === 0;
const asPg = root && spawnSync("id", ["postgres"]).status === 0 ? ["runuser", "-u", "postgres", "--"] : [];
const ready = !!(initdb && pgCtl && psqlBin) && (!root || asPg.length > 0);
const skip = ready ? false : "no Postgres binaries here";

let dir = "";
const port = 56000 + Math.floor(Math.random() * 900);
const run = (cmd: string, args: string[]) => {
  const [bin, ...rest] = [...asPg, cmd, ...args];
  return execFileSync(bin, rest, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
};
const conn = () => ["-h", dir, "-p", String(port), "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1"];
const sql = (q: string) => execFileSync(psqlBin!, [...conn(), "-qtA", "-c", q], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).split("\n").filter(Boolean);
const sqlAsync = (q: string) =>
  new Promise<string[]>((resolve, reject) => {
    const p = spawn(psqlBin!, [...conn(), "-qtA", "-c", q]);
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => (code === 0 ? resolve(out.split("\n").filter(Boolean)) : reject(new Error(out))));
  });

const STUB = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
create table public.workspaces (id uuid primary key default gen_random_uuid());
create table public.channels (id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces on delete cascade, brand_id uuid, network text not null, account_id text not null, name text not null default '', username text, status text not null default 'active');
create table public.post_targets (id uuid primary key default gen_random_uuid());
create table public.jobs (id bigint primary key, kind text, payload jsonb, run_after timestamptz, attempts int, max_attempts int, locked_at timestamptz, locked_by text, done_at timestamptz);
create function public.is_member(ws uuid) returns boolean language sql as $$ select true $$;
create function public.sees_brand(ws uuid, b uuid) returns boolean language sql as $$ select b::text = current_setting('test.brand', true) $$;
grant select on public.channels to authenticated;
`;
const load = (file: string) => execFileSync(psqlBin!, [...conn(), "-q"], { input: readFileSync(join(import.meta.dirname, "../supabase/migrations", file), "utf8"), encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] });

const WS = "00000000-0000-4000-8000-000000000001";
const CH = "00000000-0000-4000-8000-000000000002";
const BRAND = "00000000-0000-4000-8000-000000000003";
let seq = 0;
/** One comment. Defaults to one that qualifies. */
function comment(o: { ch?: string; author?: string | null; handle?: string | null; thread?: string; ago?: string; text?: string; kind?: string; status?: string; mine?: boolean; hidden?: boolean } = {}) {
  const n = ++seq;
  const q = (v: string | null) => (v == null ? "null" : `'${v}'`);
  const author = o.author === undefined ? `a${n}` : o.author;
  return sql(`insert into public.inbox_items (workspace_id, channel_id, kind, network_id, thread_id, author_id, author_handle, text, created_at, status, mine, hidden)
    values ('${WS}', '${o.ch ?? CH}', '${o.kind ?? "comment"}', 'n${n}', '${o.thread ?? `t${n}`}', ${q(author)}, ${q(o.handle ?? null)}, '${o.text ?? "hi"}', now() - interval '${o.ago ?? "1 minute"}', '${o.status ?? "open"}', ${!!o.mine}, ${!!o.hidden}) returning id`)[0];
}
const CLAIM = (n = 50) => `select item_id from public.claim_auto_replies('{instagram,facebook}', ${n})`;
const claim = (n?: number) => sql(CLAIM(n)).sort();

before(() => {
  if (!ready) return;
  dir = mkdtempSync(join(tmpdir(), "auto-pg-"));
  chmodSync(dir, 0o777);
  const data = join(dir, "data");
  run(initdb!, ["-D", data, "-U", "postgres", "--auth=trust", "-E", "UTF8"]);
  run(pgCtl!, ["-D", data, "-o", `-p ${port} -k ${dir} -c listen_addresses='' -c fsync=off`, "-w", "-l", join(dir, "log"), "start"]);
  sql(STUB);
  load("007_inbox.sql");
  load("060_auto_replies.sql");
  // Running it twice changes nothing.
  load("060_auto_replies.sql");
});
after(() => {
  if (!ready || !dir) return;
  try {
    run(pgCtl!, ["-D", join(dir, "data"), "-m", "immediate", "stop"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
beforeEach(() => {
  if (!ready) return;
  sql(`delete from public.workspaces; insert into public.workspaces values ('${WS}');
    insert into public.channels (id, workspace_id, brand_id, network, account_id, username) values ('${CH}', '${WS}', '${BRAND}', 'instagram', 'me', 'acme');
    insert into public.auto_replies (channel_id, workspace_id, active, ai, since) values ('${CH}', '${WS}', true, true, now() - interval '1 hour')`);
});

test("servers claiming at once never share a comment, and one person gets one answer in a thread", { skip }, async () => {
  for (let i = 0; i < 40; i++) comment();
  for (let i = 0; i < 5; i++) comment({ author: "same", thread: "busy", ago: `${10 - i} minutes` });
  const all = (await Promise.all(Array.from({ length: 12 }, () => sqlAsync(CLAIM(7))))).flat();
  const rest = claim();
  assert.equal(new Set([...all, ...rest]).size, all.length + rest.length);
  assert.equal(all.length + rest.length, 41);
  assert.equal(sql("select count(*) from public.auto_reply_log where thread_id = 'busy'")[0], "1");
  assert.deepEqual(claim(), []);
});

test("only an open comment from someone else, written since it was turned on", { skip }, () => {
  const yes = comment();
  const byHandle = comment({ author: null, handle: "Ann" });
  comment({ ago: "2 hours" });
  comment({ status: "done" });
  comment({ mine: true });
  comment({ hidden: true });
  comment({ kind: "dm" });
  comment({ kind: "mention" });
  comment({ text: "  " });
  comment({ author: null });
  comment({ author: "me" });
  comment({ handle: "ACME" });
  assert.deepEqual(claim(), [yes, byHandle].sort());
});

test("off, a channel to reconnect, another network, or another workspace's rows: nothing", { skip }, () => {
  comment();
  sql("update public.auto_replies set active = false");
  assert.deepEqual(claim(), []);
  sql("update public.auto_replies set active = true; update public.channels set status = 'reconnect'");
  assert.deepEqual(claim(), []);
  sql("update public.channels set status = 'active', network = 'youtube'");
  assert.deepEqual(claim(), []);
  sql("update public.channels set network = 'instagram'");
  assert.equal(claim().length, 1);
  assert.throws(() => sql("update public.auto_replies set active = true, since = null"));
});

test("a thread left for a person stays theirs; one no rule matched can still be answered", { skip }, () => {
  comment({ author: "a", thread: "x" });
  comment({ author: "b", thread: "y" });
  assert.equal(claim().length, 2);
  sql("update public.auto_reply_log set status = 'left', reason = case thread_id when 'x' then 'sensitive' else 'no_match' end");
  comment({ author: "a", thread: "x", ago: "0 seconds" });
  const next = comment({ author: "b", thread: "y", ago: "0 seconds" });
  assert.deepEqual(claim(), [next]);
  // Answered now: nothing more from b in this thread, but another person in it is still answered.
  sql("update public.auto_reply_log set status = 'sent' where status = 'working'");
  comment({ author: "b", thread: "y", ago: "0 seconds" });
  const other = comment({ author: "c", thread: "y", ago: "0 seconds" });
  assert.deepEqual(claim(), [other]);
});

test("at most 5 answers a person and 200 a channel in a day", { skip }, () => {
  for (let i = 0; i < 5; i++) {
    comment({ author: "loud" });
    assert.equal(claim().length, 1);
  }
  comment({ author: "loud" });
  assert.deepEqual(claim(), []);
  sql(`with i as (insert into public.inbox_items (workspace_id, channel_id, kind, network_id, thread_id, author_id, text, created_at, status) select '${WS}', '${CH}', 'comment', 'b' || g, 'b' || g, 'p' || g, 'x', now(), 'done' from generate_series(1, 195) g returning *)
    insert into public.auto_reply_log (item_id, workspace_id, channel_id, thread_id, author_key, status) select id, workspace_id, channel_id, thread_id, author_id, 'sent' from i`);
  comment();
  assert.deepEqual(claim(), []);
});

test("members read their brands' settings only; the log and the claim are the server's", { skip }, () => {
  const as = (brand: string, q: string) => sql(`set test.brand = '${brand}'; set role authenticated; ${q}`);
  assert.equal(as(BRAND, "select count(*) from public.auto_replies")[0], "1");
  assert.equal(as(WS, "select count(*) from public.auto_replies")[0], "0");
  assert.throws(() => as(BRAND, "update public.auto_replies set active = false"));
  assert.throws(() => as(BRAND, "select count(*) from public.auto_reply_log"));
  assert.throws(() => as(BRAND, CLAIM()));
  assert.equal(sql("set role service_role; select count(*) from public.claim_auto_replies('{instagram}', 5)")[0], "0");
});
