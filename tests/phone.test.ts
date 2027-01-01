// The iPhone app's rules: whose sign-in it is, which events become an alert, who gets it and what it says, and that
// approving stays out of the API and MCP. The same against a real database is in tests/db/phone.test.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PHONE_CLIENT, PHONE_OLD_REDIRECT, PHONE_REDIRECT, cleanRegistration, isPhoneClient, newClientId, redirectMatches, redirectProblem, scopeOf } from "../src/lib/oauth/rules";
import { ALERTS, alertKey, alertPeople, alertWords, cleanEvents, goneTokens, isPushToken, type Member } from "../src/lib/mobile/alertRules";
import { TOOLS } from "../src/lib/api/mcp";
import { appleShown } from "../src/lib/signinOptions";
import { EVENTS } from "../src/lib/api/events";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("only our own app is the phone, whatever another app calls itself", () => {
  assert.equal(scopeOf(PHONE_CLIENT), "app");
  const fake = cleanRegistration({ client_name: "Capybaroar for iPhone", client_id: PHONE_CLIENT, redirect_uris: [PHONE_OLD_REDIRECT] });
  assert.ok(fake.ok && !("id" in fake), "an app can't pick its id");
  for (let i = 0; i < 50; i++) assert.ok(!isPhoneClient(newClientId()));
  assert.equal(scopeOf(newClientId()), "mcp");
  assert.ok(!redirectMatches([PHONE_REDIRECT], `${PHONE_REDIRECT}/x`));
  const sql = read("supabase/migrations/066_phone_sign_in.sql");
  assert.ok(sql.includes(`'${PHONE_CLIENT}'`) && sql.includes(`'${PHONE_REDIRECT}'`) && sql.includes(`'${PHONE_OLD_REDIRECT}'`));
  assert.ok(redirectProblem(PHONE_REDIRECT), "another app can't register it");
});

test("AI apps and keys can't approve posts", () => {
  assert.ok(!TOOLS.some((t) => /approve|reject/.test(t.name)));
  assert.match(read("src/lib/mobile/http.ts"), /if \(!ctx\?\.phone\) throw/);
});

test("a burst is one alert: same brand to approve, same failure on a channel", () => {
  const k = (t: (typeof ALERTS)[number], d: object) => alertKey(t, d as Record<string, unknown>);
  assert.equal(k("post.in_review", { post_id: "1", brand_id: "b" }), k("post.in_review", { post_id: "2", brand_id: "b" }));
  assert.notEqual(k("post.in_review", { post_id: "1", brand_id: "b" }), k("post.in_review", { post_id: "1", brand_id: "c" }));
  const fail = (error: string, channel_id = "c") => k("post.failed", { channel_id, error });
  assert.equal(fail("Board 1234567 is missing"), fail("Board 7654321 is missing"));
  assert.notEqual(fail("Board is missing"), fail("The picture is too big"));
  assert.notEqual(fail("x", "c"), fail("x", "d"));
  assert.notEqual(k("post.rejected", { post_id: "1" }), k("post.rejected", { post_id: "2" }));
  assert.equal(k("post.failed", { error: "x" }), null);
});

test("who gets an alert", () => {
  const team: Member[] = [
    { user_id: "owner", role: "owner", brand_ids: null },
    { user_id: "editor", role: "editor", brand_ids: ["b"] },
    { user_id: "editor2", role: "editor", brand_ids: ["c"] },
    { user_id: "client", role: "client", brand_ids: ["b"] },
    { user_id: "client2", role: "client", brand_ids: ["c"] },
  ];
  assert.deepEqual(alertPeople("post.in_review", team, "b", "editor"), ["owner", "client"]);
  assert.deepEqual(alertPeople("post.in_review", team, "b", "owner"), ["client"], "nobody hears about their own post");
  assert.deepEqual(alertPeople("post.rejected", team, "b", "editor"), ["editor"]);
  assert.deepEqual(alertPeople("post.rejected", team, "b", null), []);
  assert.deepEqual(alertPeople("post.failed", team, "b", null), ["owner", "editor"], "clients don't hear about failures");
  assert.deepEqual(alertPeople("channel.reconnect", team, null, null), ["owner"]);
});

test("what an alert says", () => {
  assert.deepEqual(alertWords("post.in_review", { brand: "Birch Coffee", channel: null, n: 1 }), { title: "Birch Coffee", body: "A post is ready for you to approve" });
  assert.equal(alertWords("post.in_review", { brand: "Birch Coffee", channel: null, n: 4 }).body, "4 posts are ready for you to approve");
  assert.equal(alertWords("post.failed", { brand: null, channel: "Birch", n: 1 }).body, "A post to Birch didn't go out");
  assert.equal(alertWords("post.failed", { brand: null, channel: "Birch", n: 3 }).body, "3 posts to Birch didn't go out");
});

test("what a phone may send, and the phones Expo says are gone", () => {
  assert.ok(isPushToken("ExponentPushToken[abcdefghij0123456789]"));
  for (const bad of ["", "abc", "ExponentPushToken[]", "ExponentPushToken[a b c d e f g]", 5]) assert.ok(!isPushToken(bad), String(bad));
  assert.deepEqual(cleanEvents(undefined), [...ALERTS]);
  assert.deepEqual(cleanEvents([]), []);
  assert.equal(cleanEvents(["post.published"]), null);
  assert.deepEqual(goneTokens(["a", "b", "c"], [{ status: "ok" }, { status: "error", details: { error: "DeviceNotRegistered" } }, { status: "error", details: { error: "MessageRateExceeded" } }]), ["b"]);
  assert.deepEqual(goneTokens(["a"], undefined), []);
  for (const a of ALERTS) assert.ok((EVENTS as readonly string[]).includes(a));
});

test("Continue with Apple shows when it's on in Supabase Auth", () => {
  assert.equal(appleShown({}, { external: { apple: true } }), true);
  assert.equal(appleShown({}, { external: {} }), false);
  assert.equal(appleShown({ APPLE_SIGNIN: "0" }, { external: { apple: true } }), false);
  assert.equal(appleShown({ APPLE_SIGNIN: "1" }, null), true);
});
