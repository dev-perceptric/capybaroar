// Plans bought in the iPhone app (src/lib/appleRules.ts), and that only Apple's own signature counts (src/lib/apple.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { X509Certificate, generateKeyPairSync, sign } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { APPLE_APP_ID, APPLE_BUNDLE, APPLE_PRODUCTS, appleCounts, appleFields, pickApple, planOfProduct, type AppleSub } from "../src/lib/appleRules";
import { APPLE_ROOT } from "../src/lib/appleRoot";
import { PLANS } from "../src/lib/plans";

const need = createRequire(import.meta.url);
const only = need.resolve("server-only");
need.cache[only] = { id: only, filename: only, loaded: true, exports: {} } as NodeJS.Module;

const NOW = Date.parse("2027-02-01T00:00:00Z");
const DAY = 86400000;
const iso = (ms: number) => new Date(NOW + ms).toISOString();
const sub = (o: Partial<AppleSub> = {}): AppleSub => ({ id: "1", workspace_id: "w", product_id: APPLE_PRODUCTS.pro!, environment: "Production", started_at: iso(-40 * DAY), expires_at: iso(5 * DAY), grace_until: null, revoked_at: null, ended_at: null, renews: true, ...o });

test("every plan we sell is in the App Store, and nothing else is", () => {
  const sold = Object.entries(PLANS).filter(([, p]) => p.sold).map(([id]) => id);
  assert.deepEqual(Object.keys(APPLE_PRODUCTS), sold);
  for (const [plan, product] of Object.entries(APPLE_PRODUCTS)) assert.equal(planOfProduct(product), plan);
  assert.equal(planOfProduct("com.capybaroar.app.gold"), null);
});

test("the app and the server mean the same app", () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../apps/mobile/${f}`, import.meta.url), "utf8"));
  assert.equal(read("app.json").expo.ios.bundleIdentifier, APPLE_BUNDLE);
  assert.equal(Number(read("eas.json").submit.production.ios.ascAppId), APPLE_APP_ID);
});

test("when a subscription counts", () => {
  assert.equal(appleCounts(sub(), NOW), true);
  assert.equal(appleCounts(sub({ expires_at: iso(-3600000) }), NOW), true, "a renewal a little late");
  assert.equal(appleCounts(sub({ expires_at: iso(-3600000), renews: false }), NOW), false, "turned off");
  assert.equal(appleCounts(sub({ expires_at: iso(-3600000), ended_at: iso(-1000) }), NOW), false, "Apple says it's over");
  assert.equal(appleCounts(sub({ expires_at: iso(-2 * DAY) }), NOW), false);
  assert.equal(appleCounts(sub({ expires_at: iso(-2 * DAY), grace_until: iso(DAY) }), NOW), true, "grace period");
  assert.equal(appleCounts(sub({ revoked_at: iso(-1000) }), NOW), false, "paid back");
  assert.equal(appleCounts(sub({ environment: "Sandbox", expires_at: iso(-3600000) }), NOW), false, "a test purchase ends quickly");
  assert.equal(appleCounts(sub({ product_id: "x" }), NOW), false);
});

test("the plan written on the workspace", () => {
  const big = sub({ id: "2", product_id: APPLE_PRODUCTS.agency! });
  assert.equal(pickApple([sub(), big], NOW)?.sub.id, "2");
  assert.equal(pickApple([sub({ revoked_at: iso(0) })], NOW), null);
  assert.deepEqual(appleFields(pickApple([sub()], NOW), NOW), { plan: "pro", plan_status: "active", apple_subscription_id: "1", current_period_end: iso(5 * DAY), billing_interval: "month", credit_anchor: iso(-40 * DAY) });
  assert.equal(appleFields(pickApple([sub({ expires_at: iso(-DAY), grace_until: iso(DAY) })], NOW), NOW).plan_status, "past_due");
  assert.deepEqual([appleFields(null).plan, appleFields(null).apple_subscription_id], ["free", null]);
});

test("the root certificate is Apple's", () => {
  const c = new X509Certificate(APPLE_ROOT);
  assert.equal(c.fingerprint256, "63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79");
  assert.match(c.subject, /Apple Root CA - G3/);
});

test("a purchase Apple didn't sign is refused", async () => {
  const { readTransaction } = await import("../src/lib/apple");
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const body = { bundleId: APPLE_BUNDLE, environment: "Sandbox", productId: APPLE_PRODUCTS.agency, originalTransactionId: "1", transactionId: "1", signedDate: Date.now(), expiresDate: Date.now() + DAY };
  const forge = (header: object) => {
    const head = `${b64(header)}.${b64(body)}`;
    return `${head}.${sign("sha256", Buffer.from(head), { key: privateKey, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
  };
  const root = APPLE_ROOT.toString("base64");
  for (const jws of [forge({ alg: "ES256", x5c: [root, root, root] }), forge({ alg: "ES256" }), forge({ alg: "none", x5c: [] }), "eyJ.eyJ.x", "nonsense"])
    await assert.rejects(readTransaction(jws), /couldn't check that purchase/);
});
