// X's monthly limits. They prove: a link is found however it's written and a file name isn't one, a thread counts each
// post, refusals say what's left, a trial and a workspace with no plan are held to theirs, no plan can cost more at X
// than it brings in, the last check stops a post before it's sent, and every post that goes out is counted once.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLANS } from "../src/lib/plans";
import { hasLink, monthOf, postHasLink, xAccountRefusal, xRefusal, xUnits } from "../src/lib/xRules";
import { runJob, statsAfter, STATS_AFTER_MIN, type Job, type Store, type TargetCtx } from "../src/lib/publisher";
import type { Provider, Publishable } from "../src/lib/providers/types";

test("links are found with or without https", () => {
  for (const t of ["see https://example.com/a", "HTTP://EXAMPLE.COM", "try capybaroar.com today", "(capybaroar.com)", "go to capybaroar.com.", "a.b.co.uk/x", "x.com/a/status/1", "bit.ly/3x"]) assert.equal(hasLink(t), true, t);
  for (const t of ["", "Fresh bread at 7.30", "mail hi@capybaroar.com", "Node.js and main.py", "e.g. rye, i.e. bread", "v2.0 is out", "Wait...what", "@capybaroar.com"]) assert.equal(hasLink(t), false, t);
});

test("a quoted post counts as a link, and only on the first post of a thread", () => {
  assert.equal(postHasLink("Look", { quote: "https://x.com/a/status/1" }), true);
  assert.equal(postHasLink("Look", { quote: " " }), false);
  assert.deepEqual(xUnits("Look", { quote: "https://x.com/a/status/1" }, [{ text: "two", mediaIds: [] }, { text: "three example.com", mediaIds: [] }]), { posts: 3, links: 2 });
  assert.deepEqual(xUnits("Just words", {}), { posts: 1, links: 0 });
});

