import assert from "node:assert/strict";
import { test } from "node:test";
import { capyComments, isCapy, viralNumbers } from "../src/lib/viral";

const ids = Array.from({ length: 200 }, (_, i) => `target-${i}`);

test("every viral post has 1,000 likes or more, the same each time, and more views than likes", () => {
  for (const id of ids) {
    const n = viralNumbers(id, null);
    assert.ok(n.likes! >= 1000 && n.comments! > 0 && n.shares! > 0 && n.views! > n.likes!);
    assert.deepEqual(n, viralNumbers(id, null));
  }
});

test("counting up starts at the real numbers", () => {
  const real = { fetchedAt: "x", views: 40, reach: null, impressions: null, likes: 3, comments: 1, shares: 0, saves: null, clicks: 2 };
  const n = viralNumbers("a", real, 0);
  assert.deepEqual([n.views, n.likes, n.comments, n.shares, n.clicks], [40, 3, 1, 0, 2]);
  assert.ok(viralNumbers("a", real).likes! >= 1003);
});

test("made-up comments are all marked, never repeat and never pass as the channel's own", () => {
  for (const id of ids) {
    const list = capyComments(id, Date.now());
    assert.equal(new Set(list.map((c) => c.name)).size, 4);
    assert.ok(list.every((c) => isCapy(c.id) && /cap[yi]/i.test(c.name) && !c.mine && !c.url));
  }
});
