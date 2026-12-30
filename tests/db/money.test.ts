// Money, end to end: the app's own code on a real Postgres and PostgREST (up.sh; run with npm run test:db), with Stripe
// played by a stand-in. They prove: what's paid for arrives once, whatever fails on the way; nothing is charged twice;
// credits come from where they were held; a limit people can no longer change no longer holds them back; and a deleted
// workspace can't be paid for. The plan behind them is docs/money-test-plan.md.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { createRequire } from "node:module";
import Stripe from "stripe";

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
});
const need = createRequire(import.meta.url);
const swap = (id: string, exports: unknown) => void (need.cache[id] = { id, filename: id, loaded: true, exports } as NodeJS.Module);
swap(need.resolve("server-only"), {});
let mails: string[] = [];
swap(need.resolve("nodemailer"), { createTransport: () => ({ sendMail: async (x: { subject: string; text: string }) => void mails.push(`${x.subject}\n${x.text}`) }) });

// The database. `down` names the ledger function that fails.
let down: string | null = null;
const real = globalThis.fetch;
const U = "11111111-1111-1111-1111-111111111111";
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const url = new URL(String(u instanceof Request ? u.url : u));
  if (url.host !== "db.local") throw new Error(`No network in tests: ${url.host}`);
  if (url.pathname.includes("/auth/")) return new Response(JSON.stringify({ id: U, email: "maya@example.test" }), { headers: { "content-type": "application/json" } });
  // Storage has no files.
  if (!url.pathname.startsWith("/rest/v1/")) return new Response("[]", { headers: { "content-type": "application/json" } });
  if (down && url.pathname.endsWith(`/rpc/${down}`)) return new Response('{"message":"blip"}', { status: 500, headers: { "content-type": "application/json" } });
  return real(REST + url.pathname.slice(8) + url.search, i);
}) as typeof fetch;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- one bag for the modules, loaded after the env is set
let m: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the stand-in answers only what each test needs
let s: any;
const db = () => m.server.adminClient();
const ok = <T>(r: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
};
const HOUR = 3600000;
const DAY = 24 * HOUR;
const iso = (ms: number) => new Date(Date.now() + ms).toISOString();
const sec = (ms = 0) => Math.floor((Date.now() + ms) / 1000);

/** Stripe's side: what a customer has, and every charge. A repeated idempotency key answers as Stripe does. */
type Pi = { id: string; customer?: string; status: string; amount: number; created: number; metadata: Record<string, string> };
const bank = { subs: [] as object[], sessions: [] as object[], charges: [] as Pi[], keys: new Map<string, { params: string; out: Pi | Error }>(), decline: null as string | null, offline: false, expired: [] as string[], canceled: [] as string[], pm: "pm_1" };
const list = <T>(rows: T[]) => Object.assign(Promise.resolve({ data: rows }), { async *[Symbol.asyncIterator]() { yield* rows; } });
const stripeError = (type: string, message: string) => Object.assign(new Error(message), { type });

