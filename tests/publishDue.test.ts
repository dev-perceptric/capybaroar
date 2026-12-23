// The blog's publisher (site/build/publish_due.py), without running it. It proves: it reads the same schedule as the
// site builder's rule (every post with a publish time), it sleeps until the next post and no longer, looks at the branch
// at least every 15 minutes, hands over before GitHub's 6-hour limit, ends when nothing is due, and refuses to run
// outside GitHub, where it would reset someone's work.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const py = (code: string) =>
  JSON.parse(execFileSync("python3", ["-c", `import sys,json;sys.path.insert(0,"site/build");import publish_due as p;print(json.dumps(${code}))`], { encoding: "utf8" }));

test("it finds every post that has a publish time, soonest first", () => {
  const dirs = ["site/build/listicles/longform", "site/build/listicles/posts"];
  const want = dirs.flatMap((d) => readdirSync(d).filter((f) => /\.(md|py)$/.test(f) && /^publish: |['"]publish['"]: /m.test(readFileSync(`${d}/${f}`, "utf8"))));
  const got: [number, string][] = py("p.scheduled()");
  assert.ok(got.length > 0);
  assert.deepEqual(got.map((x) => x[1]).sort(), want.map((f) => f.replace(/\.\w+$/, "")).sort());
  assert.ok(got.every((x, i) => !i || got[i - 1][0] <= x[0]));
});

test("it sleeps until the post is due, for 15 minutes at most", () => {
  const [near, far, past, late] = py("[p.step(1000,1100,99999),p.step(1000,9000,99999),p.step(1000,900,99999),p.step(1000,9000,1300)]");
  assert.deepEqual(near, ["sleep", 102]);
  assert.deepEqual(far, ["sleep", 900]);
  assert.deepEqual(past, ["sleep", 1]);
  assert.deepEqual(late, ["sleep", 300]);
});

test("it hands over at the end of its stay, and stops when nothing is due for a day", () => {
  assert.deepEqual(py("[p.step(2000,2500,2000),p.step(1000,None,99999),p.step(1000,1000+86401,99999),p.step(2000,None,2000)]"), [["hand over", 0], ["stop", 0], ["stop", 0], ["stop", 0]]);
  assert.ok(py("p.STAY") < 358 * 60 - 600);
});

test("it refuses to run outside GitHub", () => {
  const r = spawnSync("python3", ["site/build/publish_due.py"], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "" } });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Only for the job on GitHub/);
});