test("months are UTC and roll over the year", () => {
  const { from, to } = monthOf(new Date("2026-12-31T23:59:59Z"));
  assert.equal(from.toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(to.toISOString(), "2027-01-01T00:00:00.000Z");
});

test("refusals name the limit and what's left", () => {
  const p = PLANS.solo.x;
  assert.equal(xRefusal(p, { posts: 99, links: 9 }, { posts: 1, links: 1 }), null);
  assert.match(xRefusal(p, { posts: 98, links: 0 }, { posts: 3, links: 0 })!, /^Your plan allows 100 X posts a month and 2 are left/);
  assert.match(xRefusal(p, { posts: 20, links: 10 }, { posts: 1, links: 1 }, true)!, /^Your trial allows 10 X posts with a link a month and 0 are left/);
  // Out of links, a post without one still goes.
  assert.equal(xRefusal(p, { posts: 20, links: 10 }, { posts: 1, links: 0 }), null);
  assert.match(xRefusal(PLANS.free.x, { posts: 0, links: 0 }, { posts: 1, links: 0 })!, /paid plan/);
  assert.equal(xRefusal(PLANS.free.x, { posts: 0, links: 0 }, { posts: 0, links: 0 }), null);
});

test("X accounts stop at the plan's number, and reconnecting is free", () => {
  assert.equal(xAccountRefusal(PLANS.solo.x, 0, 1), null);
  assert.equal(xAccountRefusal(PLANS.solo.x, 1, 0), null);
  assert.equal(xAccountRefusal(PLANS.solo.x, 1, 1, true), "Your trial allows 1 X account. Upgrade to add more.");
  assert.match(xAccountRefusal(PLANS.free.x, 0, 1)!, /paid plan/);
});

test("a plan used to the last post costs under half its price at X", () => {
  for (const [id, p] of Object.entries(PLANS)) {
    if (id === "free") continue;
    const cost = (p.x.posts - p.x.links) * 0.015 + p.x.links * 0.2 + p.x.posts * statsAfter("x").length * 0.005 + p.x.accounts * 31 * 0.01;
    assert.ok(cost < p.price / 2, `${id}: $${cost.toFixed(2)} of $${p.price}`);
  }
});

test("X's results are read twice, other networks' four times", () => {
  assert.deepEqual(statsAfter("x"), [1440, 10080]);
  assert.deepEqual(statsAfter("linkedin"), STATS_AFTER_MIN);
});

/** One X post through the publisher, with a plan that has room for `room` more posts. */
async function send(room: number, thread: string[] = [], opts: { brokenCount?: boolean } = {}) {
  const sent: string[] = [];
  const counted: [number, string][] = [];
  const log: string[] = [];
  const t: TargetCtx = { id: "t1", status: "pending", remoteId: null, postId: "p1", workspaceId: "w", channelId: "c", channelName: "X", channelStatus: "active", network: "x", accountId: "a", text: "one", settings: {}, mediaIds: [], thread: thread.map((text) => ({ text, mediaIds: [] })), parts: [] };
  const store = {
    target: async () => ({ ...t, parts: [...t.parts!] }),
    publishing: async () => {},
    published: async (_: TargetCtx, out: { id: string }) => void Object.assign(t, { status: "published", remoteId: out.id }),
    savePart: async (_: TargetCtx, i: number, out: { id: string }) => void (t.parts![i] = out),
    threadStopped: async (_: TargetCtx, why: string) => void log.push(`stopped: ${why}`),
    failed: async (_: string, why: string) => (t.status === "published" ? null : (log.push(`failed: ${why}`), t)),
    settle: async () => {},
    alert: async () => {},
    secret: async () => ({ accessToken: "x", refreshToken: null, expiresAt: null, extra: {} }),
    media: async () => [],
    statsLater: async () => {},
    jobDone: async () => {},
    jobRetry: async () => void log.push("retry"),
    retrying: async () => {},
    refuse: async () => (sent.length >= room ? "No X posts left" : null),
    count: async (_: TargetCtx, part: number, text: string) => {
      if (opts.brokenCount) throw new Error("database down");
      counted.push([part, text]);
    },
  } as unknown as Store;
  const provider = { network: "x", publish: async (_s: unknown, _a: string, p: Publishable) => (sent.push(p.text), { id: `r${sent.length}` }) } as unknown as Provider;
  const job: Job = { id: 1, kind: "publish", payload: { targetId: "t1" }, attempts: 1, max_attempts: 5 };
  await runJob(store, () => provider, job);
  return { sent, counted, log, t, again: () => runJob(store, () => provider, job) };
}

test("with no room left, nothing is sent and it isn't retried", async () => {
  const r = await send(0);
  assert.deepEqual(r.sent, []);
  assert.deepEqual(r.counted, []);
  assert.deepEqual(r.log, ["failed: No X posts left"]);
});

test("each post of a thread is counted once, and running the job again adds nothing", async () => {
  const r = await send(9, ["two", "three"]);
  assert.deepEqual(r.sent, ["one", "two", "three"]);
  assert.deepEqual(r.counted, [[0, "one"], [1, "two"], [2, "three"]]);
  await r.again();
  assert.equal(r.sent.length, 3);
  assert.equal(r.counted.length, 3);
});

test("a thread that runs out of room stops there and says so", async () => {
  const r = await send(2, ["two", "three"]);
  assert.deepEqual(r.sent, ["one", "two"]);
  assert.match(r.log[0], /^stopped: Posts 3 to 3 of the thread didn't go out: No X posts left/);
});

test("a count that can't be saved never fails or repeats the post", async () => {
  const real = console.error;
  console.error = () => {};
  try {
    const r = await send(9, [], { brokenCount: true });
    assert.deepEqual(r.sent, ["one"]);
    assert.equal(r.t.status, "published");
    assert.deepEqual(r.log, []);
  } finally {
    console.error = real;
  }
});

test("every way onto X checks the plan", () => {
  const src = (p: string) => readFileSync(new URL(`../src/lib/${p}`, import.meta.url), "utf8");
  assert.match(src("posts.ts"), /assertCanPostX\(/);
  assert.match(src("posts.ts"), /assertCanMoveX\(/);
  assert.match(src("inbox.ts"), /assertCanPostX\(/);
  assert.match(src("runner.ts"), /xSendRefusal\(/);
});
