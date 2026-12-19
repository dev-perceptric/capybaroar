// The Agents chat panel: Starred on top, then Recents by day, and search by name.
import { test } from "node:test";
import assert from "node:assert/strict";
import { groupChats, searchChats } from "../src/lib/chatGroups";

// Local times, as the browser groups them.
const NOW = new Date("2026-12-19T12:00:00");
const DAYS: Record<string, string> = { today: "2026-12-19T09:00:00", yesterday: "2026-12-18T09:00:00", week: "2026-12-14T09:00:00", month: "2026-11-29T09:00:00", old: "2026-09-20T09:00:00", lastNight: "2026-12-18T23:59:00" };
const chat = (id: string, day: string, starred = false, title = id) => ({ id, title, starred, updated_at: new Date(DAYS[day]).toISOString() });

test("starred chats come first, then the rest by day, empty groups left out", () => {
  const chats = [chat("a", "today"), chat("b", "yesterday"), chat("c", "week", true), chat("d", "week"), chat("e", "month"), chat("f", "old")];
  assert.deepEqual(
    groupChats(chats, NOW).map((g) => [g.label, g.chats.map((c) => c.id)]),
    [
      ["Starred", ["c"]],
      ["Today", ["a"]],
      ["Yesterday", ["b"]],
      ["Previous 7 days", ["d"]],
      ["Previous 30 days", ["e"]],
      ["Older", ["f"]],
    ],
  );
  assert.deepEqual(groupChats([], NOW), []);
});

test("a chat used late last night is Yesterday, not Today", () => {
  assert.equal(groupChats([chat("x", "lastNight")], NOW)[0].label, "Yesterday");
});

test("search matches every word of the name, any case and order", () => {
  const chats = [chat("1", "today", false, "Plan a week of posts"), chat("2", "today", false, "Make a picture"), chat("3", "today", false, "Week plan for launch")];
  assert.deepEqual(searchChats(chats, "  week PLAN ").map((c) => c.id), ["1", "3"]);
  assert.deepEqual(searchChats(chats, "").map((c) => c.id), ["1", "2", "3"]);
  assert.deepEqual(searchChats(chats, "video"), []);
});
