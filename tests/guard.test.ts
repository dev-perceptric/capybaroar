// The database rules every request goes through (src/lib/supabase/guard.ts), against a fake database, and the small
// rules around sending. They prove: a read that fails for a moment is asked again and a write never is; long lists come
// back whole; a query gets its workspace unless it names one or says why not; X counts the way X counts; dates and clock
// changes land on real times; an old subscription never beats the one a customer is on; every network says when it's
// about to post, so a lost answer is never sent twice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { ANY_WORKSPACE, guardedFetch, setRetryWaits } from "../src/lib/supabase/guard";
import { fitText, textLength } from "../src/lib/networks";
import { goodTime } from "../src/lib/postTime";
import { zonedInstant } from "../src/lib/queue";

process.env.STRIPE_PRICE_CREATOR = "p_creator";
process.env.STRIPE_PRICE_PRO = "p_pro";
process.env.STRIPE_PRICE_AGENCY = "p_agency";
const need = createRequire(import.meta.url);
const only = need.resolve("server-only");
need.cache[only] = { id: only, filename: only, loaded: true, exports: {} } as NodeJS.Module;
setRetryWaits([0, 0]);

const REST = "http://db.local/rest/v1";
const answer = (rows: unknown, status = 200, range = "") => new Response(JSON.stringify(rows), { status, headers: { "content-type": "application/json", ...(range ? { "content-range": range } : {}) } });

test("a read is asked three times, a write once", async () => {
  let n = 0;
  const f = guardedFetch(async () => (++n < 3 ? answer({}, 503) : answer([1])), () => null);
  assert.deepEqual(await (await f(`${REST}/posts?select=id`, {})).json(), [1]);
  n = -9;
  assert.equal((await f(`${REST}/posts?select=id`, {})).status, 503);
  assert.equal(n, -6);
  n = 0;
  assert.equal((await f(`${REST}/posts`, { method: "POST" })).status, 503);
  assert.equal(n, 1);
});

test("a dropped connection counts as a failed read, a refusal doesn't", async () => {
  let n = 0;
  const drop = guardedFetch(async () => {
    if (++n < 2) throw new TypeError("fetch failed");
    return answer([]);
  }, () => null);
  assert.equal((await drop(`${REST}/posts`, {})).status, 200);
  n = 0;
  await guardedFetch(async () => (n++, answer({}, 401)), () => null)(`${REST}/posts`, {});
  assert.equal(n, 1);
});

test("a list with no limit is read to its end; one with a limit isn't", async () => {
  const all = Array.from({ length: 2500 }, (_, i) => i);
  let n = 0;
  const f = guardedFetch(async (u) => {
    n++;
    const at = Number(new URL(u).searchParams.get("offset") ?? 0);
    const page = all.slice(at, at + 1000);
    return answer(page, 200, `${at}-${at + page.length - 1}/*`);
  }, () => null);
  assert.deepEqual(await (await f(`${REST}/posts`, {})).json(), all);
  assert.equal(n, 3);
  assert.equal(((await (await f(`${REST}/posts?limit=1000`, {})).json()) as unknown[]).length, 1000);
  assert.equal(n, 4);
});

test("a signed-in customer's queries are kept to their workspace", async () => {
  let seen = "";
  let header: string | null = null;
  const f = guardedFetch(async (u, i) => {
    seen = new URL(u).searchParams.getAll("workspace_id").join();
    header = new Headers(i.headers).get(ANY_WORKSPACE);
    return answer([]);
  }, () => "me");
  const ask = async (path: string, o: RequestInit = {}) => (await f(`${REST}/${path}`, o), seen);
  assert.equal(await ask("posts?id=eq.1"), "eq.me");
  assert.equal(await ask("posts?id=eq.1", { method: "DELETE" }), "eq.me");
  assert.equal(await ask("posts?id=eq.1", { method: "PATCH" }), "eq.me");
  assert.equal(await ask("posts?workspace_id=eq.me"), "eq.me");
  assert.equal(await ask("posts", { method: "POST" }), "");
  assert.equal(await ask("members?user_id=eq.1"), "");
  assert.equal(await ask("posts?id=eq.1", { headers: { [ANY_WORKSPACE]: "why" } }), "");
  assert.equal(header, null, "our own note never leaves");
});

test("X counts Chinese, Japanese and Korean twice, an emoji as 2 and a link as 23", () => {
  assert.equal(textLength("x", "hello"), 5);
  assert.equal(textLength("x", "あ".repeat(140)), 280);
  assert.equal(textLength("x", "👨‍👩‍👧‍👦"), 2);
  assert.equal(textLength("x", "🇫🇷"), 2);
  assert.equal(textLength("x", "é “quote” — …"), 14);
  assert.equal(textLength("x", `see https://example.com/${"a".repeat(200)}`), 27);
  assert.equal(textLength("linkedin", "あ👨‍👩‍👧‍👦"), 8);
  assert.equal(fitText("x", "あ".repeat(200), 280).length, 140);
});

test("a post's time is a real one, at most 5 years ahead", () => {
  for (const bad of ["garbage", "", "9999-12-31T00:00:00Z"]) assert.throws(() => goodTime(bad), bad);
  assert.equal(goodTime("2026-12-31T10:00:00Z", Date.UTC(2026, 11, 1)).toISOString(), "2026-12-31T10:00:00.000Z");
});

test("clock changes: a time that doesn't exist moves on, one that comes twice is the first", () => {
  const at = (y: number, mo: number, d: number, h: number, mi: number, tz: string) => zonedInstant(y, mo, d, h, mi, tz).toISOString();
  assert.equal(at(2027, 2, 14, 2, 30, "America/New_York"), "2027-03-14T07:30:00.000Z"); // 3:30
  assert.equal(at(2027, 2, 28, 1, 30, "Europe/London"), "2027-03-28T01:30:00.000Z"); // 2:30
  assert.equal(at(2027, 10, 7, 1, 30, "America/New_York"), "2027-11-07T05:30:00.000Z"); // the first 1:30
  assert.equal(at(2027, 2, 14, 9, 0, "America/New_York"), "2027-03-14T13:00:00.000Z");
  assert.equal(at(2027, 5, 1, 9, 0, "Asia/Kathmandu"), "2027-06-01T03:15:00.000Z");
});

test("the plan is the running one, the bigger one, and an unknown price stops everything", async () => {
  const { pickSubscription } = await import("../src/lib/billing");
  const sub = (id: string, price: string, status: string, created: number) => ({ id, status, created, items: { data: [{ price: { id: price } }] } }) as never;
  const plan = (...s: never[]) => (pickSubscription(s) as { plan: string | null }).plan;
  assert.equal(plan(sub("a", "p_creator", "active", 2), sub("b", "p_agency", "active", 1)), "agency");
  assert.equal(plan(sub("a", "p_creator", "active", 1), sub("b", "p_agency", "canceled", 2)), "creator");
  assert.equal(plan(sub("a", "p_creator", "canceled", 1)), null);
  assert.equal(plan(), null);
  assert.throws(() => plan(sub("a", "p_other", "active", 1)), /isn't any plan's/);
});

test("every network says when it's about to post", () => {
  const dir = new URL("../src/lib/providers/", import.meta.url);
  const silent = readdirSync(dir).filter((f) => {
    const s = readFileSync(new URL(f, dir), "utf8");
    return /\bpublish(:|\()/.test(s) && f !== "types.ts" && !s.includes("sending?.(");
  });
  assert.deepEqual(silent, [], "call p.sending?.() right before the request that makes the post public");
});
