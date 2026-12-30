// Lifetime plans, end to end: AppSumo's signed messages through the real webhook into a real Postgres (up.sh; run with
// npm run test:db). They prove: whatever order messages come in and however often, a workspace ends with the tier its
// buyer has now; a refund takes only that away; Stripe and AppSumo never undo each other; a license works in one
// workspace; and storage stops where the tier says.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import type Stripe from "stripe";

const REST = `http://127.0.0.1:${process.env.TEST_REST_PORT ?? 3998}`;
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const token = (role: string) => {
  const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, exp: Math.floor(Date.now() / 1000) + 86400 })}`;
  return `${h}.${createHmac("sha256", "test-only-secret-test-only-secret-32").update(h).digest("base64url")}`;
};
Object.assign(process.env, {
  NEXT_PUBLIC_SUPABASE_URL: "http://db.local",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: token("anon"),
  SUPABASE_SERVICE_ROLE_KEY: token("service_role"),
  TOKEN_KEY: Buffer.alloc(32).toString("base64"),
  STRIPE_SECRET_KEY: "sk_test_x",
  STRIPE_WEBHOOK_SECRET: "whsec_x",
  STRIPE_PRICE_CREATOR: "price_creator",
  STRIPE_PRICE_CREATOR_YEARLY: "price_creator_year",
  STRIPE_PRICE_PRO: "price_pro",
  STRIPE_PRICE_AGENCY: "price_agency",
  SMTP_HOST: "mail.local",
  APPSUMO_PRIVATE_KEY: "test-private-key",
  APPSUMO_CLIENT_ID: "id",
  APPSUMO_CLIENT_SECRET: "client-secret",
  APP_URL: "https://app.test",
});
const need = createRequire(import.meta.url);
const swap = (id: string, exports: unknown) => void (need.cache[id] = { id, filename: id, loaded: true, exports } as NodeJS.Module);
swap(need.resolve("server-only"), {});
swap(need.resolve("nodemailer"), { createTransport: () => ({ sendMail: async () => undefined }) });

// The database. `down` names the ledger function that fails.
let down: string | null = null;
const real = globalThis.fetch;
const U = "11111111-1111-1111-1111-111111111111";
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const url = new URL(String(u instanceof Request ? u.url : u));
  if (url.host === "appsumo.com") return sumo(url, i);
  if (url.host !== "db.local") throw new Error(`No network in tests: ${url.host}`);
  if (url.pathname.includes("/auth/")) return new Response(JSON.stringify({ id: U, email: "maya@example.test" }), { headers: { "content-type": "application/json" } });
  // Storage has no files.
  if (!url.pathname.startsWith("/rest/v1/")) return new Response("[]", { headers: { "content-type": "application/json" } });
  if (down && url.pathname.endsWith(`/rpc/${down}`)) return new Response('{"message":"blip"}', { status: 500, headers: { "content-type": "application/json" } });
  return real(REST + url.pathname.slice(8) + url.search, i);
}) as typeof fetch;


/** AppSumo's sign-in: one code, good once. */
const asked: string[] = [];
let code: { value: string; key: string } | null = null;
async function sumo(url: URL, i?: RequestInit) {
  const say = (o: object, status = 200) => new Response(JSON.stringify(o), { status });
  if (url.pathname === "/openid/token/") {
    asked.push(String(i?.body));
    return code && JSON.parse(String(i?.body)).code === code.value ? say({ access_token: "tok" }) : say({ error: "invalid_grant" }, 400);
  }
  return url.searchParams.get("access_token") === "tok" ? say({ license_key: code!.key, status: "active", scopes: ["read_license"] }) : say({}, 401);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- one bag for the modules, loaded after the env is set
let m: any;
const db = () => m.server.adminClient();
const ok = <T>(r: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
};
const errors: string[] = [];
const log = { error: console.error };
before(() => {
  m = {
    ...(need("../../src/lib/billing") as object),
    ...(need("../../src/lib/credits") as object),
    ...(need("../../src/lib/appsumo") as object),
    ...(need("../../src/lib/storage") as object),
    ...(need("../../src/lib/xLimits") as object),
    media: need("../../src/lib/media"),
    server: need("../../src/lib/supabase/server"),
    hook: need("../../src/app/api/appsumo/webhook/route"),
  };
  console.error = (...a: unknown[]) => void errors.push(a.map(String).join(" "));
});
after(() => void Object.assign(console, log));
beforeEach(async () => {
  down = null;
  errors.length = 0;
  ok(await db().from("appsumo_licenses").delete().neq("license_key", "").select("license_key"));
  ok(await db().from("workspaces").delete().neq("name", "").select("id"));
});

const workspace = async (o: object = {}) => ok<{ id: string }>(await db().from("workspaces").insert({ name: "Life", plan: "free", trial_ends_at: null, ...o }).select("id").single()).id;
let clock = Date.now();
type Ev = { event: string; license_key: string; tier?: number; created_at?: number; [k: string]: unknown };
const post = async (body: string, o: { key?: string; at?: number } = {}) => {
  const at = String(o.at ?? Date.now());
  const sig = createHmac("sha256", o.key ?? "test-private-key").update(at).update(body).digest("hex");
  const r = (await m.hook.POST(new Request("http://app.local/api/appsumo/webhook", { method: "POST", body, headers: { "x-appsumo-timestamp": at, "x-appsumo-signature": sig } }))) as Response;
  return { status: r.status, body: await r.json() };
};
const say = async (e: Ev) => {
  const r = await post(JSON.stringify({ created_at: ++clock, ...e }));
  assert.deepEqual(r, { status: 200, body: { success: true, event: e.event } });
};
const tier = async (ws: string) => ok<{ appsumo_tier: number | null }>(await db().from("workspaces").select("appsumo_tier").eq("id", ws).single()).appsumo_tier;
const license = async (key: string) => ok<Record<string, unknown>>(await db().from("appsumo_licenses").select("*").eq("license_key", key).single());
/** Bought, activated and added to a workspace. */
const owner = async (t: number, o: object = {}) => {
  const ws = await workspace(o);
  const key = randomUUID();
  await say({ event: "purchase", license_key: key, tier: t });
  await say({ event: "activate", license_key: key, tier: t });
  await m.linkLicense(key, ws);
  return { ws, key };
};

test("a buyer gets their tier, and it beats a trial that's still running", async () => {
  const { ws } = await owner(2, { trial_ends_at: new Date(Date.now() + 5 * 86400000).toISOString() });
  assert.equal(await tier(ws), 2);
  const p = await m.limitsOf(ws);
  assert.deepEqual([p.name, p.channels, p.xPosts, p.storageGb], ["AppSumo Tier 2", 40, 30, 15]);
  const c = await m.creditsOf(ws);
  assert.deepEqual([c.plan, c.ai, c.left], ["appsumo_2", true, 0], "AI is on, paid with credits they buy");
  const v = await m.planView(ws);
  assert.deepEqual([v.name, v.trial, v.none], ["AppSumo Tier 2", false, false]);
});

test("a buyer who gets here before AppSumo's message has their plan once it comes", async () => {
  const ws = await workspace();
  const key = randomUUID();
  await m.linkLicense(key, ws);
  assert.equal(await tier(ws), null);
  await say({ event: "purchase", license_key: key, tier: 3 });
  assert.equal(await tier(ws), 3);
  await say({ event: "activate", license_key: key, tier: 3 });
  assert.equal(await tier(ws), 3);
});

test("an upgrade brings a new key, which takes the workspace; the old key's end changes nothing", async () => {
  const { ws, key } = await owner(1);
  const next = randomUUID();
  await say({ event: "upgrade", license_key: next, prev_license_key: key, tier: 3 });
  assert.equal(await tier(ws), 3);
  await say({ event: "deactivate", license_key: key, tier: 1 });
  assert.equal(await tier(ws), 3);
  assert.deepEqual([(await license(key)).status, (await license(key)).replaced_by, (await license(next)).workspace_id], ["deactivated", next, ws]);
  const last = randomUUID();
  await say({ event: "downgrade", license_key: last, prev_license_key: next, tier: 2 });
  assert.equal(await tier(ws), 2);
});

test("messages that come late, twice or after what replaced them change nothing", async () => {
  const { ws, key } = await owner(1);
  const [b, c] = [randomUUID(), randomUUID()];
  const up = { event: "upgrade", license_key: b, prev_license_key: key, tier: 2, created_at: ++clock };
  await say(up);
  await say(up);
  assert.equal(await tier(ws), 2);
  await say({ event: "upgrade", license_key: c, prev_license_key: b, tier: 4 });
  await say(up);
  await say({ event: "activate", license_key: key, tier: 1 });
  assert.equal(await tier(ws), 4);
  // Refunded, then an activate that was made earlier arrives. Same time: the end wins.
  const at = ++clock;
  await say({ event: "deactivate", license_key: c, tier: 4, created_at: at });
  await say({ event: "activate", license_key: c, tier: 4, created_at: at - 1 });
  await say({ event: "activate", license_key: c, tier: 4, created_at: at });
  assert.equal(await tier(ws), null);
});

test("the same key can change tier, and stays on", async () => {
  const { ws, key } = await owner(1);
  await say({ event: "upgrade", license_key: key, prev_license_key: key, tier: 2 });
  assert.deepEqual([await tier(ws), (await license(key)).status], [2, "active"]);
});

test("a refund takes the plan away and leaves everything else", async () => {
  const { ws, key } = await owner(4);
  await say({ event: "deactivate", license_key: key, extra: { reason: "Refunded" } });
  assert.equal((await m.limitsOf(ws)).channels, 0);
  assert.deepEqual([(await license(key)).workspace_id, (await license(key)).reason], [ws, "Refunded"], "support can still find it");
  await assert.rejects(m.linkLicense(key, ws), /refunded/);
  await assert.rejects(m.assertCanSchedule(ws), /Pick a plan/);
});

test("a license works in one workspace, and a workspace takes one license", async () => {
  const a = await owner(1);
  const b = await owner(2);
  await assert.rejects(m.linkLicense(a.key, b.ws), /another workspace/);
  const spare = randomUUID();
  await say({ event: "purchase", license_key: spare, tier: 4 });
  await assert.rejects(m.linkLicense(spare, b.ws), /already has a lifetime plan/);
  assert.deepEqual([await tier(a.ws), await tier(b.ws)], [1, 2]);
  await m.linkLicense(a.key, a.ws);
});

test("a license upgraded while the page was open still finds its way", async () => {
  const [a, b] = [randomUUID(), randomUUID()];
  await say({ event: "purchase", license_key: a, tier: 1 });
  await say({ event: "upgrade", license_key: b, prev_license_key: a, tier: 2 });
  const ws = await workspace();
  await m.linkLicense(a, ws);
  assert.deepEqual([await tier(ws), (await m.licenseNow(a)).key], [2, b]);
});

test("a refunded license that comes back doesn't push out the one bought since", async () => {
  const { ws, key } = await owner(1);
  await say({ event: "deactivate", license_key: key });
  const b = randomUUID();
  await say({ event: "purchase", license_key: b, tier: 3 });
  await m.linkLicense(b, ws);
  await say({ event: "activate", license_key: key, tier: 1 });
  assert.equal(await tier(ws), 3);
});

test("Stripe never undoes a lifetime plan, and the better of the two counts", async () => {
  const { ws, key } = await owner(3, { stripe_customer_id: "cus_life" });
  const s = m.stripe();
  const list = (rows: object[]) => Object.assign(Promise.resolve({ data: rows }), { async *[Symbol.asyncIterator]() { yield* rows; } });
  const now = Math.floor(Date.now() / 1000);
  const sub = { id: "sub_1", status: "active", created: now, customer: "cus_life", metadata: { workspace_id: ws }, billing_cycle_anchor: now, items: { data: [{ current_period_end: now + 86400, price: { id: "price_creator", recurring: { interval: "month" } } }] } } as unknown as Stripe.Subscription;
  Object.assign(s.subscriptions, { list: () => list([sub]) });
  await m.syncPlan(s, ws, "cus_life");
  const both = await m.limitsOf(ws);
  assert.deepEqual([both.channels, both.xPosts, both.whiteLabel], [100, 100, true]);
  Object.assign(s.subscriptions, { list: () => list([{ ...sub, status: "canceled" }]) });
  await m.syncPlan(s, ws, "cus_life");
  assert.deepEqual([await tier(ws), (await m.limitsOf(ws)).name], [3, "AppSumo Tier 3"]);
  await say({ event: "deactivate", license_key: key });
  assert.equal(await tier(ws), null);
});

test("Tier 1 has no X, and says so", async () => {
  const { ws } = await owner(1);
  await assert.rejects(m.assertCanAddChannel(ws, 1, "x"), /doesn't include X/);
  await m.assertCanAddChannel(ws, 15, "linkedin");
  await assert.rejects(m.assertCanAddChannel(ws, 16, "linkedin"), /15 channels/);
  await assert.rejects(m.assertXRoom(ws, [{ text: "hi", thread: [], settings: {} }], new Date()), /doesn't include X/);
});

test("storage stops at the tier's size, and our own plans have no limit", async () => {
  const { ws } = await owner(1);
  const GB = 1024 ** 3;
  const file = (w: string, size: number) => db().from("media").insert({ workspace_id: w, path: `${w}/${randomUUID()}`, name: "a.mp4", mime: "video/mp4", size }).select("id");
  for (let i = 0; i < 4; i++) ok(await file(ws, GB));
  await m.assertStorage(ws, GB);
  await assert.rejects(m.assertStorage(ws, GB + 1), /5 GB of storage/);
  await assert.rejects(m.media.saveMadeFile(ws, U, Buffer.alloc(0), "x.pdf", "application/pdf").then(() => file(ws, GB)).then(() => m.media.prepareUpload(ws, { name: "a.jpg", type: "image/jpeg", size: 10 })));
  const pro = await workspace({ plan: "pro", plan_status: "active" });
  ok(await file(pro, 2e9));
  await m.assertStorage(pro, 900 * GB);
});

test("a brand's credit limit holds on Tier 4, and on no other tier", async () => {
  for (const [t, held] of [[4, 10], [3, 40]] as const) {
    const { ws } = await owner(t);
    await m.grantBought(ws, `topup:${randomUUID()}`, 100, "100 credits");
    const b = ok<{ id: string }>(await db().from("brands").insert({ workspace_id: ws, name: "B", credit_limit: 10 }).select("id").single()).id;
    assert.equal(await m.hold({ workspaceId: ws, userId: U, brandId: b }, "gen:1", 40, { tool: "image" }, { partial: true }), held);
  }
});

test("only what AppSumo signed just now counts, and nothing is said to be saved when it wasn't", async () => {
  const key = randomUUID();
  const body = JSON.stringify({ event: "purchase", license_key: key, tier: 4, created_at: ++clock });
  assert.equal((await post(body, { key: "wrong" })).status, 401);
  assert.equal((await post(body, { at: Date.now() - 6 * 60000 })).status, 401);
  assert.deepEqual(ok(await db().from("appsumo_licenses").select("license_key")), []);
  down = "appsumo_event";
  assert.equal((await post(body)).status, 500);
  assert.equal((await post("{")).status, 500);
  down = null;
  assert.equal((await post(body)).status, 200);
  assert.ok(!errors.join(" ").includes(key), "no license key in the logs");
});

test("AppSumo's own checks are marked and touch no workspace", async () => {
  await say({ event: "activate", license_key: "test-key", tier: 1, test: true });
  assert.deepEqual([(await license("test-key")).test, (await license("test-key")).workspace_id], [true, null]);
  await say({ event: "renewed", license_key: "test-key" });
});

test("a code from AppSumo becomes a ticket that lasts a week, and works once", async () => {
  const key = randomUUID();
  code = { value: "abc", key };
  assert.equal(await m.licenseOfCode("abc"), key);
  assert.equal(await m.licenseOfCode("used"), null);
  assert.deepEqual([JSON.parse(asked[0]).redirect_uri, JSON.parse(asked[0]).grant_type], ["https://app.test/appsumo", "authorization_code"]);
  const t = m.ticketFor(key);
  assert.ok(!t.includes(key));
  assert.equal(m.keyOfTicket(t), key);
  assert.equal(m.keyOfTicket(t, Date.now() + 8 * 86400000), null);
  assert.equal(m.keyOfTicket(t.slice(0, -8) + (t.at(-8) === "A" ? "B" : "A") + t.slice(-7)), null, "changed");
  assert.equal(m.keyOfTicket("nonsense"), null);
});
