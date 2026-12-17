// Notifications (list_notifications, GET /api/v1/notifications). The list is merged from where each event already
// lives, so the rules are pure. They prove: limit, cursor and types are checked, rows become events with the reason,
// link and who decided, a page is newest first with no event twice, and walking the pages with next_cursor gives
// every event exactly once, in order, even when many share the same time.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "../src/lib/api/input";
import {
  MAX_NOTIFICATIONS,
  decodeCursor,
  encodeCursor,
  fromDecision,
  fromReconnect,
  fromReview,
  fromTarget,
  inScope,
  mergePage,
  notificationQuery,
  preview,
  type ApiNotification,
  type Cursor,
} from "../src/lib/api/notifications";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const throwsBad = (fn: () => unknown, re: RegExp) => assert.throws(fn, (e: unknown) => e instanceof ApiError && e.status === 400 && re.test(e.message));

test("limit, cursor and types are checked", () => {
  assert.deepEqual(notificationQuery({}), { limit: 50, cursor: null, types: null });
  assert.equal(notificationQuery({ limit: "100" }).limit, MAX_NOTIFICATIONS);
  assert.equal(notificationQuery({ limit: 1 }).limit, 1);
  for (const limit of [0, 101, "ten", 1.5, -3]) throwsBad(() => notificationQuery({ limit }), /limit must be a whole number from 1 to 100/);
  const c = encodeCursor({ at: "2030-01-02T09:00:00.000Z", id: `failed:${A}` });
  assert.deepEqual(notificationQuery({ cursor: c }).cursor, { at: "2030-01-02T09:00:00.000Z", id: `failed:${A}` });
  for (const cursor of ["nope", encodeCursor({ at: "yesterday", id: "x" }), Buffer.from("2030-01-01T00:00:00Z|").toString("base64url"), 5, "x".repeat(500)]) throwsBad(() => notificationQuery({ cursor }), /cursor must be a next_cursor/);
  assert.deepEqual(notificationQuery({ types: "post.failed, channel.reconnect,post.failed" }).types, ["post.failed", "channel.reconnect"]);
  assert.deepEqual(notificationQuery({ types: ["post.approved"] }).types, ["post.approved"]);
  throwsBad(() => notificationQuery({ types: ["post.deleted"] }), /Unknown type "post.deleted"/);
  throwsBad(() => notificationQuery({ types: [] }), /types must be a list/);
  throwsBad(() => notificationQuery({ types: 7 }), /types must be a list/);
});

test("a cursor comes back as it went out", () => {
  const c: Cursor = { at: "2030-01-02T09:00:00.123Z", id: "published:x|y" };
  assert.deepEqual(decodeCursor(encodeCursor(c)), c);
});

test("rows become events with the link, the reason and who decided", () => {
  const post = { id: A, brand_id: B, text: "  Launch\nday is here  " };
  const ch = { name: "Acme on X", network: "x" };
  const out = fromTarget("post.published", { id: "t1", channel_id: A, url: "https://x.com/a/1", error: null, published_at: "2030-01-02T09:00:00Z", posts: [post], channels: ch })!;
  assert.deepEqual(out, { id: "published:t1", type: "post.published", at: "2030-01-02T09:00:00Z", brand_id: B, post_id: A, channel_id: A, channel_name: "Acme on X", network: "x", text: "Launch day is here", url: "https://x.com/a/1", reason: null, by: null, resolved_at: null });
  const failed = fromTarget("post.failed", { id: "t2", channel_id: A, url: null, error: "Video too long", failed_at: "2030-01-02T09:01:00Z", posts: post, channels: [ch] })!;
  assert.equal(failed.reason, "Video too long");
  assert.equal(failed.id, "failed:t2");
  assert.equal(fromTarget("post.failed", { id: "t3", channel_id: A, failed_at: null, posts: post, channels: ch }), null);
  assert.equal(fromTarget("post.published", { id: "t4", channel_id: A, published_at: "2030-01-02T09:00:00Z", posts: [], channels: ch }), null);
  assert.deepEqual(fromReview({ id: A, brand_id: null, text: "", updated_at: "2030-01-01T00:00:00Z" }), { id: `review:${A}`, type: "post.in_review", at: "2030-01-01T00:00:00Z", brand_id: null, post_id: A, channel_id: null, channel_name: null, network: null, text: null, url: null, reason: null, by: null, resolved_at: null });
  const rejected = fromDecision({ id: 9, kind: "rejected", author_name: "Dana", body: " Fix the date ", created_at: "2030-01-03T00:00:00Z", posts: post })!;
  assert.deepEqual([rejected.type, rejected.reason, rejected.by, rejected.id], ["post.rejected", "Fix the date", "Dana", "rejected:9"]);
  const approved = fromDecision({ id: 10, kind: "approved", author_name: "", body: "", created_at: "2030-01-03T00:00:00Z", posts: post })!;
  assert.deepEqual([approved.type, approved.reason, approved.by], ["post.approved", null, null]);
  const open = fromReconnect({ id: "L1", channel_id: A, brand_id: B, lost_at: "2030-01-04T00:00:00Z", resolved_at: null, channels: { name: "Page", network: "facebook" } });
  assert.deepEqual([open.id, open.at, open.channel_id, open.channel_name, open.network, open.resolved_at], ["reconnect:L1", "2030-01-04T00:00:00Z", A, "Page", "facebook", null]);
  assert.equal(preview("x".repeat(500))!.length, 140);
  assert.equal(preview(" \n "), null);
});

