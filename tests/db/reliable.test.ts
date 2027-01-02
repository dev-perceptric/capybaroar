// What a customer must be able to count on, against a real Postgres and PostgREST (up.sh; run with npm run test:db).
// They prove: with the database and the networks failing at random, no post is lost, sent twice or left stuck without
// anyone being told; a server that dies mid-send leaves nothing behind; what two people do at once happens once; the
// limits hold; and one customer can't reach another's data, even through a query that forgot to say whose it is.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { TestContext } from "node:test";
import { PLANS } from "../../src/lib/plans";

const REST = `http://127.0.0.1:${process.env.TEST_REST_PORT ?? 3998}`;
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (role: string) => {
  const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, exp: Math.floor(Date.now() / 1000) + 86400 })}`;
  return `${h}.${createHmac("sha256", "test-only-secret-test-only-secret-32").update(h).digest("base64url")}`;
};
Object.assign(process.env, {
  NEXT_PUBLIC_SUPABASE_URL: "http://db.local",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: token("anon"),
  SUPABASE_SERVICE_ROLE_KEY: token("service_role"),
  TOKEN_KEY: Buffer.alloc(32).toString("base64"),
});
const need = createRequire(import.meta.url);
const only = need.resolve("server-only");
need.cache[only] = { id: only, filename: only, loaded: true, exports: {} } as NodeJS.Module;

// The database, failing as often as `flaky` says: half the time before it did the work, half the time after.
let flaky = 0;
const real = globalThis.fetch;
const blip = () => new Response('{"message":"blip"}', { status: 500, headers: { "content-type": "application/json" } });
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const url = new URL(String(u instanceof Request ? u.url : u));
  if (url.host !== "db.local") throw new Error(`No network in tests: ${url.host}`);
  if (!url.pathname.startsWith("/rest/v1/")) return new Response("{}", { headers: { "content-type": "application/json" } });
  const roll = Math.random();
  if (roll < flaky / 2) return blip();
  const res = await real(REST + url.pathname.slice(8) + url.search, i);
  if (roll < flaky) {
    await res.body?.cancel();
    return blip();
  }
  return res;
}) as typeof fetch;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- one bag for the modules, loaded after the env is set
let m: any;
const load = async () => ({
  ...(await import("../../src/lib/posts")),
  ...(await import("../../src/lib/publisher")),
  ...(await import("../../src/lib/channels")),
  runner: await import("../../src/lib/runner"),
  rescue: await import("../../src/lib/rescue"),
  credits: await import("../../src/lib/credits"),
  server: await import("../../src/lib/supabase/server"),
  guard: await import("../../src/lib/supabase/guard"),
  seal: (await import("../../src/lib/crypto")).seal,
  unpublish: await import("../../src/lib/unpublish"),
  campaigns: await import("../../src/lib/campaigns"),
  media: await import("../../src/lib/media"),
});
const db = () => m.server.adminClient();
const ok = <T>(r: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
};

const U = "11111111-1111-1111-1111-111111111111";
let ws = "";
let looks = ""; // a channel whose network can be asked what it has
let mute = ""; // one whose network can't
const log = console.error;

before(async () => {
  m = await load();
  m.setSaveRetryMs(0);
  m.setSettleMs(0);
  m.guard.setRetryWaits([0, 0]);
  console.error = () => {};
  console.log = () => {};
});
after(() => void (console.error = log));

const workspace = async (name: string) => {
  const w = ok<{ id: string }>(await db().from("workspaces").insert({ name, plan: "agency", timezone: "America/New_York", queue: [1, 2, 3, 4, 5].map((day) => ({ day, time: "09:00" })) }).select("id").single());
  return w.id;
};
const channel = async (w: string, network: string, account: string) => {
  const c = ok<{ id: string }>(await db().from("channels").insert({ workspace_id: w, network, account_id: account, name: account }).select("id").single());
  ok(await db().from("channel_secrets").insert({ channel_id: c.id, access_token: m.seal("t"), extra: {} }).select("channel_id"));
  return c.id;
};

/** The networks: what's public on them, and how often a request's answer is lost (half the time after posting it). */
const net = { live: [] as string[], lost: 0, die: false };
const provider = (network: string) => {
  const canLook = network === "linkedin" || network === "x";
  return {
    publish: async (_s: unknown, account: string, p: { text: string; sending?: (ref?: string) => Promise<void> }) => {
      await p.sending?.();
      const roll = Math.random();
      if (roll < net.lost / 2) throw new Error("The operation was aborted due to timeout");
      net.live.push(`${account}:${p.text}`);
      if (roll < net.lost) throw new Error("The operation was aborted due to timeout");
      return { id: `r${net.live.length}`, url: "https://example.com" };
    },
    ...(canLook ? { outcome: async (_s: unknown, account: string, p: { text: string }) => (net.live.includes(`${account}:${p.text}`) ? { id: "found" } : "none") } : {}),
  };
};
let told: string[] = [];
const store = () => ({ ...m.runner.supabaseStore, alert: async (_k: string, t: { id: string }) => void told.push(t.id), event: async () => {}, statsLater: async () => {} });

beforeEach(async () => {
  flaky = 0;
  Object.assign(net, { live: [], lost: 0 });
  told = [];
  // Nothing left from the test before: the 5-minute round would finish its posts in this one.
  ok(await db().from("jobs").delete().gt("id", 0).select("id"));
  ok(await db().from("workspaces").delete().neq("name", "").select("id"));
  ws = await workspace("one");
  looks = await channel(ws, "linkedin", `li-${ws}`);
  mute = await channel(ws, "facebook", `fb-${ws}`);
});

const to = (id: string, text: string | null = null) => ({ channelId: id, text, settings: {} });
const post = (text: string, o: object = {}) => m.savePost(ws, U, { text, mediaIds: [], targets: [to(looks)], publishAt: null, mode: "now", ...o }) as Promise<{ id: string; publishAt: string }>;
const tomorrow = () => new Date(Date.now() + 86400000).toISOString();
const due = async () => ok(await db().from("jobs").update({ run_after: new Date(Date.now() - 1000).toISOString(), locked_at: null }).is("done_at", null).select("id"));
const run = async () => {
  for (let i = 0; i < 400; i++) {
    try {
      if (!(await m.runDue(store(), provider, "w", 5))) return;
    } catch {
      // the runner's own loop catches it and comes round again
    }
  }
};
type Target = { id: string; status: string; unsure: boolean; sending: unknown; post_id: string; channel_id: string };
const targets = async (id: string) => ok<Target[]>(await db().from("post_targets").select("id, status, unsure, sending, post_id, channel_id").eq("post_id", id));
const status = async (id: string) => ok<{ status: string }>(await db().from("posts").select("status").eq("id", id).single()).status;
const jobs = async () => ok<{ id: number }[]>(await db().from("jobs").select("id").eq("kind", "publish").is("done_at", null)).length;

// STORM_RATE turns it up; 5% is what runs before every release.
const RATE = Number(process.env.STORM_RATE ?? 0.05);

test("300 posts with the database and the networks failing at random: none lost, doubled or stuck", async (t: TestContext) => {
  const ids: string[] = [];
  for (let i = 0; i < 300; i += 25) ids.push(...(await Promise.all(Array.from({ length: 25 }, (_, k) => post(`p${i + k}`, { targets: [to((i + k) % 2 ? mute : looks)] })))).map((p) => p.id));
  net.lost = RATE;
  for (let round = 0; round < (RATE > 0.1 ? 12 : 6); round++) {
    flaky = RATE;
    await run();
    flaky = 0;
    // The 5-minute round, then time passes.
    await m.rescue.rescuePosts(store());
    await due();
  }
  await run();
  const rows = (await Promise.all(Array.from({ length: 6 }, (_, i) => db().from("post_targets").select("id, status, unsure, posts(text, status)").in("post_id", ids.slice(i * 50, i * 50 + 50))))).flatMap((r) => ok<{ id: string; status: string; unsure: boolean; posts: { text: string; status: string } }[]>(r));
  assert.equal(rows.length, 300);
  const seen = new Map<string, number>();
  for (const l of net.live) seen.set(l.split(":")[1], (seen.get(l.split(":")[1]) ?? 0) + 1);
  assert.deepEqual([...seen].filter(([, n]) => n > 1), [], "sent twice");
  for (const r of rows) {
    if (r.status === "published") assert.ok(seen.has(r.posts.text), `${r.posts.text} says it's out and isn't`);
    else {
      // Not sure: only a network that can't be asked leaves that question (or one that couldn't be reached five times,
      // when far more fails than ever does). Failed: it gave up, so it must not be out.
      assert.equal(`${r.status} ${r.posts.status}`, "failed failed", r.posts.text);
      if (r.unsure) assert.ok(RATE > 0.05 || Number(r.posts.text.slice(1)) % 2, `${r.posts.text} could have been looked up`);
      else assert.ok(!seen.has(r.posts.text), `${r.posts.text} says it failed and is out`);
      assert.ok(told.includes(r.id), `nobody was told about ${r.posts.text}`);
    }
  }
  assert.equal(await jobs(), 0);
  t.diagnostic(`${rows.filter((r) => r.status === "published").length} out, ${rows.filter((r) => r.unsure).length} ask their owner, ${rows.filter((r) => r.status === "failed" && !r.unsure).length} failed`);
});

// A server that stops right after the network took the post: marked as sending, nothing saved after it.
const died = async (id: string, attempts = 1) => {
  const [t] = await targets(id);
  const [j] = ok<{ id: number }[]>(await db().rpc("claim_publish_jobs", { worker: "dead", n: 1, big: false }));
  assert.equal(ok(await db().rpc("begin_send", { tid: t.id, job: j.id })), true);
  await m.runner.supabaseStore.sending(t, { at: new Date(Date.now() - 600000).toISOString(), ref: null, part: 0 });
  ok(await db().from("jobs").update({ attempts, locked_at: new Date(Date.now() - 3600000).toISOString() }).eq("id", j.id).select("id"));
};

test("a server that dies mid-send: found on the network, or sent when it isn't there, once", async () => {
  const a = await post("took it");
  await died(a.id);
  net.live.push(`li-${ws}:took it`);
  await run();
  const b = await post("never got it");
  await died(b.id);
  await run();
  assert.deepEqual(net.live, [`li-${ws}:took it`, `li-${ws}:never got it`]);
  assert.deepEqual([await status(a.id), await status(b.id)], ["published", "published"]);
});

test("a server that dies on the last try: the 5-minute round takes it up", async () => {
  const a = await post("last try");
  await died(a.id, 99);
  await run();
  assert.equal(await status(a.id), "publishing");
  await m.rescue.rescuePosts(store());
  await due();
  await run();
  assert.equal(await status(a.id), "published");
  assert.equal(net.live.length, 1);
});

test("a network that can't be asked: never sent again until its owner says it isn't there", async () => {
  const mk = async (text: string) => {
    const p = await post(text, { targets: [to(mute)] });
    await died(p.id);
    await run();
    const [t] = await targets(p.id);
    assert.deepEqual([t.status, t.unsure, net.live.length], ["failed", true, 0]);
    await assert.rejects(m.retryPost(ws, U, p.id, null), /may already be out/);
    await assert.rejects(m.reschedulePost(ws, p.id, new Date(Date.now() + 86400000)), /may already be out/);
    return p.id;
  };
  const there = await mk("there");
  await m.answerUnsure(ws, there, mute, true);
  assert.equal(await status(there), "published");
  const not = await mk("not there");
  await m.answerUnsure(ws, not, mute, false);
  await m.retryPost(ws, U, not, [mute]);
  await run();
  assert.equal(await status(not), "published");
  assert.deepEqual(net.live, [`fb-${ws}:not there`]);
});

test("a post whose send went missing is queued again, and one that's a day late fails out loud", async () => {
  const a = await post("no job");
  ok(await db().from("jobs").delete().gt("id", 0).select("id"));
  await m.rescue.rescuePosts(store());
  await run();
  assert.equal(await status(a.id), "published");
  const b = await post("too late");
  ok(await db().from("jobs").delete().gt("id", 0).select("id"));
  ok(await db().from("posts").update({ publish_at: new Date(Date.now() - 2 * 86400000).toISOString() }).eq("id", b.id).select("id"));
  await m.rescue.rescuePosts(store());
  assert.equal(await status(b.id), "failed");
  assert.equal(told.length, 1);
});

test("what two people do at once happens once", async () => {
  for (let i = 0; i < 5; i++) {
    const a = await post(`approve${i}`, { mode: "schedule", publishAt: tomorrow() });
    ok(await db().from("posts").update({ status: "review" }).eq("id", a.id).select("id"));
    ok(await db().from("jobs").delete().gt("id", 0).select("id"));
    await Promise.allSettled([0, 1].map(() => m.approvePost(ws, a.id, { userId: U, name: "x", brandIds: null })));
    assert.equal(await jobs(), 1);
    const b = await post(`retry${i}`);
    ok(await db().from("jobs").delete().gt("id", 0).select("id"));
    ok(await db().from("post_targets").update({ status: "failed" }).eq("post_id", b.id).select("id"));
    ok(await db().from("posts").update({ status: "failed" }).eq("id", b.id).select("id"));
    await Promise.allSettled([0, 1].map(() => m.retryPost(ws, U, b.id, null)));
    assert.equal(await jobs(), 1);
    ok(await db().from("jobs").delete().gt("id", 0).select("id"));
  }
  const queued = await Promise.all(["q1", "q2", "q3"].map((x) => post(x, { mode: "queue" })));
  assert.equal(new Set(queued.map((x) => x.publishAt)).size, 3);
});

test("a post can't be changed or deleted while it's going out", async () => {
  const a = await post("going");
  const [t] = await targets(a.id);
  const [j] = ok<{ id: number }[]>(await db().rpc("claim_publish_jobs", { worker: "w", n: 1, big: false }));
  assert.equal(ok(await db().rpc("begin_send", { tid: t.id, job: j.id })), true);
  await assert.rejects(m.deletePost(ws, a.id), /going out right now/);
  await assert.rejects(post("changed", { id: a.id }), /already went out|going out right now/);
  // The other way round: deleted first, so the send has nothing to do.
  const b = await post("gone");
  const [tb] = await targets(b.id);
  await m.deletePost(ws, b.id);
  assert.equal((await db().rpc("begin_send", { tid: tb.id, job: null })).data, false);
});

test("a save is all or nothing", async () => {
  const a = await post("first", { mode: "schedule", publishAt: tomorrow() });
  const { error } = await db().rpc("save_post", { p: { workspace: ws, user: U, id: a.id, row: { brand_id: null, text: "second", media_ids: [], thread: [], campaign_id: null, status: "scheduled", publish_at: tomorrow(), submitted_by: null }, targets: [{ channel_id: "99999999-9999-9999-9999-999999999999", text: null, settings: {} }] } });
  assert.ok(error);
  assert.equal(ok<{ text: string }>(await db().from("posts").select("text").eq("id", a.id).single()).text, "first");
  assert.equal((await targets(a.id)).length, 1);
  assert.equal(await jobs(), 1);
});

test("the account limit holds when several connect at once", async () => {
  ok(await db().from("workspaces").update({ plan: "creator" }).eq("id", ws).select("id"));
  // Fill the plan up to its last free place, so only one of the three below can fit.
  const max = PLANS.creator.channels;
  const had = ok<unknown[]>(await db().from("channels").select("id").eq("workspace_id", ws)).length;
  const fill = Array.from({ length: max - 1 - had }, (_, i) => `fill${i}`);
  if (fill.length) await m.saveAccounts(ws, "bluesky", fill.map((a) => ({ accountId: a, name: a, accessToken: "x" })));
  const r = await Promise.allSettled(["a", "b", "c"].map((a) => m.saveAccounts(ws, "bluesky", [{ accountId: a, name: a, accessToken: "x" }])));
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(ok<unknown[]>(await db().from("channels").select("id").eq("workspace_id", ws)).length, max);
  if (fill.length) ok(await db().from("channels").delete().eq("workspace_id", ws).in("account_id", fill).select("id"));
});

// X's limits (xLimits.ts)

const xWorkspace = async (plan: string, credits = 0) => {
  ok(await db().from("workspaces").update({ plan, plan_status: "active" }).eq("id", ws).select("id"));
  if (credits) ok(await db().rpc("credit_grant", { ws, p_key: "topup:x", p_bucket: "bought", p_period: null, p_amount: credits, p_expires: new Date(Date.now() + 86400000 * 90).toISOString(), p_note: "test" }));
  return channel(ws, "x", `x-${ws}`);
};
const places = async () => ok<unknown[]>(await db().from("x_posts").select("part").eq("workspace_id", ws)).length;
/** Fills the month up to `left` free places, as posts that already went out. */
const fillMonth = async (max: number, left: number) => {
  const month = `${new Date().toISOString().slice(0, 7)}-01`;
  ok(await db().from("x_posts").insert(Array.from({ length: max - left }, () => ({ workspace_id: ws, target_id: crypto.randomUUID(), part: 0, month }))).select("part"));
};
const creditsLeft = async () => (await m.credits.creditsOf(ws)).left as number;
const charges = async () => ok<{ amount: number }[]>(await db().from("credit_entries").select("amount").eq("workspace_id", ws).eq("kind", "charge")).map((r) => r.amount);

test("X places: the last ones aren't handed out twice, a retry keeps its own, and other teams don't share them", async () => {
  await xWorkspace("creator");
  const take = async (w: string, tid: string, max = 5) => ok<boolean>(await db().rpc("x_take", { ws: w, tid, p_part: 0, p_max: max }));
  const ids = Array.from({ length: 12 }, () => crypto.randomUUID());
  const got = await Promise.all(ids.map((id) => take(ws, id)));
  assert.equal(got.filter(Boolean).length, 5);
  const mine = ids[got.indexOf(true)];
  assert.equal(await take(ws, mine), true, "a retry of a post that has a place");
  assert.equal(await places(), 5);
  assert.equal(await take(await workspace("two"), crypto.randomUUID()), true);
});

test("X posts: scheduling past the month's number is refused, waiting posts and thread parts count, and saving again doesn't count twice", async () => {
  const x = await xWorkspace("creator");
  await fillMonth(PLANS.creator.xPosts, 3);
  const one = await post("one", { targets: [to(x)] });
  // The one above waits and takes 1, so 2 are left.
  await assert.rejects(post("two", { targets: [to(x)], thread: [{ text: "b", mediaIds: [] }, { text: "c", mediaIds: [] }] }), /100 X posts a month\. This needs 3, and 2 are left/);
  await post("one again", { id: one.id, targets: [to(x)], thread: [{ text: "b", mediaIds: [] }, { text: "c", mediaIds: [] }] });
  await assert.rejects(post("three", { targets: [to(x)] }), /all taken/);
  await post("a draft is fine", { targets: [to(x)], mode: "draft" });
  await post("so is another network");
});

test("X posts: sending counts them, deleting one doesn't give its place back, and a full month fails cleanly", async () => {
  const x = await xWorkspace("creator");
  const one = await post("one", { targets: [to(x)] });
  await due();
  await run();
  assert.equal(await places(), 1);
  ok(await db().from("posts").delete().eq("id", one.id).select("id"));
  assert.equal(await places(), 1);
  // Room when it was scheduled, none when it goes out.
  await post("late", { targets: [to(x)] });
  await fillMonth(PLANS.creator.xPosts, 1);
  await due();
  await run();
  assert.equal(net.live.filter((l) => l.endsWith(":late")).length, 0);
  assert.equal(told.length, 1);
  assert.equal(ok<{ error: string }[]>(await db().from("post_targets").select("error").eq("workspace_id", ws).eq("status", "failed"))[0].error.includes("all taken"), true);
});

test("X links: 20 credits are charged once when it goes out, and scheduling one without them is refused", async () => {
  const x = await xWorkspace("creator", 45);
  await post("see https://example.com/a", { targets: [to(x)] });
  await post("see https://example.com/b", { targets: [to(x)] });
  // 45 credits, 40 of them spoken for by the posts that wait.
  await assert.rejects(post("see https://example.com/c", { targets: [to(x)] }), /needs 20 credits and 5 are left/);
  assert.equal(await creditsLeft(), 45, "nothing is taken before it goes out");
  await due();
  await run();
  assert.equal(net.live.length, 2);
  assert.deepEqual(await charges(), [-20, -20]);
  assert.equal(await creditsLeft(), 5);
});

test("X links: a post the network refuses gives its credits and its place back", async () => {
  const x = await xWorkspace("creator", 40);
  await post("see https://example.com/a", { targets: [to(x)] });
  await due();
  const { PostError } = await import("../../src/lib/providers/types");
  const no = () => ({
    publish: async (_s: unknown, _a: string, p: { sending?: () => Promise<void> }) => {
      await p.sending?.();
      throw new PostError("X says no");
    },
  });
  await m.runDue(store(), no, "w");
  assert.equal(await places(), 0);
  assert.deepEqual(await charges(), []);
  assert.equal(await creditsLeft(), 40);
});

test("X links: with answers lost half the time, every post goes out once and is charged once", async () => {
  const x = await xWorkspace("agency", 1000);
  const n = 12;
  for (let i = 0; i < n; i++) await post(`p${i} https://example.com/${i}`, { targets: [to(x)] });
  net.lost = 0.5;
  await due();
  await run();
  net.lost = 0;
  await run();
  const sent = new Set(net.live);
  assert.equal(net.live.length, sent.size, "one went out twice");
  const out = ok<unknown[]>(await db().from("post_targets").select("id").eq("workspace_id", ws).eq("status", "published")).length;
  assert.equal(out, sent.size);
  assert.deepEqual(await charges(), Array(out).fill(-20));
  assert.equal(await places(), out);
  assert.equal(await creditsLeft(), 1000 - 20 * out);
});

