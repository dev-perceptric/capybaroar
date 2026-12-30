// What X posts cost (src/lib/xRules.ts): which ones have a link, and how threads count.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sameMonth, xCost, xCredits } from "../src/lib/xRules";
import { PLANS } from "../src/lib/plans";

test("a link takes 20 credits, a quoted post counts as one, and plain text is free", () => {
  assert.equal(xCredits("Hello there"), 0);
  assert.equal(xCredits("Read https://example.com/a"), 20);
  assert.equal(xCredits("Two https://example.com/a and https://example.com/b"), 20);
  assert.equal(xCredits("Look", { quote: "https://x.com/a/status/1" }), 20);
  assert.equal(xCredits("Look", { quote: " " }), 0);
});

test("each part of a thread is a post, and only parts with links take credits", () => {
  const thread = [{ text: "two https://example.com", mediaIds: [] }, { text: "three", mediaIds: [] }];
  assert.deepEqual(xCost("one", thread), { posts: 3, credits: 20 });
  assert.deepEqual(xCost("one https://example.com", thread), { posts: 3, credits: 40 });
  assert.deepEqual(xCost("one https://example.com", thread, {}, 2), { posts: 1, credits: 0 });
});

test("months are calendar months in UTC", () => {
  assert.ok(sameMonth(new Date("2026-12-01T00:00:00Z"), new Date("2026-12-31T23:59:59Z")));
  assert.ok(!sameMonth(new Date("2026-12-31T23:59:59Z"), new Date("2027-01-01T00:00:00Z")));
  assert.ok(!sameMonth(new Date("2025-12-05T00:00:00Z"), new Date("2026-12-05T00:00:00Z")));
});

test("no plan has unlimited X, and X at its most stays under a third of the price", () => {
  for (const p of Object.values(PLANS)) {
    assert.ok(Number.isFinite(p.xPosts) && p.xAccounts <= p.channels);
    assert.ok(p.xPosts * 0.025 + p.xAccounts * 0.3 <= p.price / 3, p.name);
  }
});
