// Picking a plan during the trial keeps the free days left: the checkout, the plan it opens and the trial emails.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://db.local";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "k";
process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_PRICE_CREATOR = "price_creator";
process.env.SMTP_HOST = "mail.local";
process.env.TOKEN_KEY = "k";

// Files that only load on a server, and the signed-in person, are swapped out.
const need = createRequire(import.meta.url);
const swap = (id: string, exports: unknown) => {
  need.cache[id] = { id, filename: id, loaded: true, exports } as NodeJS.Module;
};
swap(need.resolve("server-only"), {});
swap(need.resolve("../src/lib/session"), { canManage: () => true, getCtx: async () => ({ workspaceId: "w1", workspaceName: "Acme", email: "sam@example.com", role: "owner" }) });

swap(need.resolve("nodemailer"), { createTransport: () => ({ sendMail: async (m: { subject: string; text: string }) => mails.push(`${m.subject}\n${m.text}`) }) });

const HOUR = 3600000;
const DAY = 24 * HOUR;
const inFrom = (ms: number) => new Date(Date.now() + ms).toISOString();
const sec = (iso: string) => Math.floor(Date.parse(iso) / 1000);

type Row = Record<string, unknown>;
/** The workspace now. `listed` is what the email sender's list said, when that's older. */
let row: Row = {};
let listed: Row | null = null;
let mails: string[] = [];
let referred: string | null = null;
const json = (b: unknown, headers = {}) => new Response(JSON.stringify(b), { headers: { "content-type": "application/json", ...headers } });
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const r = new Request(u, i);
  const url = new URL(r.url);
  const table = url.pathname.split("/").pop();
  if (url.pathname.includes("/auth/")) return json({ id: "u1", email: "sam@example.com" });
  if (url.pathname.includes("/rpc/")) return json(null);
  if (r.method === "PATCH" && table === "workspaces") Object.assign(row, await r.json());
  if (r.method === "HEAD") return new Response(null, { headers: { "content-range": "*/0" } });
  if (r.method !== "GET") return new Response(null, { status: 204 });
  if (table === "members") return json(url.searchParams.has("workspace_id") ? [{ user_id: "00000000-0000-4000-8000-000000000001", tips: true, created_at: row.created_at }] : []);
  if (table === "workspace_referrals") return json(referred ? [{ affiliate: referred }] : []);
  if (table !== "workspaces") return json([]);
  if (r.headers.get("accept")?.includes("object")) return json(row);
  return json([url.searchParams.has("deleting_at") ? (listed ?? row) : row]);
}) as typeof fetch;

// Loaded with require, so the swaps above count.
const load = async () => ({
  ...(need("../src/lib/billing") as typeof import("../src/lib/billing")),
  ...(need("../src/app/api/stripe/checkout/route") as typeof import("../src/app/api/stripe/checkout/route")),
  ...(need("../src/lib/nurture") as typeof import("../src/lib/nurture")),
});
const set = (o: Row) => {
  mails = [];
  listed = null;
  row = { id: "w1", name: "Acme", timezone: "UTC", queue: [], plan: "free", plan_status: null, stripe_customer_id: "cus_1", stripe_subscription_id: null, trial_ends_at: null, current_period_end: null, billing_interval: null, credit_anchor: null, old_plans_at: null, created_at: inFrom(-12 * DAY), ...o };
};

type Sent = { subscription_data: { trial_end?: number; metadata?: Row }; line_items: unknown[]; allow_promotion_codes?: boolean; discounts?: unknown[] };
async function buy(body: Row = {}, live: Row[] = []) {
  const { POST, stripe } = await load();
  const s = stripe()!;
  let sent: Sent | null = null;
  Object.assign(s.subscriptions, { list: async () => ({ data: live }) });
  Object.assign(s.checkout.sessions, { list: async () => ({ data: [] }), create: async (o: Sent) => ((sent = o), { url: "https://stripe.test/pay" }) });
  const res = await POST(new Request("http://app.local/api/stripe/checkout", { method: "POST", body: JSON.stringify({ plan: "creator", ...body }) }) as never);
  return { status: res.status, sent: sent as Sent | null };
}

test("the first charge is at the trial's end, 49 hours out at the least, and never after the trial or for a second plan", async () => {
  const { firstChargeAt } = await load();
  const now = Date.parse("2027-01-01T00:00:00Z");
  const at = (h: number) => new Date(now + h * HOUR).toISOString();
  const charge = (h: number, o: { plan?: "free" | "pro"; plan_status?: string | null } = {}) => firstChargeAt({ plan: "free", plan_status: null, trial_ends_at: at(h), ...o }, now)?.toISOString() ?? null;
  assert.equal(charge(240), at(240));
  assert.equal(charge(48), at(49));
  assert.equal(charge(1), at(49));
  assert.equal(charge(0), null);
  assert.equal(charge(-1), null);
  assert.equal(charge(240, { plan: "pro", plan_status: "active" }), null);
  assert.equal(charge(240, { plan_status: "canceled" }), null);
  // A first payment that never went through isn't a plan they had.
  assert.equal(charge(240, { plan_status: "incomplete_expired" }), at(240));
});

