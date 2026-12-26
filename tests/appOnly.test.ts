// YouTube stays inside the app (src/lib/appOnly.ts), as our privacy policy and our answers to Google say. They prove:
// a caller outside the app never sees a YouTube channel or a post's YouTube side, a post that only goes to YouTube
// doesn't exist for it, a post that also goes to YouTube can't be changed from outside, and the API's actions, the
// partner API, webhooks, the agent and Evergreen all go through those rules.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_ONLY, appOnlyIds, auditLabel, hasAppOnly, isAppOnly, outsideChannels, outsidePost } from "../src/lib/appOnly";
import { TOOLS } from "../src/lib/api/mcp";
import { NETWORKS } from "../src/lib/networks";
import { PROVIDERS } from "../src/lib/providers";
import type { Secret } from "../src/lib/providers/types";
import { listensOn } from "../src/lib/automationRules";
import { YOUTUBE_RULE, systemPrompt } from "../src/lib/agentTools";

const channels = [{ id: "yt", network: "youtube" }, { id: "ig", network: "instagram" }, { id: "gb", network: "gbp" }];
const hidden = appOnlyIds(channels);
const post = (...ids: string[]) => ({ id: "p", text: "hi", post_targets: ids.map((channel_id) => ({ channel_id, url: `https://x/${channel_id}` })) });
const src = (f: string) => readFileSync(new URL(`../src/lib/${f}`, import.meta.url), "utf8");

test("YouTube is app-only, and nothing else is", () => {
  assert.deepEqual(NETWORKS.filter((n) => isAppOnly(n.id)).map((n) => n.id), ["youtube"]);
  assert.deepEqual([...APP_ONLY], ["youtube"]);
  assert.equal(isAppOnly(undefined), false);
});

test("a caller outside the app sees every channel but YouTube", () => {
  assert.deepEqual(outsideChannels(channels).map((c) => c.id), ["ig", "gb"]);
  assert.deepEqual([...hidden], ["yt"]);
});

test("a post loses its YouTube side, and a YouTube-only post isn't there", () => {
  assert.deepEqual(outsidePost(post("yt", "ig"), hidden)?.post_targets.map((t) => t.channel_id), ["ig"]);
  assert.equal(outsidePost(post("yt"), hidden), null);
  const plain = post("ig");
  assert.equal(outsidePost(plain, hidden), plain);
  // A draft with no channels yet stays visible.
  assert.deepEqual(outsidePost(post(), hidden)?.post_targets, []);
});

test("a post that also goes to YouTube is locked for callers outside the app", () => {
  assert.equal(hasAppOnly(post("yt", "ig"), hidden), true);
  assert.equal(hasAppOnly(post("ig"), hidden), false);
});

test("the audit log never holds a YouTube channel's name", () => {
  assert.equal(auditLabel("youtube", "Ann's Kitchen"), "YouTube channel");
  assert.equal(auditLabel("instagram", "annskitchen"), "annskitchen");
  assert.equal(auditLabel("instagram", undefined), null);
  for (const f of ["channels.ts", "workspaceDelete.ts", "brands.ts"]) assert.match(src(f), /label: auditLabel\(/);
});

test("no tool offers YouTube, and the agent is told it can't use it", () => {
  for (const t of TOOLS) if (t.name !== "list_channels") assert.doesNotMatch(JSON.stringify(t), /youtube/i, t.name);
  assert.ok(systemPrompt(true, "UTC").includes(YOUTUBE_RULE));
});

test("every way in from outside goes through the rule", () => {
  const ops = src("api/ops.ts");
  // Channels are only read through channelsFor and hiddenIds (and the agent's own check), never straight.
  assert.equal(ops.match(/listChannels\(/g)?.length, 3);
  // Changing, deleting, unpublishing and retrying all refuse a post that also goes to YouTube.
  assert.equal(ops.match(/await loadToChange\(id\)/g)?.length, 4);
  assert.match(src("webhooks.ts"), /export async function emit\([^)]*\) \{\n {2}if \(isAppOnly\(data\.network\)\) return;/);
  assert.match(src("partnerHooks.ts"), /channels = outsideChannels\(channels\);/);
  assert.match(src("partner.ts"), /OFFERED\.filter\(\(n\) => !isAppOnly\(n\.id\)/);
  assert.match(src("agent.ts"), /await assertOutsidePost\(ctx\.workspaceId, postId\);[\s\S]*await attachToPost/);
  assert.equal(src("repost.ts").match(/actor, "(queue|draft)", skip\)/g)?.length, 2);
});

test("the daily read keeps a YouTube channel's name and picture fresh with one call", async () => {
  const real = globalThis.fetch;
  const urls: string[] = [];
  let items: unknown[] = [{ id: "UC1", snippet: { title: "New name", customUrl: "@new", thumbnails: { default: { url: "https://img/n.jpg" } } }, statistics: { subscriberCount: "12" } }];
  globalThis.fetch = (async (u: string | URL | Request) => (urls.push(String(u)), Response.json({ items }))) as typeof fetch;
  try {
    const read = () => PROVIDERS.youtube!.profile!({ accessToken: "t", refreshToken: null, expiresAt: null, extra: {} } as unknown as Secret, "UC1");
    assert.deepEqual(await read(), { name: "New name", username: "@new", avatar: "https://img/n.jpg", followers: 12 });
    assert.equal(urls.length, 1);
    assert.match(urls[0], /part=snippet%2Cstatistics&id=UC1/);
    items = [];
    assert.equal(await read(), null);
  } finally {
    globalThis.fetch = real;
  }
});

test("no automation starts from YouTube, and none can comment there", () => {
  for (const kind of ["comment", "mention", "message", "published", "engagement"] as const) {
    assert.equal(listensOn("youtube", kind, true), false, kind);
  }
  assert.equal(PROVIDERS.youtube!.inbox!.comment, undefined);
});
