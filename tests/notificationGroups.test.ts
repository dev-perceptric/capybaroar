// The bell's grouping rules (pure). They prove: many failures with one cause are one group and count once, a reason
// that differs only by "(retrying)" or a post id groups together while two board names stay apart, a fixed
// disconnect stays visible but is not unread, and the seen time decides what is read.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ApiNotification } from "../src/lib/api/notifications";
import { BELL_DAYS, BELL_OTHER_EVENTS, mergeBellReads, RETRY_MAX, bellScope, bellTypes, groupEvents, reasonKey, recentEvents, retryIds, seenTime, unreadCount } from "../src/lib/notificationGroups";

const CH = "11111111-1111-4111-8111-111111111111";
const CH2 = "22222222-2222-4222-8222-222222222222";
const BOARD = `Pinterest board "Y2K Outfits" wasn't found`;

const ev = (o: Partial<ApiNotification> & Pick<ApiNotification, "id" | "type" | "at">): ApiNotification => ({
  brand_id: null, post_id: null, channel_id: null, channel_name: null, network: null, text: null, url: null, reason: null, by: null, resolved_at: null, ...o,
});
const failed = (n: number, o: Partial<ApiNotification> = {}) =>
  ev({ id: `failed:t${n}`, type: "post.failed", at: new Date(Date.UTC(2030, 0, 1, 0, n)).toISOString(), post_id: `post-${n}`, channel_id: CH, channel_name: "Pins", network: "pinterest", reason: BOARD, ...o });

test("72 failures with one channel and one reason are one group of 72 and count as 1", () => {
  const events = Array.from({ length: 72 }, (_, i) => failed(i + 1));
  const groups = groupEvents(events, null);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].count, 72);
  assert.equal(groups[0].post_ids.length, 72);
  assert.equal(groups[0].unread, true);
  assert.equal(groups[0].key, `failed|${CH}|${reasonKey(BOARD)}`);
  assert.deepEqual(groups[0].action, { kind: "retry", postIds: groups[0].post_ids, channelId: CH });
  assert.equal(unreadCount(groups), 1);
});

test("two board names on the same channel are two groups", () => {
  const groups = groupEvents([failed(1), failed(2, { reason: `Pinterest board "Summer" wasn't found` })], null);
  assert.equal(groups.length, 2);
  assert.equal(unreadCount(groups), 2);
  assert.equal(groupEvents([failed(1), failed(2, { channel_id: CH2 })], null).length, 2);
});

test("a reason with (retrying) groups with the same reason without it", () => {
  assert.equal(reasonKey(`  Rate limited (retrying) `), "rate limited");
  assert.equal(reasonKey("Post 123456789 failed"), "post # failed");
  assert.equal(reasonKey("Code 12345 failed"), "code 12345 failed");
  assert.equal(reasonKey(null), "");
  assert.notEqual(reasonKey(`board "A"`), reasonKey(`board "B"`));
  const groups = groupEvents([failed(1, { reason: "Rate limited (retrying)" }), failed(2, { reason: "Rate limited" })], null);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].count, 2);
});

test("a fixed disconnect is shown, not unread, and has no action", () => {
  const open = ev({ id: "reconnect:a", type: "channel.reconnect", at: "2030-01-01T00:00:00.000Z", channel_id: CH });
  const fixed = ev({ id: "reconnect:b", type: "channel.reconnect", at: "2030-01-02T00:00:00.000Z", channel_id: CH, resolved_at: "2030-01-03T00:00:00.000Z" });
  const groups = groupEvents([open, fixed], null);
  assert.equal(groups.length, 2);
  const f = groups.find((g) => g.key === "reconnect|reconnect:b")!;
  const o = groups.find((g) => g.key === "reconnect|reconnect:a")!;
  assert.deepEqual([f.resolved, f.unread, f.action], [true, false, null]);
  assert.deepEqual([o.resolved, o.unread, o.action], [false, true, { kind: "reconnect" }]);
  assert.equal(unreadCount(groups), 1);
});

test("published events never count as unread", () => {
  const p = ev({ id: "published:1", type: "post.published", at: "2030-01-01T00:00:00.000Z", url: "https://x.com/a/1" });
  const q = ev({ id: "published:2", type: "post.published", at: "2030-01-01T00:01:00.000Z" });
  const groups = groupEvents([p, q], null);
  assert.equal(groups.length, 2);
  assert.equal(unreadCount(groups), 0);
  assert.deepEqual(groups.find((g) => g.key === "published:1")!.action, { kind: "link", url: "https://x.com/a/1" });
  assert.equal(groups.find((g) => g.key === "published:2")!.action, null);
});

test("review, rejection and approval open the post; only the first two are unread", () => {
  const mk = (id: string, type: ApiNotification["type"]) => ev({ id, type, at: "2030-01-01T00:00:00.000Z", post_id: "p1" });
  const groups = groupEvents([mk("review:p1", "post.in_review"), mk("rejected:1", "post.rejected"), mk("approved:1", "post.approved")], null);
  assert.equal(unreadCount(groups), 2);
  for (const g of groups) assert.deepEqual(g.action, { kind: "open", postId: "p1" });
  assert.equal(groups.find((g) => g.type === "post.approved")!.unread, false);
});