test("a fixed disconnect stays in the list with its fix time", () => {
  const fixed = fromReconnect({ id: "L2", channel_id: A, brand_id: B, lost_at: "2030-01-04T00:00:00Z", resolved_at: "2030-01-05T00:00:00Z", channels: [{ name: "Page", network: "facebook" }] });
  assert.equal(fixed.id, "reconnect:L2");
  assert.equal(fixed.resolved_at, "2030-01-05T00:00:00Z");
  assert.equal(fixed.channel_name, "Page");
});

test("only the key\'s brands: an event of no brand only when every brand is allowed", () => {
  assert.equal(inScope({ brand_id: A }, null), true);
  assert.equal(inScope({ brand_id: null }, null), true);
  assert.equal(inScope({ brand_id: A }, [A]), true);
  assert.equal(inScope({ brand_id: B }, [A]), false);
  assert.equal(inScope({ brand_id: null }, [A]), false);
});

const ev = (id: string, at: string, type: ApiNotification["type"] = "post.published"): ApiNotification => ({ id, type, at, brand_id: null, post_id: null, channel_id: null, channel_name: null, network: null, text: null, url: null, reason: null, by: null, resolved_at: null });

test("a page is newest first, with no event twice and nothing past the cursor", () => {
  const page = mergePage(
    [
      [ev("published:1", "2030-01-01T10:00:00Z"), ev("published:2", "2030-01-01T08:00:00+00:00")],
      [ev("failed:1", "2030-01-01T09:00:00Z", "post.failed"), ev("published:1", "2030-01-01T10:00:00Z")],
      [ev("reconnect:1", "2030-01-01T11:00:00Z", "channel.reconnect"), ev("bad", "not a time")],
    ],
    3,
    null,
  );
  assert.deepEqual(page.notifications.map((n) => n.id), ["reconnect:1", "published:1", "failed:1"]);
  assert.equal(page.notifications[0].at, "2030-01-01T11:00:00.000Z");
  assert.ok(page.next_cursor);
  const next = mergePage([[ev("published:1", "2030-01-01T10:00:00Z"), ev("published:2", "2030-01-01T08:00:00Z")], [ev("failed:1", "2030-01-01T09:00:00Z")]], 3, decodeCursor(page.next_cursor!));
  assert.deepEqual(next.notifications.map((n) => n.id), ["published:2"]);
  assert.equal(next.next_cursor, null);
  assert.deepEqual(mergePage([], 10, null), { notifications: [], next_cursor: null });
});

test("walking every page with next_cursor gives each event once, in order, even when many share a time", () => {
  let seed = 11;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const kinds = ["published", "failed", "review", "approved", "reconnect"];
  for (let round = 0; round < 30; round++) {
    // Five sources; times on a coarse grid so many events tie.
    const sources = kinds.map((k) =>
      Array.from({ length: Math.floor(rand() * 40) }, (_, i) => ev(`${k}:${round}-${i}`, new Date(Date.UTC(2030, 0, 1) + Math.floor(rand() * 20) * 60000).toISOString())).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
    );
    const total = sources.reduce((s, x) => s + x.length, 0);
    const limit = 1 + Math.floor(rand() * 15);
    // A source as the database reads it: up to the cursor's time, newest first, limit + 50 rows.
    const read = (cursor: Cursor | null) => sources.map((s) => s.filter((n) => !cursor || Date.parse(n.at) <= Date.parse(cursor.at)).slice(0, limit + 50));
    const seen: ApiNotification[] = [];
    let cursor: Cursor | null = null;
    for (let pages = 0; pages < 1000; pages++) {
      const page = mergePage(read(cursor), limit, cursor);
      assert.ok(page.notifications.length <= limit);
      seen.push(...page.notifications);
      if (!page.next_cursor) break;
      cursor = decodeCursor(page.next_cursor);
    }
    assert.equal(seen.length, total);
    assert.equal(new Set(seen.map((n) => n.id)).size, total);
    for (let i = 1; i < seen.length; i++) assert.ok(Date.parse(seen[i - 1].at) >= Date.parse(seen[i].at));
  }
});