test("a plan picked mid-trial is charged when the trial ends, with or without credits", async () => {
  const ends = inFrom(9 * DAY);
  set({ trial_ends_at: ends });
  assert.equal((await buy()).sent?.subscription_data.trial_end, sec(ends));
  const { sent } = await buy({ credits: 1000 });
  assert.equal(sent?.subscription_data.trial_end, sec(ends));
  assert.equal(sent?.line_items.length, 2);
});

test("in the last 48 hours the first charge is 49 hours out", async () => {
  set({ trial_ends_at: inFrom(2 * HOUR) });
  const end = (await buy()).sent!.subscription_data.trial_end!;
  assert.ok(Math.abs(end - (Date.now() + 49 * HOUR) / 1000) < 10);
});

test("after the trial, or after a plan they canceled, they're charged right away; with a plan there's no second checkout", async () => {
  set({ trial_ends_at: inFrom(-DAY) });
  assert.equal((await buy()).sent?.subscription_data.trial_end, undefined);
  set({ trial_ends_at: inFrom(5 * DAY), plan_status: "canceled" });
  assert.equal((await buy()).sent?.subscription_data.trial_end, undefined);
  set({ trial_ends_at: inFrom(5 * DAY) });
  assert.deepEqual(await buy({}, [{ status: "trialing" }]), { status: 409, sent: null });
});

test("a trialing subscription opens the plan, and canceling it ends the plan for good", async () => {
  const { stripe, syncPlan, effectivePlan, firstChargeAt } = await load();
  const s = stripe()!;
  const end = sec(inFrom(5 * DAY));
  const sync = async (status: string) => {
    const sub = { id: "sub_1", status, created: 1, metadata: { workspace_id: "w1" }, billing_cycle_anchor: end, items: { data: [{ current_period_end: end, price: { id: "price_creator", recurring: { interval: "month" } } }] } };
    Object.assign(s.subscriptions, { list: () => (async function* () { yield sub; })() });
    await syncPlan(s, "w1", "cus_1");
    return [row.plan, row.plan_status, effectivePlan(row as never)];
  };
  set({ trial_ends_at: inFrom(-DAY) });
  assert.deepEqual(await sync("trialing"), ["creator", "trialing", "creator"]);
  assert.equal(sec(String(row.current_period_end)), end);
  assert.deepEqual(await sync("active"), ["creator", "active", "creator"]);
  assert.deepEqual(await sync("past_due"), ["creator", "past_due", "creator"]);
  assert.deepEqual(await sync("canceled"), ["free", "canceled", "free"]);
  row.trial_ends_at = inFrom(DAY);
  assert.equal(firstChargeAt(row as never), null);
});

test("credits count their months from a first charge that's still ahead", async () => {
  const { periodFor } = await import("../src/lib/creditRules");
  const p = periodFor({ ai: true, credits: 100, trial: false, anchor: "2027-01-10T00:00:00Z" }, new Date("2027-01-05T00:00:00Z"));
  assert.deepEqual([p.period, p.refillAt], ["2026-12-10", "2027-01-10T00:00:00.000Z"]);
});

test("trial emails stop once a plan is picked, also when it was picked while the list was being sent", async (t) => {
  const { sendNurture } = await load();
  // Emails go out in the daytime.
  const noon = new Date();
  noon.setUTCHours(12, 0, 0, 0);
  t.mock.timers.enable({ apis: ["Date"], now: noon });
  const ending = { trial_ends_at: inFrom(2 * DAY) };
  const over = { trial_ends_at: inFrom(-DAY), created_at: inFrom(-15 * DAY) };
  for (const trial of [ending, over]) {
    set(trial);
    await sendNurture();
    assert.equal(mails.length, 1);
    for (const plan of [{ plan: "creator", plan_status: "trialing" }, { plan: "free", plan_status: "canceled" }]) {
      set({ ...trial, ...plan });
      await sendNurture();
      assert.equal(mails.filter((m) => /trial/i.test(m)).length, 0);
    }
    set({ ...trial, plan: "creator", plan_status: "trialing" });
    listed = { ...row, plan: "free", plan_status: null };
    await sendNurture();
    assert.equal(mails.length, 0);
  }
});

test("a referred workspace's subscription carries its affiliate, with their code on the plan and never on credits", async () => {
  const { stripe } = await load();
  Object.assign(stripe()!.promotionCodes, { list: async () => ({ data: [{ id: "promo_1", active: true, metadata: { affiliate: "anna" } }] }) });
  set({});
  assert.deepEqual((await buy()).sent?.subscription_data.metadata, { workspace_id: "w1" });
  referred = "anna";
  try {
    const plan = (await buy()).sent!;
    assert.deepEqual([plan.subscription_data.metadata, plan.discounts, plan.allow_promotion_codes], [{ workspace_id: "w1", affiliate: "anna" }, [{ promotion_code: "promo_1" }], undefined]);
    const both = (await buy({ credits: 1000 })).sent!;
    assert.deepEqual([both.subscription_data.metadata, both.discounts, both.allow_promotion_codes], [{ workspace_id: "w1", affiliate: "anna" }, undefined, undefined]);
  } finally {
    referred = null;
  }
});
