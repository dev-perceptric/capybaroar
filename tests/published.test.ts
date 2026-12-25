import assert from "node:assert/strict";
import { test } from "node:test";
import { conversations, firstTarget } from "../src/lib/publishedRules";

const line = (id: string, threadId: string, hour: number) => ({ id, threadId, at: new Date(Date.UTC(2026, 11, 1, hour)).toISOString() });

test("comments group by conversation: newest conversation first, oldest message first inside", () => {
  const out = conversations([line("b2", "b", 9), line("a2", "a", 8), line("b1", "b", 5), line("a1", "a", 1), line("c1", "c", 7)]);
  assert.deepEqual(out.map((t) => t.map((c) => c.id)), [["c1"], ["b1", "b2"], ["a1", "a2"]]);
  assert.deepEqual(conversations([]), []);
});

test("a failed channel opens first, else the first one", () => {
  assert.equal(firstTarget([{ status: "published" }, { status: "failed" }])?.status, "failed");
  assert.equal(firstTarget([{ status: "published", id: 1 }, { status: "published", id: 2 }])?.id, 1);
  assert.equal(firstTarget([]), null);
});