const errors: string[] = [];
const log = { error: console.error, log: console.log };
before(async () => {
  m = {
    ...(need("../../src/lib/billing") as object),
    ...(need("../../src/lib/credits") as object),
    ...(need("../../src/lib/reconcile") as object),
    server: need("../../src/lib/supabase/server"),
    del: need("../../src/lib/workspaceDelete"),
    webhook: need("../../src/app/api/stripe/webhook/route"),
  };
  s = m.stripe();
  Object.assign(s.customers, { retrieve: async () => ({ id: "cus", invoice_settings: { default_payment_method: bank.pm } }) });
  Object.assign(s.subscriptions, { list: () => list(bank.subs), retrieve: async (id: string) => bank.subs.find((x) => (x as { id: string }).id === id), cancel: async (id: string) => void bank.canceled.push(id) });
  Object.assign(s.checkout.sessions, {
    list: (o: { status?: string }) => list(bank.sessions.filter((x) => !o.status || (x as { status: string }).status === o.status)),
    expire: async (id: string) => void bank.expired.push(id),
  });
  Object.assign(s.paymentIntents, {
    list: (o: { customer?: string }) => list(bank.charges.filter((c) => !o.customer || c.customer === o.customer)),
    create: async (o: { amount: number; customer: string; metadata: Record<string, string> }, { idempotencyKey: k }: { idempotencyKey: string }) => {
      if (bank.offline) throw stripeError("StripeConnectionError", "An error occurred with our connection to Stripe.");
      const params = JSON.stringify(o);
      const had = bank.keys.get(k);
      if (had && had.params !== params) throw stripeError("StripeIdempotencyError", "Keys for idempotent requests can only be used with the same parameters they were first used with.");
      const out: Pi | Error = had?.out ?? (bank.decline ? stripeError("StripeCardError", bank.decline) : { id: `pi_${bank.charges.length + 1}_${Date.now()}`, customer: o.customer, status: "succeeded", amount: o.amount, created: sec(-HOUR), metadata: o.metadata });
      if (!had) {
        bank.keys.set(k, { params, out });
        if (!(out instanceof Error)) bank.charges.push(out);
      }
      if (out instanceof Error) throw out;
      return out;
    },
  });
  console.error = (...a: unknown[]) => void errors.push(a.map(String).join(" "));
  console.log = (...a: unknown[]) => void errors.push(a.map(String).join(" "));
});
after(() => void Object.assign(console, log));
beforeEach(async () => {
  down = null;
  // Nothing left from the test before: the hourly check reads every workspace.
  ok(await db().from("workspaces").delete().neq("name", "").select("id"));
  ok(await db().from("app_errors").delete().neq("message", "").select("message"));
  mails = [];
  errors.length = 0;
  Object.assign(bank, { subs: [], sessions: [], charges: [], keys: new Map(), decline: null, offline: false, expired: [], canceled: [], pm: "pm_1" });
});

let n = 0;
const workspace = async (o: object = {}) => {
  const w = ok<{ id: string }>(await db().from("workspaces").insert({ name: "Money", plan: "pro", plan_status: "active", trial_ends_at: null, stripe_customer_id: `cus_${Date.now()}_${++n}`, stripe_subscription_id: `sub_${n}`, billing_interval: "month", ...o }).select("id").single());
  ok(await db().from("members").insert({ workspace_id: w.id, user_id: U, role: "owner" }).select("role"));
  return w.id;
};
const change = async (id: string, o: object) => void ok(await db().from("workspaces").update(o).eq("id", id).select("id"));
const row = async (id: string) => ok<Record<string, unknown>>(await db().from("workspaces").select("*").eq("id", id).single());
const buy = (ws: string, credits: number, key = `topup:cs_${++n}`) => m.grantBought(ws, key, credits, `${credits} credits`);
const who = (workspaceId: string, brandId: string | null = null) => ({ workspaceId, userId: U, brandId });
/** What we heard about (trackError keeps the words in app_errors). */
const told = async (words: string) => ok<unknown[]>(await db().from("app_errors").select("message").like("message", `%${words}%`)).length > 0;
const left = async (ws: string) => (await m.creditsOf(ws)).left as number;
const sub = (ws: string, o: object = {}) => ({ id: "sub_live", status: "active", created: sec(-DAY), customer: `cus_of_${ws}`, metadata: { workspace_id: ws }, billing_cycle_anchor: sec(-DAY), items: { data: [{ current_period_end: sec(29 * DAY), price: { id: "price_pro", recurring: { interval: "month" } } }] }, ...o });
const send = async (type: string, object: object) => {
  const body = JSON.stringify({ id: "evt", object: "event", type, data: { object } });
  const signature = new Stripe("sk_test_x").webhooks.generateTestHeaderString({ payload: body, secret: "whsec_x" });
  return ((await m.webhook.POST(new Request("http://app.local/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": signature } }))) as Response).status;
};

// Credits: where they come from

test("C1: an action that started on the trial is paid by the trial, also when the trial ends before it does", async () => {
  const ws = await workspace({ plan: "free", plan_status: null, trial_ends_at: iso(DAY) });
  await buy(ws, 100);
  assert.equal(await left(ws), 150);
  await m.hold(who(ws), "gen:c1", 40, { tool: "image" });
  await change(ws, { trial_ends_at: iso(-1000) });
  assert.equal(await m.settle(ws, "gen:c1", 40), 40);
  assert.equal((await m.creditsOf(ws)).waiting, 100, "the credits they paid for are untouched");
});

