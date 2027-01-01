// The iPhone app's own rules (apps/mobile/src/lib/rules.ts): what Today shows, times, Undo, alert taps and new posts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as r from "../apps/mobile/src/lib/rules";
import { CLIENT_ID, CONNECTED, REDIRECT } from "../apps/mobile/src/lib/config";
import type { Channel, Post } from "../apps/mobile/src/lib/types";
import { PHONE_CLIENT, PHONE_OLD_REDIRECT, PHONE_REDIRECT } from "../src/lib/oauth/rules";
import { PHONE_CONNECTED } from "../src/lib/oauthState";
import { ALERTS as SERVER_ALERTS } from "../src/lib/mobile/alertRules";
import { ALERTS } from "../apps/mobile/src/lib/types";
import { postFields } from "../src/lib/api/input";

const A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const post = (o: Partial<Post>): Post => ({ id: "p", status: "scheduled", text: "Hi", publish_at: null, brand_id: "b1", brand_name: "Birch", web_only: false, thread: [], channels: [], media: [], ...o });
const channel = (o: Partial<Channel>): Channel => ({ id: A, network: "instagram", network_name: "Instagram", name: "Birch", status: "active", brand_id: "b1", character_limit: 10, needs_media: false, settings: [], ...o });

test("the app and the server agree on who the app is", () => {
  assert.deepEqual([CLIENT_ID, REDIRECT, [...ALERTS]], [PHONE_CLIENT, PHONE_REDIRECT, [...SERVER_ALERTS]]);
  const app = JSON.parse(readFileSync(new URL("../apps/mobile/app.json", import.meta.url), "utf8")).expo;
  assert.equal(app.ios.bundleIdentifier, "com.capybaroar.app");
  assert.ok(app.ios.associatedDomains.includes(`applinks:${new URL(PHONE_OLD_REDIRECT).host}`));
  assert.ok(PHONE_REDIRECT.startsWith(`${app.scheme}://`), "the sign-in window hands this address to the app");
});

