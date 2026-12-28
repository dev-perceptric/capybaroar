// Apps that sign in never read an offer to upgrade or buy credits (OpenAI's plugin guidelines, 5.1). Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handleMcp } from "../src/lib/api/mcp";
import { planText } from "../src/lib/api/planText";
import type { Ops } from "../src/lib/api/types";

test("planText keeps the reason and drops the offer", () => {
  assert.equal(planText("Your plan allows 30 scheduled posts a month. Upgrade to schedule more."), "Your plan allows 30 scheduled posts a month.");
  assert.equal(planText("Your trial has ended. Pick a plan to keep posting. You can still save these as drafts."), "Your trial has ended. You can still save these as drafts.");
  assert.equal(planText("You're out of credits. Buy more in Settings, Billing."), "You're out of credits.");
  assert.equal(planText("Upgrade to use it."), "Your plan doesn't include this.");
  assert.equal(planText("Text is over the 300 character limit"), "Text is over the 300 character limit");
});

test("every plan message in the code loses its offer", () => {
  const said = ["src/lib/billing.ts", "src/lib/creditRules.ts", "src/lib/agent.ts"].flatMap((f) => [...readFileSync(f, "utf8").matchAll(/(["`])((?:(?!\1).)*(?:Upgrade to|Pick a plan|Buy more)(?:(?!\1).)*)\1/g)].map((m) => m[2]));
  assert.ok(said.length >= 8, `found ${said.length}`);
  for (const s of said) assert.doesNotMatch(planText(s), /upgrade|pick a plan|buy/i, s);
});

test("MCP: apps that sign in get the reason only; keys get the whole message", async () => {
  const full = "Your plan allows 30 scheduled posts a month. Upgrade to schedule more.";
  const fail = async () => {
    throw new Error(full);
  };
  const ops = { create: fail, update: fail } as unknown as Ops;
  const id = "11111111-1111-4111-8111-111111111111";
  const run = async (name: string, args: object, oauth: boolean) => {
    const r = (await handleMcp({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, ops, "UTC", oauth ? { oauth } : {})) as { result: { content: { text: string }[] } };
    return r.result.content[0].text;
  };
  const posts = { posts: [{ channel_ids: [id], text: "Hi", mode: "now" }] };
  for (const [name, args] of [["create_posts", posts], ["bulk_create_posts", posts], ["update_post", { id, text: "Hi" }]] as const) {
    const signed = await run(name, args, true);
    assert.match(signed, /30 scheduled posts a month/, name);
    assert.doesNotMatch(signed, /upgrade/i, name);
    assert.match(await run(name, args, false), /Upgrade to schedule more/, name);
  }
});
