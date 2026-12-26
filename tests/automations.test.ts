import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, advance, cleanBody, depthOf, fits, hasKeyword, listensOn, newStep, personKey, problems, runMarks, splitKeywords, starts, stepCount, stepWords, triggerWords, waitMs, type Body, type Effects, type RuleItem, type Step, type Trigger } from "../src/lib/automationRules.ts";
import { copyStep, enterPath, find, insert, nextAfter, nudge, remove, update, walk } from "../src/lib/automationTree.ts";

const T = (p: Partial<Trigger> = {}): Trigger => ({ kind: "comment", channelIds: ["c1"], keywords: [], count: 50, ...p });
const reply = (id: string, text = "Hi"): Step => ({ id, kind: "reply", text });
const branch = (id: string, yes: Step[], no: Step[], p: object = {}): Step => ({ id, kind: "branch", test: "keywords", keywords: ["price"], networks: [], count: 50, yes, no, ...p }) as Step;
const wait = (id: string, amount = 1): Step => ({ id, kind: "wait", amount, unit: "hours" });
const done = (id: string): Step => ({ id, kind: "done" });
const flow = (steps: Step[], t: Partial<Trigger> = {}): Body => ({ trigger: T(t), steps });

test("the tree: what comes next, inside a branch and after it", () => {
  const steps = [branch("sb", [reply("s1"), wait("s2")], []), done("s3")];
  assert.equal(nextAfter(steps, "s1"), "s2");
  assert.equal(nextAfter(steps, "s2"), "s3");
  assert.equal(nextAfter(steps, "s3"), null);
  assert.equal(enterPath(steps, steps[0], "yes"), "s1");
  assert.equal(enterPath(steps, steps[0], "no"), "s3");
});

test("editing the tree leaves the original alone", () => {
  const steps = [branch("sb", [reply("s1")], []), done("s3")];
  const before = structuredClone(steps);
  const more = insert(steps, { parent: "sb", path: "no", index: 0 }, wait("s4"));
  assert.equal(find(more, "s4")!.parent!.path, "no");
  assert.equal(stepCount(more), 4);
  assert.equal(depthOf(more, "sb"), 1);
  assert.equal(find(remove(more, "sb"), "s1"), null);
  assert.deepEqual(nudge(steps, "s3", -1).map((s) => s.id), ["s3", "sb"]);
  assert.equal(nudge(steps, "s3", 1), steps);
  const changed = find(update(steps, "s1", { text: "New", id: "x", kind: "stop" } as Partial<Step>), "s1")!.step;
  assert.deepEqual(changed, reply("s1", "New"));
  let n = 0;
  const ids: string[] = [];
  walk([copyStep(steps[0], () => `sn${n++}`)], (s) => void ids.push(s.id));
  assert.deepEqual(ids, ["sn0", "sn1"]);
  assert.deepEqual(steps, before);
});

test("anything a browser sends becomes a workflow inside the limits", () => {
  assert.deepEqual(cleanBody(null), { trigger: { kind: "comment", channelIds: [], keywords: [], count: 50 }, steps: [] });
  const b = cleanBody({ trigger: { kind: "nope", keywords: [" Price ", "price", 4, ""], channelIds: ["a", "a", 1], count: "x" }, steps: [{ kind: "reply", id: "s1", text: 5 }, { kind: "evil" }, { kind: "like", id: "s1" }, { kind: "wait", id: "DROP TABLE", amount: -3, unit: "years" }] });
  assert.deepEqual(b.trigger, { kind: "comment", channelIds: ["a"], keywords: ["Price"], count: 0 });
  assert.deepEqual(b.steps.map((s) => s.kind), ["reply", "like", "wait"]);
  assert.equal(new Set(b.steps.map((s) => s.id)).size, 3);
  assert.deepEqual({ ...b.steps[2], id: "" }, { id: "", kind: "wait", amount: 0, unit: "hours" });
  assert.equal(stepCount(cleanBody({ steps: Array.from({ length: 99 }, () => ({ kind: "done" })) }).steps), LIMITS.steps);
  let deep: object = { kind: "done" };
  for (let i = 0; i < 6; i++) deep = { kind: "branch", yes: [deep], no: [] };
  assert.equal(stepCount(cleanBody({ steps: [deep] }).steps), LIMITS.depth);
  const same = cleanBody(b);
  assert.deepEqual(same, b);
});