test("X for our own workspace: no monthly number and no credits for links, and nobody else gets that", async () => {
  const x = await xWorkspace("creator");
  await fillMonth(PLANS.creator.xPosts, 0);
  const other = await workspace("two");
  ok(await db().from("workspaces").update({ x_unmetered: true }).eq("id", ws).select("id"));
  await post("see https://example.com/a", { targets: [to(x)], thread: [{ text: "and https://example.com/b", mediaIds: [] }] });
  await due();
  await run();
  assert.equal(net.live.length, 2, "both parts of the thread");
  assert.equal(told.length, 0);
  assert.deepEqual(await charges(), []);
  assert.equal(await creditsLeft(), 0);
  assert.ok((await places()) > PLANS.creator.xPosts, "what X bills us for is still counted");
  // Everyone else: off from the start, and both limits hold.
  assert.equal(ok<{ x_unmetered: boolean }>(await db().from("workspaces").select("x_unmetered").eq("id", other).single()).x_unmetered, false);
  ok(await db().from("workspaces").update({ x_unmetered: false }).eq("id", ws).select("id"));
  await assert.rejects(post("plain", { targets: [to(x)] }), /all taken/);
  ok(await db().from("x_posts").delete().eq("workspace_id", ws).select("part"));
  await assert.rejects(post("see https://example.com/c", { targets: [to(x)] }), /needs 20 credits/);
});

