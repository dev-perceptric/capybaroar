// The automations' rules (src/lib/automationRules.ts). They prove: what a person sets up is checked for its networks,
// keywords, limit and text; a keyword matches whole words in any language; an automation leaves alone the channel's own
// comments, old ones, ones from before it was on, and answers inside someone else's thread; and one person gets one
// automatic reply per post.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FRESH_MS, actionText, actionsOf, applies, cleanAutomation, hasKeyword, personKey, splitKeywords, triggerText, worksOn, TRIGGERS, type AutomationInput, type Rule, type RuleItem } from "../src/lib/automationRules";
import { NETWORKS, takesThread } from "../src/lib/networks";
import { PROVIDERS } from "../src/lib/providers";
import { runInbox, type InboxChannel, type Job, type Store } from "../src/lib/publisher";
import type { Provider } from "../src/lib/providers/types";

const NOW = Date.parse("2026-12-26T12:00:00Z");
const ago = (min: number) => new Date(NOW - min * 60000).toISOString();
const input = (p: Partial<AutomationInput> = {}): AutomationInput => ({ trigger: "comment", keywords: [], threshold: null, channelIds: ["c"], action: "reply", text: "Thanks", ...p });
const item = (p: Partial<RuleItem> = {}): RuleItem => ({ id: "i1", channel_id: "c1", kind: "comment", network_id: "n1", thread_id: "n1", post_remote_id: "p1", author_id: "ann", text: "What's the price?", created_at: ago(5), mine: false, ...p });
const rule = (p: Partial<Rule> = {}): Rule => ({ trigger: "comment", keywords: [], action: "reply", enabled_at: ago(60), ...p });

