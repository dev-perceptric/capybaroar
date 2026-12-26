// Automations' tables (058_automations.sql) on a real Postgres. They prove: the migration can run twice, an automation
// runs once per comment and once per person, a comment gets one automatic reply whichever automations it goes through,
// due runs taken by several servers at once are each taken once, waiting ones only when it's time, and a server that
// lost a run (stopped, or taken over) can't write to it.
//
// It starts its own Postgres from the binaries on this machine and skips when there are none (like notifications.db).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

function findBin(name: string): string | null {
  const r = spawnSync("which", [name], { encoding: "utf8" });
  if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  const root = "/usr/lib/postgresql";
  if (!existsSync(root)) return null;
  for (const v of readdirSync(root).sort().reverse()) if (existsSync(join(root, v, "bin", name))) return join(root, v, "bin", name);
  return null;
}
const [initdb, pgCtl, psql] = ["initdb", "pg_ctl", "psql"].map(findBin);
const root = process.getuid?.() === 0;
const asPg = root && spawnSync("id", ["postgres"]).status === 0 ? ["runuser", "-u", "postgres", "--"] : [];
const ready = !!(initdb && pgCtl && psql) && (!root || asPg.length > 0);
const skip = ready ? false : "no Postgres binaries here";
let dir = "";
const port = 56000 + Math.floor(Math.random() * 900);
const run = (cmd: string, args: string[]) => {
  const [bin, ...rest] = [...asPg, cmd, ...args];
  execFileSync(bin, rest, { stdio: ["ignore", "ignore", "pipe"] });
};
const conn = () => ["-h", dir, "-p", String(port), "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-qtA"];
const sql = (q: string) => execFileSync(psql!, [...conn(), "-c", q], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;

before(() => {
  if (!ready) return;
  dir = mkdtempSync(join(tmpdir(), "automations-pg-"));
  chmodSync(dir, 0o777);
  run(initdb!, ["-D", join(dir, "data"), "-U", "postgres", "--auth=trust", "-E", "UTF8"]);
  run(pgCtl!, ["-D", join(dir, "data"), "-o", `-p ${port} -k ${dir} -c listen_addresses='' -c fsync=off`, "-w", "-l", join(dir, "log"), "start"]);
  sql(`create role anon; create role authenticated; create role service_role; create schema auth;
    create table auth.users (id uuid primary key); create table public.workspaces (id uuid primary key);
    create table public.brands (id uuid primary key); create table public.channels (id uuid primary key);
    insert into workspaces values ('${id(1)}'); insert into brands values ('${id(2)}'); insert into channels values ('${id(3)}')`);
  const file = readFileSync(join(import.meta.dirname, "../supabase/migrations/058_automations.sql"), "utf8");
  for (let i = 0; i < 2; i++) execFileSync(psql!, conn(), { input: file, stdio: ["pipe", "pipe", "pipe"] });
  for (const a of [10, 11]) sql(`insert into automations (id, workspace_id, brand_id, status) values ('${id(a)}', '${id(1)}', '${id(2)}', 'live')`);
});
after(() => {
  if (!ready || !dir) return;
  try {
    run(pgCtl!, ["-D", join(dir, "data"), "-m", "immediate", "stop"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const add = (automation: number, subject: number, person: string, wake = "now()") =>
  sql(`insert into automation_runs (automation_id, version, workspace_id, channel_id, subject, person, wake_at) values ('${id(automation)}', 1, '${id(1)}', '${id(3)}', '${id(subject)}', '${person}', ${wake}) returning id`);
const save = (run: string, attempt: number, status: string, wake = "null", why = "null") => sql(`select save_automation_run('${run}', ${attempt}, '${status}', null, '[]', ${wake}, ${why})`);
const claim = () => sql("select id from claim_automation_runs(100)").split("\n").filter(Boolean);
const clear = () => sql("delete from automation_runs; update automations set runs = 0, error = null");

test("once per comment, once per person", { skip }, () => {
  add(10, 100, "ann");
  assert.throws(() => add(10, 100, "other"), /automation_runs_subject/);
  assert.throws(() => add(10, 101, "ann"), /automation_runs_person/);
  add(11, 100, "ann");
  clear();
});

test("one automatic reply per comment, and a step sends once", { skip }, () => {
  const [a, b] = [add(10, 100, "ann"), add(11, 100, "ann")];
  const send = (run: string, step: string, kind: string) => sql(`insert into automation_sends (run_id, step_id, workspace_id, channel_id, kind, subject) values ('${run}', '${step}', '${id(1)}', '${id(3)}', '${kind}', '${id(100)}')`);
  send(a, "s1", "reply");
  assert.throws(() => send(a, "s1", "reply"), /automation_sends_pkey/);
  assert.throws(() => send(b, "s9", "reply"), /automation_sends_one_reply/);
  send(b, "s9", "notify");
  clear();
  assert.equal(sql("select count(*) from automation_sends"), "0");
});

test("due runs are each taken once by servers running at the same time", { skip }, async () => {
  for (let i = 0; i < 40; i++) add(10, 200 + i, `p${i}`);
  add(10, 300, "later", "now() + interval '1 hour'");
  const taken = await Promise.all(Array.from({ length: 8 }, () => promisify(execFile)(psql!, [...conn(), "-c", "select id from claim_automation_runs(10)"])));
  const ids = taken.flatMap((t) => t.stdout.split("\n").filter(Boolean));
  assert.equal(new Set(ids).size, ids.length);
  ids.push(...claim());
  assert.equal(new Set(ids).size, 40);
  assert.equal(ids.length, 40);
  clear();
});

test("a run waits, wakes, ends and counts once", { skip }, () => {
  const run = add(10, 100, "ann");
  claim();
  assert.equal(save(run, 1, "waiting", "now() + interval '1 hour'"), "t");
  assert.deepEqual(claim(), []);
  sql("update automation_runs set wake_at = now()");
  assert.deepEqual(claim(), [run]);
  // The first server is late: the run belongs to the second one now.
  assert.equal(save(run, 1, "done"), "f");
  assert.equal(save(run, 2, "failed", "null", "'No'"), "t");
  assert.equal(save(run, 2, "done"), "f");
  assert.equal(sql(`select runs, error from automations where id = '${id(10)}'`), "1|No");
  clear();
});

test("a stopped run can't be written to, and one whose server died comes back", { skip }, () => {
  const run = add(10, 100, "ann");
  claim();
  sql("update automation_runs set status = 'stopped'");
  assert.equal(save(run, 1, "running"), "f");
  sql("update automation_runs set status = 'running', locked_at = now() - interval '11 minutes'");
  assert.deepEqual(claim(), [run]);
  assert.deepEqual(claim(), []);
  clear();
});

test("only the server can read it", { skip }, () => {
  for (const t of ["automations", "automation_versions", "automation_runs", "automation_sends"]) assert.throws(() => sql(`set role authenticated; select 1 from ${t}`), /permission denied/);
  assert.throws(() => sql("set role anon; select claim_automation_runs(1)"), /permission denied/);
});
