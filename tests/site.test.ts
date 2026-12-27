// The marketing site's prices (site/build/sell.json) are the prices people pay in the app: every creative engine is
// listed once with its real name and cost, and the credit packs match what checkout sells.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MODELS } from "../src/lib/genRules";
import { PACKS } from "../src/lib/creditRules";

type Engine = { id: string; name: string; credits: number; seconds?: number; chars?: number };
const site = JSON.parse(readFileSync("site/build/sell.json", "utf8")) as { packs: unknown[]; groups: { engines: Engine[] }[] };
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
});