test("X for our own workspace: signed-in people can't turn it on", async () => {
  const res = await real(`${REST}/workspaces?id=eq.${ws}`, { method: "PATCH", body: JSON.stringify({ x_unmetered: true }), headers: { "content-type": "application/json", authorization: `Bearer ${token("authenticated")}` } });
  assert.ok([401, 403].includes(res.status), String(res.status));
  assert.equal(ok<{ x_unmetered: boolean }>(await db().from("workspaces").select("x_unmetered").eq("id", ws).single()).x_unmetered, false);
});

test("X accounts: a plan holds its own number of them, and other networks still fit", async () => {
  await xWorkspace("creator");
  await assert.rejects(m.saveAccounts(ws, "x", [{ accountId: "second", name: "second", accessToken: "x" }]), /1 X account\./);
  await m.saveAccounts(ws, "bluesky", [{ accountId: "sky", name: "sky", accessToken: "x" }]);
});

test("a login that can be renewed once is renewed once", async () => {
  let good = "r0";
  let n = 0;
  const once = {
    refreshable: () => true,
    refresh: async (x: { refreshToken: string }) => {
      const mine = x.refreshToken;
      await new Promise((r) => setTimeout(r, 30));
      if (mine !== good) throw new Error("already used");
      good = `r${++n}`;
      return { accessToken: `a${n}`, refreshToken: good, expiresAt: new Date(Date.now() + 7200000) };
    },
  };
  ok(await db().from("channel_secrets").update({ refresh_token: m.seal("r0"), expires_at: new Date(Date.now() - 1000).toISOString() }).eq("channel_id", looks).select("channel_id"));
  const all = await Promise.all([0, 1, 2].map(() => m.freshSecret(looks, once, 60000)));
  assert.equal(n, 1);
  assert.deepEqual(all.map((s: { accessToken: string }) => s.accessToken), ["a1", "a1", "a1"]);
});