test("C2: an action that runs over a refill is paid from the month it started in", async () => {
  const ws = await workspace({ old_plans_at: iso(0), credit_anchor: iso(-40 * DAY) });
  await m.creditsOf(ws);
  await m.hold(who(ws), "gen:c2", 500, { tool: "video" });
  // The next month's refill.
  await change(ws, { credit_anchor: iso(-1000) });
  assert.equal(await left(ws), 2500);
  await m.settle(ws, "gen:c2", 500);
  assert.equal(await left(ws), 2500, "the new month still has all its credits");
});

test("C2b: an agent message that held in two months is paid from both", async () => {
  const ws = await workspace({ old_plans_at: iso(0), credit_anchor: iso(-40 * DAY) });
  await m.creditsOf(ws);
  await m.hold(who(ws), "gen:used", 2400, { tool: "video" });
  await m.settle(ws, "gen:used", 2400);
  assert.equal(await m.hold(who(ws), "agent:c2b", 200, { tool: "agent" }, { partial: true }), 100);
  await change(ws, { credit_anchor: iso(-1000) });
  assert.equal(await m.hold(who(ws), "agent:c2b", 200, { tool: "agent" }, { partial: true, seq: 1 }), 200);
  assert.equal(await m.settle(ws, "agent:c2b", 250), 250);
  assert.equal(await m.settle(ws, "agent:c2b", 250), 250);
  assert.equal(await left(ws), 2350);
});

test("C3: a failed action gives everything back, an agent is charged what it used over several holds", async () => {
  const ws = await workspace();
  await buy(ws, 500);
  await assert.rejects(m.withCredits(who(ws), { tool: "rewrite" }, 4, async () => Promise.reject(new Error("no"))), /no/);
  assert.equal(await left(ws), 500);
  await m.hold(who(ws), "agent:c3", 200, { tool: "agent" }, { partial: true });
  await m.hold(who(ws), "agent:c3", 200, { tool: "agent" }, { partial: true, seq: 1 });
  assert.equal(await m.settle(ws, "agent:c3", 230), 230);
  assert.equal(await m.settle(ws, "agent:c3", 230), 230);
  assert.equal(await left(ws), 270);
});

test("C4: 30 actions at once never spend more than there is", async () => {
  const ws = await workspace();
  await buy(ws, 100);
  const all = await Promise.allSettled(Array.from({ length: 30 }, () => m.withCredits(who(ws), { tool: "image" }, 10, async () => 1)));
  assert.equal(all.filter((x) => x.status === "fulfilled").length, 10);
  assert.equal(await left(ws), 0);
});

// Brand limits

test("B1: a brand's limit holds on Agency, and stops holding on a plan that can't change it", async () => {
  const ws = await workspace({ plan: "agency" });
  await buy(ws, 1000);
  const b = ok<{ id: string }>(await db().from("brands").insert({ workspace_id: ws, name: "B", credit_limit: 10 }).select("id").single());
  await assert.rejects(m.hold(who(ws, b.id), "gen:b1", 20, { tool: "image" }), /this brand has 10 left/);
  await change(ws, { plan: "pro" });
  await assert.rejects(m.setBrandLimit(ws, b.id, 50), /brand limits/);
  assert.equal(await m.hold(who(ws, b.id), "gen:b1b", 20, { tool: "image" }), 20);
  assert.equal(await m.settle(ws, "gen:b1b", 20), 20);
  // Back on Agency the limit is there again.
  await change(ws, { plan: "agency" });
  await assert.rejects(m.hold(who(ws, b.id), "gen:b1c", 1, { tool: "image" }), /used its credits/);
});

// Automatic top-ups

const wantsTopUp = async (o: object = {}) => {
  const ws = await workspace({ auto_topup_pack: 1000, auto_topup_max: 2, topup_wanted_at: iso(0), ...o });
  return ws;
};
const again = async (ws: string) => {
  await change(ws, { topup_wanted_at: iso(0) });
  await m.runAutoTopUps();
};