test("what a person sets up is checked", () => {
  assert.deepEqual(cleanAutomation(input({ keywords: [" Price ", "price", "", "how  much"], text: " Hi " }), ["facebook"], false), { trigger: "comment", action: "reply", keywords: ["Price", "how much"], threshold: null, text: "Hi" });
  assert.throws(() => cleanAutomation(input({ trigger: "nope" as never }), ["facebook"], false), /trigger/);
  assert.throws(() => cleanAutomation(input({ action: "comment" }), ["facebook"], false), /action/);
  assert.throws(() => cleanAutomation(input(), [], false), /channel/);
  assert.throws(() => cleanAutomation(input(), ["x"], false), /X doesn't support/);
  assert.throws(() => cleanAutomation(input({ text: " " }), ["facebook"], false), /Enter a reply/);
  assert.throws(() => cleanAutomation(input({ action: "hide" }), ["facebook"], false), /keyword/);
  assert.throws(() => cleanAutomation(input({ text: "a".repeat(301) }), ["facebook", "bluesky"], false), /Bluesky takes up to 300/);
  assert.throws(() => cleanAutomation(input({ text: "a".repeat(2001) }), ["facebook"], false), /2,000/);
  for (const threshold of [null, 0, 1.5, NaN, 2_000_000]) assert.throws(() => cleanAutomation(input({ trigger: "engagement", action: "comment", threshold }), ["facebook"], false), /number/);
  // What doesn't belong to the choice is dropped.
  assert.deepEqual(cleanAutomation(input({ action: "done", threshold: 5 }), ["facebook"], false), { trigger: "comment", action: "done", keywords: [], threshold: null, text: "" });
});

test("every network offered can do what's offered", () => {
  for (const t of TRIGGERS)
    for (const a of t.actions)
      for (const n of NETWORKS.filter((n) => worksOn(n.id, t.value, a, true))) {
        const inbox = PROVIDERS[n.id]?.inbox;
        assert.ok(inbox, n.id);
        if (a === "hide") assert.ok(inbox.hide, `${n.id} hide`);
        if (a === "comment") assert.ok(inbox.comment || takesThread(n.id), `${n.id} comment`);
      }
  assert.ok(!worksOn("instagram", "message", "reply", false));
  assert.ok(worksOn("mastodon", "message", "reply", false));
  assert.ok(!worksOn("bluesky", "comment", "hide", true));
});

test("keywords are whole words, in any case and language", () => {
  assert.ok(hasKeyword("PRICE please", "price"));
  assert.ok(hasKeyword("how\nmuch is it", "how much"));
  assert.ok(!hasKeyword("priceless", "price"));
  assert.ok(hasKeyword("giá bao nhiêu?", "Giá"));
  assert.ok(!hasKeyword("giáo viên", "giá"));
  assert.ok(hasKeyword("価格はいくらですか", "価格"));
  assert.ok(hasKeyword("c++ (yes)", "c++"));
  assert.deepEqual(splitKeywords("price, how much,, Price"), ["price", "how much"]);
});

test("an automation leaves alone what it shouldn't answer", () => {
  assert.ok(applies(rule(), item(), "facebook", NOW));
  assert.ok(!applies(rule(), item({ mine: true }), "facebook", NOW));
  assert.ok(!applies(rule({ enabled_at: ago(1) }), item(), "facebook", NOW));
  assert.ok(!applies(rule({ enabled_at: ago(99999) }), item({ created_at: new Date(NOW - FRESH_MS - 1000).toISOString() }), "facebook", NOW));
  assert.ok(!applies(rule(), item({ created_at: "nonsense" }), "facebook", NOW));
  assert.ok(!applies(rule(), item({ kind: "reply" }), "facebook", NOW));
  assert.ok(applies(rule(), item({ kind: "reply" }), "mastodon", NOW));
  assert.ok(applies(rule({ action: "hide", keywords: ["price"] }), item({ kind: "reply" }), "facebook", NOW));
  assert.ok(!applies(rule({ action: "hide", keywords: ["price"] }), item({ kind: "reply" }), "threads", NOW));
  assert.ok(!applies(rule({ keywords: ["refund"] }), item(), "facebook", NOW));
  assert.ok(!applies(rule({ trigger: "message" }), item(), "facebook", NOW));
  assert.ok(applies(rule({ trigger: "message" }), item({ kind: "dm" }), "facebook", NOW));
  assert.ok(!applies(rule({ trigger: "engagement", action: "comment" }), item(), "facebook", NOW));
});

test("one reply per person on a post, one a day in messages", () => {
  assert.equal(personKey("reply", item()), personKey("reply", item({ id: "i2", network_id: "n2", thread_id: "n2" })));
  assert.notEqual(personKey("reply", item()), personKey("reply", item({ post_remote_id: "p2" })));
  assert.notEqual(personKey("reply", item()), personKey("reply", item({ author_id: "bob" })));
  // LinkedIn doesn't always say who wrote it: then each comment stands alone.
  assert.notEqual(personKey("reply", item({ author_id: null })), personKey("reply", item({ id: "i2", author_id: null })));
  const dm = (day: string) => item({ kind: "dm", post_remote_id: null, created_at: `2026-12-${day}T10:00:00Z` });
  assert.equal(personKey("reply", dm("26")), personKey("reply", dm("26")));
  assert.notEqual(personKey("reply", dm("26")), personKey("reply", dm("27")));
  assert.notEqual(personKey("hide", item()), personKey("hide", item({ id: "i2" })));
});

test("how one reads on screen", () => {
  assert.equal(triggerText({ trigger: "comment", keywords: ["price"], threshold: null }), "New comment: price");
  assert.equal(triggerText({ trigger: "engagement", keywords: [], threshold: 1200 }), "1,200 engagements on a post");
  assert.equal(actionText({ action: "reply", text: "Hi" }), "Send reply: Hi");
  assert.equal(actionText({ action: "done", text: "" }), "Mark as done");
  assert.deepEqual(actionsOf("engagement"), ["comment"]);
});

test("an Inbox read hands over only new items, and a failing automation never fails the read", async () => {
  const seen: string[][] = [];
  const errors: (string | null)[] = [];
  const job: Job = { id: 1, kind: "inbox", payload: { channelId: "c1" }, attempts: 1, max_attempts: 6 };
  const store = {
    claimInbox: async () => [job],
    jobDone: async (_: number, e: string | null) => void errors.push(e),
    inboxChannel: async (): Promise<InboxChannel> => ({ id: "c1", workspaceId: "w", name: "Page", network: "fake", accountId: "me", status: "active", cursor: null, fetchedAt: null }),
    secret: async () => ({ accessToken: "x" }),
    threadsOf: async () => new Map(),
    saveInbox: async () => ["new"],
    closeThread: async () => {},
    arrived: async (_: InboxChannel, ids: string[]) => {
      seen.push(ids);
      throw new Error("database is away");
    },
  } as unknown as Store;
  const net = { inbox: { fetch: async () => ({ items: [], cursor: null }) } } as unknown as Provider;
  const log = console.error;
  console.error = () => {};
  try {
    await runInbox(store, () => net, "w1");
  } finally {
    console.error = log;
  }
  assert.deepEqual(seen, [["new"]]);
  assert.deepEqual(errors, [null]);
});
