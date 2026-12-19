// The one connect dialog on Channels: every network has steps, and WordPress signs in with its approval screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { connectGuide, telegramBot } from "../src/lib/connectGuides";
import { NETWORKS } from "../src/lib/networks";
import { PROVIDERS } from "../src/lib/providers";
import { approvalCode, wordpress } from "../src/lib/providers/wordpress";
import { PostError } from "../src/lib/providers/types";

const FEWEST_STEPS = 2;

test("every network has steps, and every network connected with a key has its own", () => {
  NETWORKS.forEach((n) => {
    const g = connectGuide(n.id);
    assert.ok(g.steps.length >= FEWEST_STEPS, n.id);
    assert.ok(g.steps.every((s) => s.trim().endsWith(".")), n.id);
    if (g.open) assert.ok(g.open.href.startsWith("https://"), n.id);
    if (PROVIDERS[n.id].form) assert.ok(!g.steps[0].startsWith("Sign in to"), `${n.id} needs its own steps`);
  });
  assert.equal(connectGuide("x").steps[0], "Sign in to X.");
});

test("the Telegram steps name the bot", () => {
  const before = process.env.TELEGRAM_BOT_USERNAME;
  process.env.TELEGRAM_BOT_USERNAME = "somebot";
  assert.equal(telegramBot(), "@somebot");
  process.env.TELEGRAM_BOT_USERNAME = "@otherbot";
  assert.equal(telegramBot(), "@otherbot");
  if (before === undefined) delete process.env.TELEGRAM_BOT_USERNAME;
  else process.env.TELEGRAM_BOT_USERNAME = before;
  assert.ok(connectGuide("telegram", { bot: "@capybaroar_bot" }).steps[0].includes("@capybaroar_bot"));
});

test("WordPress: the approval screen's answer becomes the code, a refusal doesn't", () => {
  const ok = new URLSearchParams({ state: "s", site_url: "https://example.com", user_login: "ana", password: "abcd efgh ijkl" });
  assert.deepEqual(JSON.parse(approvalCode(ok)!), { user: "ana", password: "abcd efgh ijkl" });
  assert.equal(approvalCode(new URLSearchParams({ state: "s", success: "false" })), null);
  assert.equal(approvalCode(new URLSearchParams({ state: "s", code: "x" })), null);
});

test("WordPress: signs in first, keeps the application password form as the other way", async () => {
  assert.ok(wordpress.oauth?.configured());
  assert.deepEqual(wordpress.oauth?.asks?.map((a) => a.key), ["site"]);
  assert.deepEqual(wordpress.form?.fields.map((f) => f.key), ["site", "user", "password"]);
  await assert.rejects(wordpress.oauth!.exchange({ code: "not json", redirect: "", verifier: "", input: { site: "example.com" } }), PostError);
  await assert.rejects(wordpress.oauth!.exchange({ code: "{}", redirect: "", verifier: "", input: { site: "example.com" } }), (e) => e instanceof PostError && e.message.includes("username and an application password"));
});