test("T1: a low balance buys one pack, up to the most a month", async () => {
  const ws = await wantsTopUp();
  await m.runAutoTopUps();
  assert.equal(await left(ws), 1000);
  await again(ws);
  assert.equal(bank.charges.length, 1, "not low any more");
  await m.hold(who(ws), "gen:t1", 900, { tool: "video" });
  await again(ws);
  await m.hold(who(ws), "gen:t1b", 1000, { tool: "video" });
  await again(ws);
  assert.deepEqual(bank.charges.map((c) => c.amount), [1000, 1000], "two a month at the most");
});

test("T2: a paid top-up whose credits couldn't be saved isn't called a failed payment, and arrives later without a second charge", async () => {
  const ws = await wantsTopUp();
  down = "credit_grant";
  await m.runAutoTopUps();
  assert.equal(bank.charges.length, 1);
  assert.equal(mails.length, 0, "the card was charged, so no email that says it wasn't");
  down = null;
  await m.runAutoTopUps();
  assert.equal(await left(ws), 1000);
  assert.equal(bank.charges.length, 1);
});

test("T3: when Stripe can't be reached the top-up waits and is tried again", async () => {
  const ws = await wantsTopUp();
  bank.offline = true;
  await m.runAutoTopUps();
  assert.equal(mails.length, 0);
  bank.offline = false;
  await m.runAutoTopUps();
  assert.equal(await left(ws), 1000);
});