test("what's missing before it can go live", () => {
  const says = (b: Body, nets = ["facebook"]) => problems(b, nets, false).map((p) => p.text);
  assert.deepEqual(says(flow([reply("s1")])), []);
  assert.deepEqual(says(flow([]), []), ["Select at least one channel", "Add at least one step"]);
  assert.match(says(flow([reply("s1", " ")]))[0], /Enter a reply/);
  assert.match(says(flow([reply("s1", "x".repeat(301))]), ["facebook", "bluesky"])[0], /Bluesky takes up to 300/);
  assert.match(says(flow([{ id: "s1", kind: "comment", text: "Hi" }]))[0], /isn't available for this trigger/);
  assert.match(says(flow([reply("s1")], { kind: "message" }))[0], /Facebook doesn't support/);
  assert.match(says(flow([wait("s1", 0), done("s2")]))[0], /how long/);
  assert.match(says(flow([wait("s1", 1000), done("s2")]))[0], /up to 30 days/);
  assert.match(says(flow([{ id: "s1", kind: "stop" }, done("s2")]))[0], /never runs/);
  const stop = (id: string): Step => ({ id, kind: "stop" });
  assert.match(says(flow([branch("sb", [stop("s1")], [stop("s2")]), done("s3")]))[0], /never runs/);
  assert.deepEqual(says(flow([branch("sb", [stop("s1")], []), done("s3")])), []);
  // Hiding everything needs a keyword somewhere above it, on the If side.
  const hide: Step = { id: "s1", kind: "hide" };
  assert.match(says(flow([hide]))[0], /Add keywords/);
  assert.deepEqual(says(flow([hide], { keywords: ["scam"] })), []);
  assert.deepEqual(says(flow([branch("sb", [hide], [])])), []);
  assert.match(says(flow([branch("sb", [], [hide])]))[0], /Add keywords/);
  // One automatic reply a conversation, whichever way it goes.
  assert.match(says(flow([reply("s1"), reply("s2")]))[0], /one automatic reply/);
  assert.match(says(flow([branch("sb", [reply("s1")], [reply("s2")]), reply("s3")]))[0], /one automatic reply/);
  assert.deepEqual(says(flow([branch("sb", [reply("s1")], [reply("s2")])])), []);
  assert.deepEqual(says(flow([branch("sb", [reply("s1")], []), reply("s3")])), []);
});

test("where triggers and steps work", () => {
  assert.equal(listensOn("x", "comment", true), false);
  assert.equal(listensOn("instagram", "message", false), false);
  assert.equal(listensOn("instagram", "message", true), true);
  assert.equal(listensOn("mastodon", "message", false), true);
  assert.equal(fits("reply", "published"), false);
  assert.equal(fits("wait", "published"), true);
  assert.equal(newStep("branch", "published").kind === "branch" && (newStep("branch", "published") as { test: string }).test, "engagement");
});

test("words on the canvas", () => {
  assert.equal(triggerWords(T({ keywords: ["price", "cost"] })), "New comment: price, cost");
  assert.equal(triggerWords(T({ kind: "engagement", count: 1200 })), "1,200 engagements on a post");
  assert.equal(stepWords(wait("s1")), "1 hour");
  assert.equal(stepWords(wait("s1", 2)), "2 hours");
  assert.equal(stepWords(branch("s1", [], [], { test: "network", networks: ["facebook"] })), "Network is Facebook");
  assert.equal(stepWords(reply("s1", "")), "Send reply");
});

test("keywords are whole words, in any language", () => {
  assert.deepEqual(splitKeywords(" price,Price, how  much\n"), ["price", "how much"]);
  assert.ok(hasKeyword("What's the PRICE?", "price"));
  assert.ok(!hasKeyword("priceless", "price"));
  assert.ok(hasKeyword("giá bao nhiêu ạ", "giá"));
  assert.ok(hasKeyword("この価格はいくら", "価格"));
  assert.ok(hasKeyword("c++ (beta)", "c++"));
});

const now = Date.parse("2026-01-02T12:00:00Z");
const item = (p: Partial<RuleItem> = {}): RuleItem => ({ id: "i1", channel_id: "c1", kind: "comment", network_id: "n1", thread_id: "t1", post_remote_id: "p1", author_id: "ann", author_name: "Ann", text: "price?", created_at: "2026-01-02T11:00:00Z", mine: false, ...p });
const since = "2026-01-02T10:00:00Z";

test("what starts an automation", () => {
  const yes = (i: Partial<RuleItem> = {}, t: Partial<Trigger> = {}, net = "facebook", at = now) => starts(T(t), since, item(i), net, at);
  assert.ok(yes());
  assert.ok(!yes({ mine: true }));
  assert.ok(!yes({ created_at: "2026-01-02T09:59:00Z" }));
  assert.ok(!yes({}, {}, "facebook", now + 26 * 3600_000));
  assert.ok(!yes({ kind: "reply" }));
  assert.ok(yes({ kind: "reply" }, {}, "mastodon"));
  assert.ok(!yes({}, { keywords: ["refund"] }));
  assert.ok(yes({ kind: "dm" }, { kind: "message" }));
  assert.ok(!yes({ kind: "dm" }));
  assert.ok(!yes({}, { kind: "published" }));
});

test("once a person on a post, and every comment when it hides", () => {
  const b = flow([reply("s1")]);
  assert.equal(personKey(b, item()), personKey(b, item({ id: "i2", thread_id: "t2" })));
  assert.notEqual(personKey(b, item()), personKey(b, item({ post_remote_id: "p2" })));
  assert.equal(personKey(b, item({ author_id: null })), "i1");
  assert.equal(personKey(flow([branch("sb", [{ id: "s1", kind: "hide" }], [])]), item()), "i1");
});

/** Runs a flow with a clock and a log of what it did. */
function engine(b: Body, o: { test?: boolean; act?: (s: Step) => string | null; stopAt?: string } = {}) {
  const did: string[] = [];
  const clock = { at: now };
  const fx: Effects = {
    act: async (s) => (did.push(s.id), o.act?.(s) ?? null),
    test: async () => o.test ?? true,
    save: async (id) => id !== o.stopAt,
    now: () => clock.at,
  };
  return { did, clock, go: (from: Parameters<typeof advance>[1] = { stepId: null, log: [] }) => advance(b, from, fx) };
}

test("a run: waits, comes back, takes one path and goes on after the branch", async () => {
  const b = flow([reply("s1"), wait("s2"), branch("sb", [done("s3")], [done("s4")]), done("s5"), { id: "s6", kind: "stop" }]);
  const e = engine(b, { test: false });
  const first = await e.go();
  assert.equal(first?.status, "waiting");
  assert.equal(first?.stepId, "s2");
  assert.equal(Date.parse(first!.wakeAt!) - now, waitMs({ amount: 1, unit: "hours" }));
  // Woken early: it keeps waiting for the time it had.
  e.clock.at += 60_000;
  const early = await e.go(first!);
  assert.equal(early?.wakeAt, first?.wakeAt);
  e.clock.at = Date.parse(first!.wakeAt!);
  const end = await e.go(early!);
  assert.equal(end?.status, "done");
  assert.deepEqual(e.did, ["s1", "s4", "s5"]);
  assert.equal(end?.log.find((x) => x.id === "sb")?.path, "no");
  assert.deepEqual(runMarks(b, end!.log, { status: "done", step_id: null }), { trigger: "done", s1: "done", s2: "done", sb: "done", s3: "none", s4: "done", s5: "done", s6: "done" });
});

test("a run: a skipped step goes on, a failed one ends it, a stopped one does nothing more", async () => {
  const b = flow([reply("s1"), done("s2")]);
  const skip = await engine(b, { act: (s) => (s.id === "s1" ? "Already answered" : null) }).go();
  assert.deepEqual(skip?.log.map((x) => [x.id, x.status, x.note]), [["s1", "skipped", "Already answered"], ["s2", "done", undefined]]);
  const bad = engine(b, { act: () => { throw new Error("Facebook said no"); } });
  const end = await bad.go();
  assert.deepEqual([end?.status, end?.stepId, end?.reason, bad.did.length], ["failed", "s1", "Facebook said no", 1]);
  const stopped = engine(b, { stopAt: "s2" });
  assert.equal(await stopped.go(), null);
  assert.deepEqual(stopped.did, ["s1"]);
});