test("videos have their own line, and no job is handed out twice", async () => {
  ok(await db().from("jobs").insert(Array.from({ length: 20 }, (_, i) => ({ kind: "publish", payload: i % 4 ? {} : { heavy: true } }))).select("id"));
  const take = async (big: boolean) => ok<{ id: number }[]>(await db().rpc("claim_publish_jobs", { worker: "w", n: 10, big })).map((j) => j.id);
  const [a, b, c] = await Promise.all([take(false), take(false), take(true)]);
  assert.equal(new Set([...a, ...b]).size, 15);
  assert.equal(c.length, 5);
});

test("a list over 1,000 rows comes back whole", async () => {
  ok(await db().from("links").select("*").limit(1));
  ok(await db().from("channels").insert(Array.from({ length: 2300 }, (_, i) => ({ workspace_id: ws, network: "bluesky", account_id: `b${i}`, name: "b" }))).select("id").limit(1));
  const rows = ok<{ account_id: string }[]>(await db().from("channels").select("account_id").eq("workspace_id", ws).eq("network", "bluesky").order("id"));
  assert.equal(new Set(rows.map((r) => r.account_id)).size, 2300);
});

test("another customer reaches nothing, by any way in", async () => {
  const thief = await workspace("thief");
  const p = await post("private", { mode: "schedule", publishAt: tomorrow() });
  const file = ok<{ id: string }>(await db().from("media").insert({ workspace_id: ws, path: `${ws}/a.jpg`, name: "a.jpg", mime: "image/jpeg", size: 10 }).select("id").single()).id;
  const brand = ok<{ id: string }>(await db().from("brands").insert({ workspace_id: ws, name: "b", color: "green" }).select("id").single()).id;
  const save = (o: object) => m.savePost(thief, U, { text: "hi", mediaIds: [], targets: [], publishAt: null, mode: "draft", ...o });
  assert.equal(await m.getPost(thief, p.id), null);
  const ways: Record<string, () => Promise<unknown>> = {
    edit: () => save({ id: p.id }),
    "their channel": () => save({ targets: [to(looks)], mode: "now" }),
    "their file": () => save({ mediaIds: [file] }),
    move: () => m.reschedulePost(thief, p.id, new Date(Date.now() + 1e8)),
    copy: () => m.duplicatePost(thief, U, p.id),
    approve: () => m.approvePost(thief, p.id, { userId: U, name: "x", brandIds: null }),
    retry: () => m.retryPost(thief, U, p.id, null),
    answer: () => m.answerUnsure(thief, p.id, looks, true),
    unpublish: () => m.unpublish.unpublishPost(thief, p.id, "all", { role: "owner", brandIds: null }),
    campaign: () => m.campaigns.createCampaign(thief, U, { name: "x", brandId: brand }),
    files: () => m.media.mediaFiles(thief, [file]),
  };
  for (const [name, go] of Object.entries(ways)) await assert.rejects(go, undefined, name);
  await m.deletePost(thief, p.id).catch(() => 0);
  await m.media.deleteMedia(thief, file).catch(() => 0);
  assert.equal(await status(p.id), "scheduled");
  assert.equal(await jobs(), 1);
  assert.equal(ok<unknown[]>(await db().from("media").select("id").eq("id", file)).length, 1);
});