test("events at or before the seen time are read", () => {
  const seen = "2030-01-01T00:05:00.000Z";
  const at = (m: number) => ev({ id: `review:${m}`, type: "post.in_review", at: `2030-01-01T00:0${m}:00.000Z`, post_id: `p${m}` });
  const groups = groupEvents([at(4), at(5), at(6)], seen);
  assert.deepEqual(groups.map((g) => g.unread), [true, false, false]);
  // compared as times, not text: the same instant written with an offset is still read
  const same = groupEvents([ev({ id: "review:z", type: "post.in_review", at: "2030-01-01T01:05:00.000+01:00", post_id: "p" })], seen);
  assert.equal(same[0].unread, false);
  assert.equal(unreadCount(groupEvents([at(4)], null)), 1);
});

test("groups are newest first, keep post ids once each, and carry the newest event's brand", () => {
  const events = [failed(1, { brand_id: "brand-old" }), failed(2), failed(4, { post_id: "post-1", brand_id: "brand-new" }), failed(3, { channel_id: CH2 }), ev({ id: "review:x", type: "post.in_review", at: "2031-01-01T00:00:00.000Z", post_id: "px" })];
  const groups = groupEvents(events, null);
  assert.equal(groups[0].key, "review:x");
  const times = groups.map((g) => Date.parse(g.at));
  assert.deepEqual(times, [...times].sort((a, b) => b - a));
  const g = groups.find((x) => x.channel_id === CH)!;
  assert.equal(g.count, 3);
  assert.deepEqual(g.post_ids, ["post-1", "post-2"]);
  assert.equal(g.at, failed(4).at);
  assert.equal(g.brand_id, "brand-new");
  assert.equal(groups[0].brand_id, null);
});

test("a client's bell asks only for approval events", () => {
  assert.deepEqual(bellTypes("client"), ["post.in_review", "post.approved", "post.rejected"]);
  assert.equal(bellTypes("owner"), null);
});

test("the bell reads every brand the person may see, whichever brand is picked", () => {
  // Seen time is one per person per workspace, so the bell can't follow the switcher: marking brand A read would
  // also mark brand B's events read without the person ever seeing them.
  const editor = { brandIds: ["brand-a", "brand-b"], scope: ["brand-a"], brand: { id: "brand-a" } };
  assert.deepEqual(bellScope(editor), ["brand-a", "brand-b"]);
  assert.deepEqual(bellScope({ ...editor, scope: ["brand-b"], brand: { id: "brand-b" } }), ["brand-a", "brand-b"]);
  assert.equal(bellScope({ brandIds: null, scope: ["brand-a"], brand: { id: "brand-a" } }), null);
});

test("the bell ignores events older than 30 days", () => {
  const now = Date.UTC(2030, 1, 1);
  const day = 24 * 60 * 60 * 1000;
  const at = (ms: number) => new Date(ms).toISOString();
  const events = [failed(1, { id: "new", at: at(now - day) }), failed(2, { id: "edge", at: at(now - BELL_DAYS * day) }), failed(3, { id: "old", at: at(now - BELL_DAYS * day - 1) })];
  assert.deepEqual(recentEvents(events, now).map((e) => e.id), ["new", "edge"]);
});

test("one Retry sends each post once, in order, at most 100", () => {
  assert.equal(RETRY_MAX, 100);
  assert.deepEqual(retryIds(["b", "a", "b", "c", "a"]), ["b", "a", "c"]);
  const many = Array.from({ length: 150 }, (_, i) => `post-${i}`);
  assert.deepEqual(retryIds([...many, ...many]), many.slice(0, 100));
  assert.deepEqual(retryIds(["a", 7, null, "b"] as unknown as string[]), ["a", "b"]);
  assert.throws(() => retryIds("a" as unknown as string[]));
});

test("a seen time must be a date and not ahead of the server by more than a minute", () => {
  const now = Date.UTC(2030, 0, 1, 12);
  assert.equal(seenTime("2030-01-01T11:00:00.000Z", now), "2030-01-01T11:00:00.000Z");
  assert.equal(seenTime("2030-01-01T12:00:59+00:00", now), "2030-01-01T12:00:59.000Z");
  assert.throws(() => seenTime("2030-01-01T12:01:01Z", now));
  assert.throws(() => seenTime("yesterday", now));
  assert.throws(() => seenTime("", now));
  assert.throws(() => seenTime(12 as unknown as string, now));
});

test("250 published events do not hide one older failure", () => {
  const published = Array.from({ length: 250 }, (_, i) =>
    ev({ id: `pub:${i}`, type: "post.published", at: new Date(Date.UTC(2030, 0, 2, 0, i)).toISOString(), url: "https://example.com" }),
  );
  const older = failed(1);
  // The bell reads attention events and published ones separately; only the newest few published ones come back.
  const merged = mergeBellReads([older], published.slice(-BELL_OTHER_EVENTS).reverse());
  assert.equal(merged.length, BELL_OTHER_EVENTS + 1);
  assert.equal(merged[0].id, "pub:249");
  assert.equal(merged.at(-1)?.id, older.id);
  assert.equal(unreadCount(groupEvents(merged, null)), 1);
  assert.equal(mergeBellReads([older], [older]).length, 1);
});
