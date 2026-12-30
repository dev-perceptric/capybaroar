// AppSumo's messages. They prove: only what AppSumo signed in the last 5 minutes is believed, with AppSumo's own example;
// a message is read as the tier it means; and what we don't sell changes nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readEvent, signedByAppsumo, tierOf } from "../src/lib/appsumoRules";
import { plansAhead, tiersAhead } from "../src/lib/perks";
import { LIFETIME, PLANS, better } from "../src/lib/plans";
import { GB, room, sizeText } from "../src/lib/storageRules";

// The example in AppSumo's docs (webhook security).
const KEY = "c73455d8-0f64-4354-bd64-1f454a227104";
const AT = 1625165884119;
const RAW = Buffer.from('{"license_key":"3794577c-3dbc-11ec-9bbc-0242ac130002","event":"purchase","event_timestamp":1625165884119,"created_at":1625165884100,"license_status":"inactive","tier":1,"extra":{"reason":"Purchased by customer"}}');
const SIG = "461692dfb71bd544a78f38c5896886a7c3326611d55d15dc5f5231c6a377e5c3";

test("AppSumo's own example passes, and nothing changed does", () => {
  assert.equal(signedByAppsumo(RAW, String(AT), SIG, KEY, AT), true);
  assert.equal(signedByAppsumo(Buffer.concat([RAW, Buffer.from(" ")]), String(AT), SIG, KEY, AT), false, "the body");
  assert.equal(signedByAppsumo(RAW, String(AT + 1), SIG, KEY, AT), false, "the time");
  assert.equal(signedByAppsumo(RAW, String(AT), SIG.replace("4", "5"), KEY, AT), false, "the signature");
  assert.equal(signedByAppsumo(RAW, String(AT), "zz", KEY, AT), false);
  assert.equal(signedByAppsumo(RAW, String(AT), null, KEY, AT), false);
  assert.equal(signedByAppsumo(RAW, null, SIG, KEY, AT), false);
});

test("without our key nothing is believed, not even a signature made with an empty one", () => {
  for (const key of [undefined, ""]) assert.equal(signedByAppsumo(RAW, String(AT), createHmac("sha256", "").update(String(AT)).update(RAW).digest("hex"), key, AT), false);
});

test("a message is refused more than 5 minutes off, either way", () => {
  for (const [off, ok] of [[299_000, true], [301_000, false], [-299_000, true], [-301_000, false]] as const) assert.equal(signedByAppsumo(RAW, String(AT), SIG, KEY, AT + off), ok, String(off));
  const odd = createHmac("sha256", KEY).update("soon").update(RAW).digest("hex");
  assert.equal(signedByAppsumo(RAW, "soon", odd, KEY, AT), false, "a time that isn't a number");
});

test("a message is read as what it means", () => {
  assert.deepEqual(readEvent(JSON.parse(RAW.toString())), { key: "3794577c-3dbc-11ec-9bbc-0242ac130002", event: "purchase", at: 1625165884100, rank: 0, tier: 1, plan: null, reason: "Purchased by customer", prev: null, test: false });
  const up = readEvent({ license_key: "b", prev_license_key: "a", event: "upgrade", created_at: 5, tier: 2, partner_plan_name: "Tier 3", test: true })!;
  assert.deepEqual([up.prev, up.tier, up.test], ["a", 3, true], "the plan's name goes first");
  assert.equal(tierOf("Something else", 2), 2);
  assert.equal(tierOf("AppSumo Tier 4", 1), 4);
});

test("what we don't sell changes nothing, and what we can't read is an error", () => {
  for (const b of [null, {}, { event: "renewed", license_key: "a" }, { event: "past_due" }, { event: "constructor" }, { event: "migrate", license_key: "a", parent_license_key: "p" }]) assert.equal(readEvent(b), null);
  assert.throws(() => readEvent({ event: "purchase", tier: 1, created_at: 1 }), /license key/);
  assert.throws(() => readEvent({ event: "purchase", license_key: "a", tier: 9, created_at: 1 }), /tier/);
  assert.throws(() => readEvent({ event: "purchase", license_key: "a", tier: 1 }), /time/);
  assert.equal(readEvent({ event: "deactivate", license_key: "a", created_at: 1 })?.tier, null, "a refund needs no tier");
});

test("someone on a tier sees the tiers above it, without a price", () => {
  const t1 = tiersAhead(1);
  assert.deepEqual(t1.map((p) => [p.name, p.price]), [["AppSumo Tier 2", null], ["AppSumo Tier 3", null], ["AppSumo Tier 4", null]]);
  assert.ok(t1[0].perks.some((k) => k.key === "reports") && t1[0].perks.some((k) => k.key === "approvals"));
  assert.deepEqual(tiersAhead(4), []);
});

test("nothing a lifetime plan has is shown as locked to someone who also pays", () => {
  const keys = plansAhead(PLANS, "creator", better(PLANS.creator, LIFETIME[3])).flatMap((p) => p.perks.map((k) => k.key));
  for (const k of ["reports", "approvals", "whiteLabel"] as const) assert.ok(!keys.includes(k), k);
  assert.ok(keys.includes("brandLimits"));
});

test("storage: the last byte fits, one more doesn't", () => {
  assert.equal(room(5 * GB - 10, 10, 5 * GB), true);
  assert.equal(room(5 * GB - 10, 11, 5 * GB), false);
  assert.deepEqual([sizeText(0), sizeText(1), sizeText(1.29 * GB)], ["0 MB", "1 MB", "1.2 GB"]);
});
