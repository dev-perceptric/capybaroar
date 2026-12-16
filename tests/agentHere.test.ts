// Agent dock tests. They prove: the dock shows on the right pages, what the browser sends about the screen is checked
// before the agent reads it, the note names the range or post and is hidden from the thread, each page offers its
// own questions, and the posts the agent saved are found in its tool answers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HERE_NOTE, HERE_PAGES, hereOf, hereText, isHereNote, pageOf, suggestionsFor, touchedPosts } from "../src/lib/agentHere";
import { systemPrompt } from "../src/lib/agentTools";
import { TOOLS } from "../src/lib/api/mcp";

const POST = "2f7b3451-fe0e-4c76-9c55-479dfeb07f02";
const OTHER = "9a1c2b3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d";
/** A chip name far past the longest kept, the longest kept, and the longest a suggestion should be. */
const LONG_LABEL = 500;
const MAX_LABEL = 80;
const MAX_SUGGESTION = 60;

test("the dock shows on working pages and stays off Agents, Settings and Welcome", () => {
  assert.deepEqual(pageOf("/calendar"), { page: "calendar", label: "Calendar" });
  assert.deepEqual(pageOf("/analytics?range=30"), { page: "analytics", label: "Analytics" });
  assert.equal(pageOf("/media/abc")?.page, "media");
  ["/agents", "/settings", "/welcome", "/", "/nope"].forEach((p) => assert.equal(pageOf(p), null, p));
});

test("what the browser sends is checked", () => {
  assert.equal(hereOf(null), null);
  assert.equal(hereOf("calendar"), null);
  assert.equal(hereOf({ page: "admin", label: "x" }), null);
  assert.equal(hereOf({ page: "calendar", label: "   " }), null);
  const week = hereOf({ page: "calendar", label: "Dec 14\n to 20,  2026", from: "2026-12-14T00:00:00Z", to: "2026-12-21T00:00:00Z" });
  assert.deepEqual(week, { page: "calendar", label: "Dec 14 to 20, 2026", from: "2026-12-14T00:00:00.000Z", to: "2026-12-21T00:00:00.000Z" });
  // A backwards, endless or made-up range is dropped and the page kept.
  assert.deepEqual(hereOf({ page: "calendar", label: "W", from: "2026-12-21T00:00:00Z", to: "2026-12-14T00:00:00Z" }), { page: "calendar", label: "W" });
  assert.deepEqual(hereOf({ page: "calendar", label: "W", from: "2026-01-01T00:00:00Z", to: "2026-12-01T00:00:00Z" }), { page: "calendar", label: "W" });
  assert.deepEqual(hereOf({ page: "calendar", label: "W", from: "soon", to: "later" }), { page: "calendar", label: "W" });
  assert.equal(hereOf({ page: "calendar", label: "x".repeat(LONG_LABEL) })?.label.length, MAX_LABEL);
  // A post id is kept only on the post page, and only when it's one.
  assert.equal(hereOf({ page: "post", label: "Hi", postId: POST.toUpperCase() })?.postId, POST);
  assert.equal(hereOf({ page: "post", label: "Hi", postId: "../posts" })?.postId, undefined);
  assert.equal(hereOf({ page: "calendar", label: "Hi", postId: POST })?.postId, undefined);
});

test("the note names the range or the post, and the thread hides it", () => {
  const week = hereText({ page: "calendar", label: "Dec 14 to 20, 2026", from: "2026-12-14T00:00:00.000Z", to: "2026-12-21T00:00:00.000Z" });
  assert.ok(week.startsWith(HERE_NOTE));
  assert.ok(week.includes("2026-12-14T00:00:00.000Z") && week.includes("2026-12-21T00:00:00.000Z") && week.includes("list_posts"));
  const open = hereText({ page: "post", label: "Grand opening", postId: POST });
  assert.ok(open.includes(POST) && open.includes("get_post") && open.includes("update_post"));
  assert.ok(!hereText({ page: "post", label: "New post" }).includes("get_post"));
  HERE_PAGES.forEach((page) => assert.ok(isHereNote(hereText({ page, label: "X" })), page));
  assert.equal(isHereNote("Plan next week"), false);
});

test("each page offers its own questions", () => {
  assert.ok(suggestionsFor("calendar").length > 0);
  assert.ok(suggestionsFor("post").length > 0);
  HERE_PAGES.flatMap(suggestionsFor).forEach((s) => assert.ok(s.length > 0 && s.length < MAX_SUGGESTION, s));
});

test("the posts the agent saved are found in its answers", () => {
  const made = JSON.stringify({ results: [{ ok: true, post: { id: POST } }, { ok: false, error: "Too long" }, { ok: true, post: { id: OTHER } }] });
  assert.deepEqual(touchedPosts("create_posts", made), [POST, OTHER]);
  assert.deepEqual(touchedPosts("bulk_create_posts", made), [POST, OTHER]);
  assert.deepEqual(touchedPosts("update_post", JSON.stringify({ post: { id: POST } })), [POST]);
  assert.deepEqual(touchedPosts("retry_failed_post", JSON.stringify({ post: { id: OTHER } })), [OTHER]);
  assert.deepEqual(touchedPosts("list_posts", JSON.stringify({ posts: [{ id: POST }] })), []);
  assert.deepEqual(touchedPosts("update_post", "Couldn't save"), []);
  assert.deepEqual(touchedPosts("update_post", JSON.stringify({ post: { id: "nope" } })), []);
});

test("the tools that save posts are real tools", () => {
  const names = new Set(TOOLS.map((t) => t.name));
  ["create_posts", "bulk_create_posts", "update_post", "retry_failed_post", "get_post", "list_posts"].forEach((t) => assert.ok(names.has(t), t));
});

test("the agent knows how to read the note and write per channel", () => {
  const p = systemPrompt(false, "UTC", new Date("2026-12-16T12:00:00Z"));
  assert.ok(p.includes('"On screen:"'));
  assert.ok(p.includes("channel_text"));
});
