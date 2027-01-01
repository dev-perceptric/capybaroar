// The marketing site's prices (site/build/sell.json) are the prices people pay in the app: every creative engine is
// listed once with its real name and cost, and the plans and credit packs match what checkout sells.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MODELS } from "../src/lib/genRules";
import { PACKS, TRIAL_CREDITS, WRITE_CREDITS } from "../src/lib/creditRules";
import { PLANS } from "../src/lib/plans";

type Engine = { id: string; name: string; credits: number; seconds?: number; chars?: number };
const site = JSON.parse(readFileSync("site/build/sell.json", "utf8")) as { plans: { id: string; name: string; price: number; yearly: number; accounts: number; xAccounts: number; xPosts: number; people: number | null; brands: number | null }[]; free: number; write: number; packs: unknown[]; groups: { engines: Engine[] }[] };
const engines = site.groups.flatMap((g) => g.engines);

test("the site lists every creative engine in the app, once, by its real name", () => {
  const list = (xs: { id: string; name: string }[]) => xs.map((x) => `${x.id} ${x.name}`).sort();
  assert.deepEqual(list(engines), list(MODELS));
});

test("each engine costs what the site says", () => {
  for (const e of engines) {
    const cost = { prompt: "x".repeat(e.chars ?? 300), seconds: e.seconds ?? 30 } as Parameters<(typeof MODELS)[number]["credits"]>[0];
    assert.equal(MODELS.find((m) => m.id === e.id)!.credits(cost), e.credits, e.name);
  }
});

test("the credit packs match checkout", () => {
  assert.deepEqual(site.packs, PACKS.map((p) => ({ credits: p.credits, price: p.price })));
  assert.equal(site.free, TRIAL_CREDITS);
  assert.equal(site.write, WRITE_CREDITS);
});

test("the plans match the ones the app sells", () => {
  const sold = Object.entries(PLANS).filter(([, p]) => p.sold);
  assert.deepEqual(site.plans.map(({ id, name, price, yearly, accounts, xAccounts, xPosts, people, brands }) => ({ id, name, price, yearly, accounts, xAccounts, xPosts, people, brands })), sold.map(([id, p]) => ({ id, name: p.name, price: p.price, yearly: p.yearly, accounts: p.channels, xAccounts: p.xAccounts, xPosts: p.xPosts, people: p.members, brands: p.brands })));
});