test("days and times follow the workspace's time zone", () => {
  const now = new Date("2027-01-08T03:00:00Z"); // Still Thursday evening in New York.
  const ny = "America/New_York";
  assert.equal(r.dayKey(now, ny), "2027-01-07");
  assert.equal(r.when("2027-01-08T03:30:00Z", ny, now), "Today, 10:30\u00a0PM");
  assert.equal(r.when("2027-01-08T15:00:00Z", ny, now), "Tomorrow, 10:00\u00a0AM");
  assert.equal(r.when("2027-01-12T15:00:00Z", ny, now), "Tue, Jan 12, 10:00\u00a0AM");
  assert.deepEqual(r.weekOf("2027-01-10"), ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09", "2027-01-10"]);
  assert.equal(r.addDays("2027-03-14", 1), "2027-03-15", "the clock change doesn't skip a day");
  assert.equal(r.ago("2027-01-08T02:59:00Z", now.getTime()), "1 minute ago");
});

test("Today counts kinds of things, for the picked brand and the person's role", () => {
  const now = new Date("2027-01-07T12:00:00Z");
  const a = {
    approvals: [post({ id: "1", status: "review" }), post({ id: "2", status: "review", brand_id: "b2" })],
    posts: [post({ id: "3", status: "failed" }), post({ id: "4", publish_at: "2027-01-07T18:00:00Z" }), post({ id: "5", publish_at: "2027-01-07T13:00:00Z" }), post({ id: "6", publish_at: "2027-01-07T11:00:00Z" })],
    channels: [channel({}), channel({ id: B, brand_id: "b2", status: "reconnect" })],
    inbox: { open_count: 6, threads: [{ channel_id: A, thread_id: "t", count: 2, open_count: 2, last: {} as never }] },
    canApprove: true, team: true, brand: null, now,
  };
  const all = r.today(a);
  assert.deepEqual([all.needs, all.approve.length, all.messages, all.next.map((p) => p.id)], [4, 2, 6, ["5", "4"]]);
  const one = r.today({ ...a, brand: "b1" });
  assert.deepEqual([one.needs, one.approve.length, one.reconnect.length, one.messages], [3, 1, 0, 2]);
  assert.equal(r.today({ ...a, canApprove: false }).approve.length, 0);
  assert.equal(r.today({ ...a, team: false }).failed.length, 0, "a client can't fix a failed post");
  assert.deepEqual(r.alertsFor({ role: "client", can_approve: true }), ["post.in_review"]);
  assert.ok(!r.alertsFor({ role: "editor", can_approve: false }).includes("post.in_review"));
});

test("an approval waits, can be undone, and is sent once", async () => {
  const sent: string[] = [];
  const h = new r.Hold(20);
  h.start("1", () => sent.push("1"));
  assert.equal(h.undo("1"), true);
  await new Promise((ok) => setTimeout(ok, 40));
  assert.deepEqual(sent, []);
  h.start("2", () => sent.push("2"));
  h.start("3", () => sent.push("3"));
  assert.deepEqual(sent, ["2"], "the next approval sends the one before");
  assert.equal(h.undo("2"), false, "too late for that one");
  await new Promise((ok) => setTimeout(ok, 40));
  h.flush();
  assert.deepEqual(sent, ["2", "3"]);
  assert.equal(r.HOLD_MS, 5000);
});

test("a tapped alert opens its screen, and never another workspace's post", () => {
  const go = (d: object) => r.alertRoute({ workspace_id: "w", ...d }, "w");
  assert.equal(go({ type: "post.in_review", post_id: A }), "/review");
  assert.equal(go({ type: "post.failed", post_id: A }), `/post/${A}`);
  assert.equal(go({ type: "post.failed", post_id: "../new" }), "/");
  assert.equal(go({ type: "channel.reconnect" }), "/");
  assert.equal(go({ type: "post.failed", post_id: A, workspace_id: "other" }), "/");
  assert.equal(r.alertRoute(null, "w"), "/");
});

test("sign-in only takes the answer to its own question", () => {
  const u = (q: string, base = REDIRECT) => r.codeFrom(`${base}?${q}`, REDIRECT, "s1");
  assert.deepEqual(u("code=c&state=s1"), { code: "c" });
  assert.ok("error" in u("code=c&state=other") && "error" in u("code=c&state=s1", "https://evil.example/app/signed-in") && "error" in u("code=c&state=s1", `${REDIRECT}.evil`));
  assert.deepEqual(u("error=access_denied&state=s1"), { error: "" }, "cancelling isn't an error to show");
});

test("a new post says what's missing, and sends what the API takes", () => {
  const now = new Date("2027-01-07T12:00:00Z");
  const at = new Date("2027-01-08T12:00:00Z");
  const f: r.PostForm = { text: "Hello", media: [], channels: [channel({})], custom: {}, settings: {}, mode: "schedule", at };
  assert.equal(r.problem(f, now), null);
  assert.equal(r.problem({ ...f, channels: [] }, now), "Pick at least one account");
  assert.equal(r.problem({ ...f, text: " " }, now), "Write something or add a photo");
  assert.equal(r.problem({ ...f, media: [{ id: null }] }, now), "Your file is still uploading");
  assert.equal(r.problem({ ...f, text: "Hello there" }, now), "Birch (Instagram) is 1 letter too long");
  assert.equal(r.problem({ ...f, text: "Hello there", custom: { [A]: "Short" } }, now), null, "its own words fit");
  assert.equal(r.problem({ ...f, text: "Hello there", custom: { [A]: " " } }, now), "Birch (Instagram) is 1 letter too long");
  assert.equal(r.problem({ ...f, channels: [channel({ needs_media: true })] }, now), "Instagram needs a photo or video");
  assert.equal(r.problem({ ...f, at: now }, now), "Pick a time that’s still ahead");
  assert.equal(r.problem({ ...f, at: now, mode: "queue" }, now), null);
  const pin = channel({ network_name: "Pinterest", settings: [{ key: "board", label: "Board", kind: "text", required: true }, { key: "x", label: "X", kind: "text", required: true, only_when: { key: "board", value: "B" } }] });
  assert.equal(r.problem({ ...f, channels: [pin] }, now), "Pinterest needs: Board");
  assert.equal(r.problem({ ...f, channels: [pin], settings: { [A]: { board: "Cups" } } }, now), null);
  assert.equal(r.problem({ ...f, channels: [pin], mode: "draft" }, now), null);

  const body = r.toBody({ ...f, media: [{ id: B }], custom: { [A]: "Mine", [B]: "not picked" }, settings: { [B]: { board: "x" } } });
  assert.deepEqual(body, { text: "Hello", channel_ids: [A], media_ids: [B], mode: "schedule", publish_at: at.toISOString(), channel_text: { [A]: "Mine" } });
  for (const mode of ["schedule", "queue", "draft"] as const) assert.doesNotThrow(() => postFields(r.toBody({ ...f, mode }), false), mode);
  assert.equal(r.nextHour(new Date("2027-01-07T12:40:00Z")).toISOString(), "2027-01-07T14:00:00.000Z");
});

test("short times and day titles", () => {
  const now = Date.parse("2027-01-08T12:00:00Z");
  assert.deepEqual(["2027-01-08T12:00:00Z", "2027-01-08T11:48:00Z", "2027-01-08T09:10:00Z", "2027-01-05T12:00:00Z"].map((t) => r.shortAgo(t, now)), ["now", "12 min", "2 h", "3 d"]);
  assert.deepEqual(["2027-01-08", "2027-01-09", "2027-01-10"].map((d) => r.dayTitle(d, "2027-01-08")), ["Today", "Tomorrow", "Sunday, January 10"]);
});

test("the month on the calendar: whole weeks, and months that follow each other", () => {
  const jan = r.monthGrid("2027-01-15");
  assert.deepEqual([jan.length, jan[0]![0], jan.at(-1)![6]], [5, "2026-12-28", "2027-01-31"]);
  assert.equal(r.monthGrid("2027-02-01").length, 4, "February 2027 is exactly four weeks");
  assert.equal(r.monthGrid("2027-05-31").length, 6);
  for (const w of jan) assert.equal(w.length, 7);
  assert.equal(r.addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(r.addMonths("2027-01-01", -1), "2026-12-01");
  assert.equal(r.addMonths("2026-12-01", 1), "2027-01-01");
});

test("a post planned from the calendar starts on that day", () => {
  const now = new Date("2027-01-07T12:10:00Z");
  assert.equal(r.startOn(undefined, "UTC", now).toISOString(), "2027-01-07T13:00:00.000Z");
  assert.equal(r.startOn("2027-01-20", "UTC", now).toISOString(), "2027-01-20T13:00:00.000Z");
  assert.equal(r.startOn("2027-01-02", "UTC", now).toISOString(), "2027-01-07T13:00:00.000Z", "never a day that's gone");
  assert.equal(r.startOn("nonsense", "UTC", now).toISOString(), "2027-01-07T13:00:00.000Z");
});

test("connecting only takes the answer to its own question", () => {
  const u = (q: string, base = CONNECTED) => r.connectAnswer(`${base}?${q}`, CONNECTED, "phone-1");
  assert.deepEqual(u("state=phone-1&code=c"), { code: "c" });
  assert.ok("error" in u("state=phone-2&code=c") && "error" in u("state=phone-1&code=c", "capybaroar://other"));
  assert.deepEqual(u("state=phone-1&error=Sign-in+was+cancelled"), { error: "Sign-in was cancelled" });
  assert.equal(CONNECTED, PHONE_CONNECTED);
});

test("messages about our plans lead to the plans, and a network's own don't", () => {
  for (const t of ["Your plan allows 15 channels. Upgrade to add more.", "Your trial has ended. Pick a plan to keep posting.", "Your trial has ended. Pick a plan to connect accounts."]) assert.ok(r.aboutPlan(t), t);
  for (const t of ["Hashnode's API needs a Pro plan on this publication (Billing, Upgrade to Pro in your blog dashboard)", "Pick a time in the future"]) assert.ok(!r.aboutPlan(t), t);
});

test("where a workspace stands with its plan", () => {
  const p = { name: "Pro", trial_days: 0, ended: false, past_due: false, period_end: "2027-02-03T12:00:00Z", renews: true };
  assert.deepEqual(r.planLine(p, "UTC"), { title: "You\u2019re on Pro", line: "Renews February 3" });
  assert.equal(r.planLine({ ...p, renews: false }, "UTC").line, "Ends February 3");
  assert.match(r.planLine({ ...p, past_due: true }, "UTC").line!, /payment/);
  assert.equal(r.planLine({ ...p, period_end: null, trial_days: 1 }, "UTC").title, "1 day left on your Pro trial");
  assert.equal(r.planLine({ ...p, ended: true }, "UTC").title, "Pick a plan to keep posting");
});