test("T4: after a declined card, a new card or another amount works the same day", async () => {
  const ws = await wantsTopUp();
  bank.decline = "Your card was declined.";
  await m.runAutoTopUps();
  assert.match(mails[0], /didn't go through[\s\S]*declined/);
  assert.equal((await row(ws)).topup_wanted_at, null, "a declined card isn't tried again on its own");
  bank.decline = null;
  bank.pm = "pm_2";
  await again(ws);
  assert.equal(await left(ws), 1000);

  const other = await wantsTopUp();
  bank.decline = "Your card was declined.";
  await m.runAutoTopUps();
  bank.decline = null;
  await change(other, { auto_topup_pack: 5000 });
  await again(other);
  assert.equal(await left(other), 5000);
});

test("T4b: a lost charge is found before a new one is made, also after the card changed", async () => {
  const ws = await wantsTopUp();
  down = "credit_grant";
  await m.runAutoTopUps();
  down = null;
  bank.pm = "pm_2";
  await m.runAutoTopUps();
  assert.equal(await left(ws), 1000);
  assert.equal(bank.charges.length, 1);
});

test("T5: a top-up that was paid but never added is added by the hourly check, once", async () => {
  const ws = await workspace({ stripe_subscription_id: null });
  bank.charges.push({ id: "pi_lost", status: "succeeded", amount: 1000, created: sec(-HOUR), metadata: { workspace_id: ws, kind: "auto_credits", credits: "1000" } });
  await m.reconcilePlans();
  await m.reconcilePlans();
  assert.equal(await left(ws), 1000);
  assert.equal(await send("payment_intent.succeeded", { ...bank.charges[0], object: "payment_intent" }), 200);
  assert.equal(await left(ws), 1000);
});

// The hourly check

const paid = (id: string, ws: string, credits = 1000, o: object = {}) => ({ id, status: "complete", payment_status: "paid", mode: "payment", created: sec(-HOUR), metadata: { workspace_id: ws, kind: "credits", credits: String(credits) }, ...o });

test("R1: one payment that can't be added doesn't hold up everyone else's", async () => {
  const ws = await workspace({ stripe_subscription_id: null });
  // Paid by a workspace that has been deleted since.
  bank.sessions.push(paid("cs_gone", "22222222-2222-4222-8222-222222222222"), paid("cs_fine", ws));
  await m.reconcilePlans().catch(() => undefined);
  assert.equal(await left(ws), 1000);
  assert.ok(await told("cs_gone"), "and we hear about the one that failed");
});

test("R2: a renewal and a move to yearly whose events never came are put right", async () => {
  const end = sec(29 * DAY);
  const ws = await workspace({ stripe_subscription_id: "sub_live", current_period_end: iso(-DAY), credit_anchor: iso(-DAY) });
  bank.subs.push(sub(ws, { customer: (await row(ws)).stripe_customer_id, items: { data: [{ current_period_end: end, price: { id: "price_creator_year", recurring: { interval: "year" } } }] } }));
  await m.reconcilePlans();
  const r = await row(ws);
  assert.deepEqual([r.plan, r.billing_interval], ["creator", "year"]);
  // Only the renewal date moved.
  await change(ws, { current_period_end: iso(-DAY) });
  await m.reconcilePlans();
  assert.equal(Date.parse(String((await row(ws)).current_period_end)) / 1000, end);
  // Only the interval moved.
  await change(ws, { billing_interval: "month" });
  await m.reconcilePlans();
  assert.equal((await row(ws)).billing_interval, "year");
});

test("R3: a workspace that's right is left alone", async () => {
  const ws = await workspace();
  const live = sub(ws, { customer: (await row(ws)).stripe_customer_id });
  bank.subs.push(live);
  await m.reconcilePlans();
  await change(ws, { name: "Untouched" });
  const before = await row(ws);
  let writes = 0;
  const list = s.subscriptions.list;
  // syncPlan asks for one customer's subscriptions; the check itself asks for all.
  s.subscriptions.list = (o: { customer?: string }) => ((writes += o.customer ? 1 : 0), list(o));
  await m.reconcilePlans();
  s.subscriptions.list = list;
  assert.equal(writes, 0);
  assert.deepEqual(await row(ws), before);
});

// The webhook

test("W1: a replayed payment adds its credits once; an unpaid one adds none until the money comes", async () => {
  const ws = await workspace();
  const cs = { ...paid("cs_w1", ws), object: "checkout.session", client_reference_id: ws };
  assert.equal(await send("checkout.session.completed", { ...cs, payment_status: "unpaid" }), 200);
  assert.equal(await left(ws), 0);
  assert.equal(await send("checkout.session.async_payment_succeeded", cs), 200);
  assert.equal(await send("checkout.session.async_payment_succeeded", cs), 200);
  assert.equal(await left(ws), 1000);
});

test("W2: an old subscription ending never takes away the one they're on", async () => {
  const ws = await workspace();
  const old = sub(ws, { id: "sub_old", status: "canceled", created: sec(-90 * DAY), object: "subscription" });
  bank.subs.push(old, sub(ws));
  assert.equal(await send("customer.subscription.deleted", old), 200);
  assert.deepEqual([(await row(ws)).plan, (await row(ws)).stripe_subscription_id], ["pro", "sub_live"]);
});

test("W3: canceling ends the plan, and bought credits wait for the next one", async () => {
  const ws = await workspace();
  await buy(ws, 300);
  const gone = sub(ws, { status: "canceled", object: "subscription" });
  bank.subs.push(gone);
  assert.equal(await send("customer.subscription.deleted", gone), 200, errors.join());
  const c = await m.creditsOf(ws);
  assert.deepEqual([c.plan, c.left, c.waiting], ["free", 0, 300]);
  await assert.rejects(m.hold(who(ws), "gen:w3", 1, { tool: "image" }), /doesn't include AI/);
});

test("W4: a subscription for a workspace that's gone is heard about, not taken in silence", async () => {
  const ghost = sub("22222222-2222-4222-8222-222222222222", { object: "subscription" });
  bank.subs.push(ghost);
  await send("customer.subscription.created", ghost);
  assert.ok(await told("Subscription sub_live is paid for workspace"));
});

// Deleting

test("D1: deleting a workspace closes its open checkouts and cancels its plans", async () => {
  const ws = await workspace();
  bank.subs.push(sub(ws));
  bank.sessions.push({ id: "cs_open", status: "open", mode: "subscription" }, { id: "cs_open_credits", status: "open", mode: "payment" });
  await m.del.runWorkspaceDelete({ workspaceId: ws });
  assert.ok(bank.canceled.includes("sub_live"));
  assert.deepEqual(bank.expired, ["cs_open", "cs_open_credits"]);
});

// The usage list

test("U1: the usage file has every action, not only the first 1,000 entries", async () => {
  const ws = await workspace();
  await buy(ws, 100000);
  const rows = Array.from({ length: 1500 }, (_, i) => ({ workspace_id: ws, key: `gen:u${i}`, kind: "charge", bucket: "plan", period: "x", amount: -1, tool: "image" }));
  for (let i = 0; i < rows.length; i += 500) ok(await db().from("credit_entries").insert(rows.slice(i, i + 500)).select("id"));
  assert.equal((await m.usageOf(ws, 5000)).length, 1501);
});