test("a query that forgets whose data it wants finds, changes and deletes only the signed-in customer's", async () => {
  const { createClient } = await import("@supabase/supabase-js");
  await post("private", { mode: "schedule", publishAt: tomorrow() });
  const thief = await workspace("thief");
  const as = createClient("http://db.local", token("service_role"), { auth: { persistSession: false }, global: { fetch: m.guard.guardedFetch((u: string, i: RequestInit) => fetch(u, i), () => thief) } });
  for (const table of m.guard.OWNED as Set<string>) assert.deepEqual(ok<unknown[]>(await as.from(table).select("*")), [], table);
  assert.deepEqual(ok(await as.from("posts").update({ text: "hacked" }).neq("text", "").select("id")), []);
  assert.deepEqual(ok(await as.from("channels").delete().neq("name", "").select("id")), []);
  assert.equal(ok<unknown[]>(await db().from("channels").select("id").eq("workspace_id", ws)).length, 2);
});

test("every table with a customer's data is guarded, or is on this list for a reason", async () => {
  const sql = readFileSync(new URL("../../supabase/migrations/062_reliable.sql", import.meta.url), "utf8");
  // Read across workspaces on purpose, or only ever through queries that name their workspace.
  const known = new Set("oauth_states alerts invites credit_entries oauth_grants oauth_codes audit_events data_exports nurture_log channel_lost partner_connects members".split(" "));
  const tables = await real(REST + "/", { headers: { authorization: `Bearer ${token("service_role")}` } }).then((r) => r.json() as Promise<{ definitions: Record<string, { properties?: Record<string, unknown> }> }>);
  const loose = Object.entries(tables.definitions).filter(([name, d]) => d.properties?.workspace_id && !m.guard.OWNED.has(name) && !known.has(name)).map(([name]) => name);
  assert.deepEqual(loose, [], "new tables: add them to OWNED in src/lib/supabase/guard.ts");
  assert.match(sql, /schema_version/);
});

