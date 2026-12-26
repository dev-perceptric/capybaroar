// Automations' tables (058_automations.sql) on a real Postgres. They prove: the migration can run twice, an automation
// acts once per comment and once per person, a comment gets one automatic reply whichever automations match it, runs
// taken by several servers at once are each taken once, and a finished run counts once.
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
  for (const a of [10, 11]) sql(`insert into automations (id, workspace_id, brand_id, trigger, action, text) values ('${id(a)}', '${id(1)}', '${id(2)}', 'comment', 'reply', 'Hi')`);
});
after(() => {
  if (!ready || !dir) return;
  try {
    run(pgCtl!, ["-D", join(dir, "data"), "-m", "immediate", "stop"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

const add = (automation: number, subject: number, person: string, action = "reply") =>
  sql(`insert into automation_runs (automation_id, workspace_id, channel_id, action, subject, person) values ('${id(automation)}', '${id(1)}', '${id(3)}', '${action}', '${id(subject)}', '${person}')`);

test("once per comment, once per person, one automatic reply per comment", { skip }, () => {
  add(10, 100, "ann");
  assert.throws(() => add(10, 100, "other"), /automation_runs_subject/);
  assert.throws(() => add(10, 101, "ann"), /automation_runs_person/);
  assert.throws(() => add(11, 100, "ann"), /automation_runs_one_reply/);
  add(11, 100, "item 100", "done");
  add(11, 101, "ann");
});

test("runs taken by several servers at once are each taken once, and count once", { skip }, async () => {
  for (let i = 0; i < 40; i++) add(10, 200 + i, `p${i}`);
  const go = promisify(execFile);
  const takes = await Promise.all(Array.from({ length: 6 }, () => go(psql!, [...conn(), "-c", "select id from claim_automation_runs(10)"], { encoding: "utf8" })));
  const taken = takes.flatMap((t) => t.stdout.trim().split("\n").filter(Boolean));
  assert.equal(taken.length, 43);
  assert.equal(new Set(taken).size, 43);
  assert.equal(sql("select count(*) from claim_automation_runs(10)"), "0");
  const one = sql("select id from automation_runs where automation_id = '" + id(10) + "' limit 1");
  sql(`select finish_automation_run('${one}', 'failed', 'Network said no')`);
  assert.equal(sql(`select runs || '|' || error from automations where id = '${id(10)}'`), "0|Network said no");
  const two = sql(`select id from automation_runs where automation_id = '${id(10)}' and status = 'running' limit 1`);
  for (let i = 0; i < 2; i++) sql(`select finish_automation_run('${two}', 'done', null)`);
  assert.equal(sql(`select runs || '|' || (error is null) from automations where id = '${id(10)}'`), "1|true");
});

test("signed-in users can't read or run any of it", { skip }, () => {
  for (const q of ["select * from automations", "select * from automation_runs", "select * from claim_automation_runs(1)"]) assert.throws(() => sql(`set role authenticated; ${q}`), /permission denied/);
});
