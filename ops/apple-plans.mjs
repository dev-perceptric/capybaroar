// Sets up the iPhone app's plans in App Store Connect: the three subscriptions, their prices everywhere, the picture
// Apple's reviewers look at, where Apple tells our server about payments, and 16 more days when a payment fails.
// Run from Actions, iPhone app, Run workflow, "Set up the plans". It looks first and only adds what's missing, so it can
// run again. It never changes the price or the name of a plan that's there. Product ids can't be changed or used again.
import { createHash, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const BUNDLE = "com.capybaroar.app";
export const NOTICES = "https://app.capybaroar.com/api/apple/notifications";
// Level 1 is the biggest plan: going up is at once, going down waits until the month ends.
export const PLANS = [
  { product: `${BUNDLE}.agency.monthly`, name: "Agency", usd: 99, level: 1, about: "200 channels, unlimited brands and people" },
  { product: `${BUNDLE}.pro.monthly`, name: "Pro", usd: 49, level: 2, about: "40 channels, 15 brands and client approvals" },
  { product: `${BUNDLE}.creator.monthly`, name: "Creator", usd: 29, level: 3, about: "15 channels, 5 brands and 5 people" },
];
const NOTE = "Sign in, then open More, Plan. The same plans are sold on our website and work on both.";

/** Apple's API takes a pass signed with the key, good for 20 minutes at most. */
export function pass({ keyId, issuer, key }, now = Date.now()) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const t = Math.floor(now / 1000);
  const head = `${part({ alg: "ES256", kid: keyId, typ: "JWT" })}.${part({ iss: issuer, iat: t, exp: t + 900, aud: "appstoreconnect-v1" })}`;
  return `${head}.${sign("sha256", Buffer.from(head), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}

export async function setUp(creds, picture, { base = "https://api.appstoreconnect.apple.com", say = console.log, wait = 5000 } = {}) {
  async function call(method, path, data, tries = 4) {
    const res = await fetch(path.startsWith("http") ? path : base + path, {
      method,
      headers: { authorization: `Bearer ${pass(creds)}`, ...(data ? { "content-type": "application/json" } : {}) },
      body: data ? JSON.stringify({ data }) : undefined,
    });
    const body = await res.text();
    if (res.ok) return body ? JSON.parse(body) : {};
    // Only what's safe to ask twice: looking, and anything Apple turned away for coming too fast.
    if (tries > 1 && (res.status === 429 || (method === "GET" && res.status >= 500))) {
      await new Promise((r) => setTimeout(r, wait));
      return call(method, path, data, tries - 1);
    }
    let why = "";
    try {
      why = JSON.parse(body).errors.map((e) => e.detail || e.title).join(" ");
    } catch {}
    const e = new Error(`${method} ${path.replace(base, "").split("?")[0]}: ${res.status} ${why}`);
    e.status = res.status;
    throw e;
  }
  const all = async (path) => {
    const out = [];
    for (let next = path; next; ) {
      const r = await call("GET", next);
      out.push(...r.data);
      next = r.links?.next;
    }
    return out;
  };
  const maybe = (path) => call("GET", path).then((r) => r.data, (e) => {
    if (e.status === 404) return null;
    throw e;
  });
  const to = (type, id) => ({ data: { type, id } });
  const add = (type, attributes, relationships) => call("POST", `/v1/${type}`, { type, attributes, relationships }).then((r) => r.data);

  const app = (await all(`/v1/apps?filter[bundleId]=${BUNDLE}`)).find((a) => a.attributes.bundleId === BUNDLE);
  if (!app) throw new Error(`No app with the id ${BUNDLE}`);

  const groups = await all(`/v1/apps/${app.id}/subscriptionGroups?limit=200`);
  const group = groups.find((g) => g.attributes.referenceName === "Capybaroar") ?? (await add("subscriptionGroups", { referenceName: "Capybaroar" }, { app: to("apps", app.id) }));
  if (!(await all(`/v1/subscriptionGroups/${group.id}/subscriptionGroupLocalizations`)).length)
    await add("subscriptionGroupLocalizations", { name: "Capybaroar", locale: "en-US" }, { subscriptionGroup: to("subscriptionGroups", group.id) });
  say("The group is there");

  const there = await all(`/v1/subscriptionGroups/${group.id}/subscriptions?limit=200`);
  const places = (await all("/v1/territories?limit=200")).map((t) => ({ type: "territories", id: t.id }));
  for (const plan of PLANS) {
    const sub =
      there.find((s) => s.attributes.productId === plan.product) ??
      (await add("subscriptions", { name: plan.name, productId: plan.product, subscriptionPeriod: "ONE_MONTH", familySharable: false, groupLevel: plan.level, reviewNote: NOTE }, { group: to("subscriptionGroups", group.id) }));
    if (sub.attributes.subscriptionPeriod !== "ONE_MONTH") throw new Error(`${plan.name} isn't monthly in App Store Connect`);
    if (sub.attributes.groupLevel !== plan.level) await call("PATCH", `/v1/subscriptions/${sub.id}`, { type: "subscriptions", id: sub.id, attributes: { groupLevel: plan.level } });
    const mine = { subscription: to("subscriptions", sub.id) };
    if (!(await all(`/v1/subscriptions/${sub.id}/subscriptionLocalizations`)).length) await add("subscriptionLocalizations", { name: plan.name, description: plan.about, locale: "en-US" }, mine);
    if (!(await maybe(`/v1/subscriptions/${sub.id}/subscriptionAvailability`)))
      await add("subscriptionAvailabilities", { availableInNewTerritories: true }, { ...mine, availableTerritories: { data: places } });

    // The price in the US, and what Apple makes of it in every other country's money.
    const place = (x) => x.relationships?.territory?.data?.id;
    const set = await all(`/v1/subscriptions/${sub.id}/prices?include=territory&limit=200`);
    const points = await all(`/v1/subscriptions/${sub.id}/pricePoints?filter[territory]=USA&include=territory&limit=8000`);
    const usa = points.find((p) => Number(p.attributes.customerPrice) === plan.usd);
    if (!usa) {
      const near = points.map((p) => Number(p.attributes.customerPrice)).sort((a, b) => Math.abs(a - plan.usd) - Math.abs(b - plan.usd)).slice(0, 3);
      throw new Error(`Apple has no price of $${plan.usd}. The nearest are ${near.join(", ")}`);
    }
    const now = (await call("GET", `/v1/subscriptions/${sub.id}/prices?filter[territory]=USA&include=subscriptionPricePoint`)).included ?? [];
    if (now.length && !now.some((p) => Number(p.attributes?.customerPrice) === plan.usd)) throw new Error(`${plan.name} has another price in the US already. Nothing was changed`);
    const has = new Set(set.map(place));
    const missing = [usa, ...(await all(`/v1/subscriptionPricePoints/${usa.id}/equalizations?include=territory&limit=8000`))].filter((p) => !has.has(place(p) ?? (p === usa ? "USA" : "")));
    const price = (p) => add("subscriptionPrices", { startDate: null }, { ...mine, subscriptionPricePoint: to("subscriptionPricePoints", p.id) });
    // The US first: Apple wants one price before the rest. Then a few at a time.
    if (missing[0] === usa) await price(missing.shift());
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let p; (p = missing.shift()); ) await price(p);
    }));

    const shot = await maybe(`/v1/subscriptions/${sub.id}/appStoreReviewScreenshot`);
    if (!shot || shot.attributes.assetDeliveryState?.state !== "COMPLETE") {
      if (shot) await call("DELETE", `/v1/subscriptionAppStoreReviewScreenshots/${shot.id}`);
      const made = await add("subscriptionAppStoreReviewScreenshots", { fileName: "plans.png", fileSize: picture.length }, mine);
      for (const o of made.attributes.uploadOperations) {
        const r = await fetch(o.url, { method: o.method, headers: Object.fromEntries(o.requestHeaders.map((h) => [h.name, h.value])), body: picture.subarray(o.offset, o.offset + o.length) });
        if (!r.ok) throw new Error(`The picture didn't upload: ${r.status}`);
      }
      await call("PATCH", `/v1/subscriptionAppStoreReviewScreenshots/${made.id}`, { type: "subscriptionAppStoreReviewScreenshots", id: made.id, attributes: { uploaded: true, sourceFileChecksum: createHash("md5").update(picture).digest("hex") } });
    }
    say(`${plan.name} is there: $${plan.usd} a month`);
  }

  await call("PATCH", `/v1/apps/${app.id}`, { type: "apps", id: app.id, attributes: { subscriptionStatusUrl: NOTICES, subscriptionStatusUrlVersion: "V2", subscriptionStatusUrlForSandbox: NOTICES, subscriptionStatusUrlVersionForSandbox: "V2" } });
  say("Apple tells our server about payments");
  const grace = await maybe(`/v1/apps/${app.id}/subscriptionGracePeriod`);
  if (!grace) return say("Apple has no grace period to turn on yet. Run this again later");
  await call("PATCH", `/v1/subscriptionGracePeriods/${grace.id}`, { type: "subscriptionGracePeriods", id: grace.id, attributes: { optIn: true, sandboxOptIn: true, duration: "SIXTEEN_DAYS", renewalType: "ALL_RENEWALS" } });
  say("A failed payment gets 16 more days");
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { APPLE_KEY_ID: keyId, APPLE_ISSUER_ID: issuer, APPLE_KEY: key } = process.env;
  if (!keyId || !issuer || !key) {
    console.log("::error::The Apple key isn't in Settings, Environments, app-store yet");
    process.exit(1);
  }
  await setUp({ keyId: keyId.trim(), issuer: issuer.trim(), key }, readFileSync(new URL("../apps/mobile/store/plans.png", import.meta.url))).catch((e) => {
    console.log(`::error::${e.message}`);
    process.exit(1);
  });
}