test("the public key can't reach the new functions, only ask how new the database is", async () => {
  const anon = (fn: string, body: object) => real(`${REST}/rpc/${fn}`, { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", authorization: `Bearer ${token("anon")}` } });
  assert.equal((await anon("schema_version", {})).status, 200);
  for (const [fn, body] of Object.entries({ save_post: { p: {} }, delete_post: { ws, pid: ws }, rescue_posts: {}, claim_publish_jobs: { worker: "x", n: 1, big: false }, answer_unsure: { ws, pid: ws, cid: ws, there: true }, x_take: { ws, tid: ws, p_part: 0, p_max: 1 }, save_channels: { ws, net: "x", accounts: [], brand: null, cap: null }, settle_post: { pid: ws } })) assert.ok([401, 403, 404].includes((await anon(fn, body)).status), fn);
});

test("X Premium: the API gives the account's own limit, the same one saving checks", async () => {
  const { toChannel } = await import("../../src/lib/api/ops");
  const { listChannels } = await import("../../src/lib/channels");
  const x = await channel(ws, "x", `x-${ws}`);
  const limit = async () => toChannel((await listChannels(ws)).find((c) => c.id === x)!).character_limit;
  assert.equal(await limit(), 280);
  ok(await db().from("channels").update({ text_limit: 25000 }).eq("id", x).select("id"));
  assert.equal(await limit(), 25000);
  const long = { targets: [to(x)], mode: "schedule", publishAt: tomorrow() };
  assert.ok((await post("a".repeat(25000), long)).id);
  await assert.rejects(post("a".repeat(25001), long), /up to 25,000 characters/);
});
