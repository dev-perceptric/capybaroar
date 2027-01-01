// ops/apple-plans.mjs against a stand-in for App Store Connect: what it adds, and that a second run adds nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { generateKeyPairSync, randomUUID, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
// @ts-expect-error -- a plain script, run by GitHub without a build
import { NOTICES, PLANS, setUp } from "../ops/apple-plans.mjs";
import { APPLE_PRODUCTS } from "../src/lib/appleRules";
import { PLANS as SOLD } from "../src/lib/plans";

type Row = { type: string; id: string; attributes: Record<string, unknown>; relationships?: Record<string, { data: { id: string } | { id: string }[] }> };
const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const creds = { keyId: "K", issuer: "I", key: privateKey.export({ type: "pkcs8", format: "pem" }) };
const silent = { say: () => undefined, wait: 1 };

async function apple(prices = [28.99, 29, 49, 99]) {
  const rows: Row[] = [];
  const writes: string[] = [];
  let slow = true;
  let url = "";
  const of = (type: string, rel: string, id: string) => rows.filter((r) => r.type === type && (r.relationships?.[rel]?.data as { id: string })?.id === id);
  const point = (usd: string, t: string) => ({ type: "subscriptionPricePoints", id: `${usd}-${t}`, attributes: { customerPrice: usd }, relationships: { territory: { data: { type: "territories", id: t } } } });
  const server = createServer(async (q, res) => {
    const u = new URL(q.url!, url);
    const chunks: Buffer[] = [];
    for await (const c of q) chunks.push(c as Buffer);
    const send = (status: number, body?: unknown) => void res.writeHead(status).end(body ? JSON.stringify(body) : undefined);
    if (u.pathname === "/upload") return (writes.push(`upload ${Buffer.concat(chunks).length}`), send(200));
    const [head, body, sig] = (q.headers.authorization ?? "").slice(7).split(".");
    if (!verify("sha256", Buffer.from(`${head}.${body}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url"))) return send(401, { errors: [{ detail: "no" }] });
    const [, , type, id, sub] = u.pathname.split("/");
    if (q.method === "GET") {
      if (type === "territories") return send(200, { data: ["USA", "FRA", "JPN"].map((t) => ({ type, id: t })) });
      if (type === "apps" && !id) return send(200, { data: [{ type, id: "app", attributes: { bundleId: "com.capybaroar.app" } }] });
      if (sub === "subscriptionGroups") return send(200, { data: of(sub, "app", id) });
      if (sub === "subscriptionGroupLocalizations") return send(200, { data: of(sub, "subscriptionGroup", id) });
      if (sub === "subscriptions") return send(200, { data: of(sub, "group", id) });
      if (sub === "subscriptionLocalizations") return send(200, { data: of(sub, "subscription", id) });
      if (sub === "subscriptionGracePeriod") return send(200, { data: { type: "subscriptionGracePeriods", id: "grace", attributes: {} } });
      if (sub === "pricePoints") return send(200, { data: prices.map((p) => point(p.toFixed(2), "USA")) });
      if (sub === "equalizations") return send(200, { data: ["FRA", "JPN"].map((t) => point(id.split("-")[0], t)) });
      if (sub === "prices" && u.searchParams.has("filter[territory]")) {
        const ids = of("subscriptionPrices", "subscription", id).map((p) => (p.relationships!.subscriptionPricePoint.data as { id: string }).id).filter((x) => x.endsWith("-USA"));
        return send(200, { data: [], included: ids.map((x) => point(x.split("-")[0], "USA")) });
      }
      if (sub === "prices")
        return send(200, { data: of("subscriptionPrices", "subscription", id).map((p) => ({ ...p, relationships: { ...p.relationships, territory: { data: { id: (p.relationships!.subscriptionPricePoint.data as { id: string }).id.split("-")[1] } } } })) });
      const one = of(sub === "appStoreReviewScreenshot" ? "subscriptionAppStoreReviewScreenshots" : "subscriptionAvailabilities", "subscription", id)[0];
      return one ? send(200, { data: one }) : send(404, { errors: [{ detail: "none" }] });
    }
    const { data } = JSON.parse(Buffer.concat(chunks).toString()) as { data: Row };
    if (q.method === "POST" && type === "subscriptionPrices" && slow) return ((slow = false), send(429, { errors: [{ detail: "too fast" }] }));
    writes.push(`${q.method} ${type}`);
    if (q.method === "PATCH") {
      const row = rows.find((r) => r.id === id);
      if (row && data.attributes.uploaded) row.attributes.assetDeliveryState = { state: "COMPLETE" };
      else rows.push({ ...data, type: `patched ${type}` });
      return send(200, { data });
    }
    const row = { ...data, id: randomUUID(), attributes: { ...data.attributes } };
    if (type === "subscriptionAppStoreReviewScreenshots") row.attributes.uploadOperations = [{ method: "PUT", url: `${url}/upload`, offset: 0, length: 3, requestHeaders: [] }, { method: "PUT", url: `${url}/upload`, offset: 3, length: 2, requestHeaders: [] }];
    rows.push(row);
    send(201, { data: row });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { rows, writes, run: () => setUp(creds, Buffer.from("12345"), { ...silent, base: url }), close: () => server.close() };
}

test("the plans match what we sell, and fit Apple's limits", () => {
  for (const [plan, product] of Object.entries(APPLE_PRODUCTS)) {
    const p = PLANS.find((x: { product: string }) => x.product === product);
    assert.equal(p.name, SOLD[plan as keyof typeof SOLD].name);
    assert.ok(p.about.length <= 45 && p.name.length <= 30);
  }
  assert.equal(PLANS.length, Object.keys(APPLE_PRODUCTS).length);
  const site = readFileSync(new URL("../src/lib/plans.ts", import.meta.url), "utf8");
  for (const p of PLANS) assert.match(site, new RegExp(`\\b${p.usd}\\b`), `${p.name} costs the same on the web`);
});

test("everything is added once, in the right place and at the right price", async () => {
  const a = await apple();
  try {
    await a.run();
    const subs = a.rows.filter((r) => r.type === "subscriptions");
    assert.deepEqual(subs.map((s) => [s.attributes.name, s.attributes.groupLevel, s.attributes.subscriptionPeriod]), [["Agency", 1, "ONE_MONTH"], ["Pro", 2, "ONE_MONTH"], ["Creator", 3, "ONE_MONTH"]]);
    const paid = a.rows.filter((r) => r.type === "subscriptionPrices").map((r) => (r.relationships!.subscriptionPricePoint.data as { id: string }).id).sort();
    assert.deepEqual(paid, ["29.00", "49.00", "99.00"].flatMap((p) => ["FRA", "JPN", "USA"].map((t) => `${p}-${t}`)));
    const urls = a.rows.find((r) => r.type === "patched apps")!.attributes;
    assert.deepEqual([urls.subscriptionStatusUrl, urls.subscriptionStatusUrlForSandbox, urls.subscriptionStatusUrlVersion], [NOTICES, NOTICES, "V2"]);
    assert.equal(a.rows.find((r) => r.type === "patched subscriptionGracePeriods")!.attributes.duration, "SIXTEEN_DAYS");
    assert.deepEqual(a.writes.filter((w) => w.startsWith("upload")), Array(3).fill(["upload 3", "upload 2"]).flat());
    a.writes.length = 0;
    await a.run();
    assert.deepEqual(a.writes, ["PATCH apps", "PATCH subscriptionGracePeriods"], "a second run adds nothing");
  } finally {
    a.close();
  }
});

test("a price Apple doesn't have, or another one that's set, stops it", async () => {
  const a = await apple([28.99, 98.99]);
  await assert.rejects(a.run(), /no price of \$99.*98\.99/);
  assert.equal(a.rows.filter((r) => r.type === "subscriptionPrices").length, 0);
  a.close();
  const b = await apple();
  await b.run();
  (b.rows.find((r) => r.type === "subscriptionPrices" && (r.relationships!.subscriptionPricePoint.data as { id: string }).id === "49.00-USA")!.relationships!.subscriptionPricePoint.data as { id: string }).id = "28.99-USA";
  await assert.rejects(b.run(), /Pro has another price/);
  b.close();
});
