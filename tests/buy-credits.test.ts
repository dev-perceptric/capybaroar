import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

// Buying credits on a trial: who can, whose Stripe customer pays, and what happens to the credits when the trial ends.
// The database is a stand-in that holds one workspace and its bought credits.
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://db.local";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "k";
process.env.SUPABASE_SERVICE_ROLE_KEY = "k";


// These files only load on a server, so the guard is swapped out.
const need = createRequire(import.meta.url);
const guard = need.resolve("server-only");
need.cache[guard] = { id: guard, filename: guard, loaded: true, exports: {} } as NodeJS.Module;

const LATER = "2099-01-01T00:00:00Z";
const row: Record<string, unknown> = {};
const set = (o: object) => {
  for (const k of Object.keys(row)) delete row[k];
  Object.assign(row, { plan: "free", plan_status: null, stripe_customer_id: null, stripe_subscription_id: null, trial_ends_at: null, current_period_end: null, credit_anchor: null, created_at: "2027-01-10T00:00:00Z", old_plans_at: null }, o);
};
const json = (b: unknown) => new Response(JSON.stringify(b), { headers: { "content-type": "application/json" } });
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const r = new Request(u, i);
  const path = new URL(r.url).pathname;
  if (path.endsWith("/rpc/credit_left")) return json([{ plan: 0, bought: 1000 }]);
  if (path.includes("/rpc/")) return json(true);
  if (!path.endsWith("/workspaces")) return json([]);
  if (r.method === "PATCH") {
    Object.assign(row, await r.json());
    return new Response(null, { status: 204 });
  }
  return json(r.headers.get("accept")?.includes("object") ? row : [row]);
}) as typeof fetch;

const load = async () => ({ ...(await import("../src/lib/billing")), ...(await import("../src/lib/credits")) });

test("people on a trial or a paid plan can buy credits; without a plan they can't", async () => {
  const { canBuyCredits } = await load();
  assert.equal(canBuyCredits({ plan: "free", trial_ends_at: LATER, old_plans_at: null }), true);
  assert.equal(canBuyCredits({ plan: "creator", trial_ends_at: null, old_plans_at: null }), true);
  assert.equal(canBuyCredits({ plan: "free", trial_ends_at: "2020-01-01T00:00:00Z", old_plans_at: null }), false);
  assert.equal(canBuyCredits({ plan: "free", trial_ends_at: null, old_plans_at: "2027-01-05T00:00:00Z" }), false);
});

test("checkout on a trial makes one Stripe customer, charges the picked pack and doesn't save the card", async () => {
  const { getBilling, packCheckout } = await load();
  const { packOf } = await import("../src/lib/creditRules");
  type Sent = { customer: string; line_items: { price_data: { unit_amount: number } }[]; metadata: { credits: string; workspace_id: string }; payment_intent_data: { setup_future_usage?: string } };
  const sent: Sent[] = [];
  let made = 0;
  const s = {
    customers: { create: async () => ({ id: `cus_${++made}` }) },
    checkout: { sessions: { create: async (o: Sent) => (sent.push(o), { url: "https://checkout.example/1" }) } },
  } as never;
  const who = { workspaceId: "w", workspaceName: "Test", email: "a@example.com" };
  const buy = async (credits: number) => packCheckout(s, await getBilling("w"), who, packOf(credits)!);
  set({ trial_ends_at: LATER });
  assert.equal(await buy(5000), "https://checkout.example/1");
  await buy(1000);
  // The plan they pick later is paid by the same customer, and from then on the card is kept for top-ups.
  Object.assign(row, { plan: "creator", trial_ends_at: null });
  await buy(1000);
  assert.equal(made, 1);
  assert.deepEqual(
    sent.map((o) => [o.customer, o.line_items[0].price_data.unit_amount, o.metadata.credits, o.metadata.workspace_id, o.payment_intent_data.setup_future_usage]),
    [
      ["cus_1", 5000, "5000", "w", undefined],
      ["cus_1", 1000, "1000", "w", undefined],
      ["cus_1", 1000, "1000", "w", "off_session"],
    ],
  );
});

test("bought credits work on the trial, wait when it ends and come back with a plan", async () => {
  const { creditsOf } = await load();
  const now = async () => {
    const c = await creditsOf("w");
    return [c.bought, c.waiting];
  };
  set({ trial_ends_at: LATER });
  assert.deepEqual(await now(), [1000, 0]);
  set({ trial_ends_at: "2020-01-01T00:00:00Z" });
  assert.deepEqual(await now(), [0, 1000]);
  set({ plan: "creator", stripe_subscription_id: "s1" });
  assert.deepEqual(await now(), [1000, 0]);
});

test("automatic top-up needs a paid plan, because a trial has no card saved for it", async () => {
  const { setAutoTopUp } = await load();
  set({ trial_ends_at: LATER });
  await assert.rejects(setAutoTopUp("w", 1000, 2), /paid plans/);
  set({ plan: "creator" });
  await assert.rejects(setAutoTopUp("w", 100, 2), /Pick a pack/);
  await setAutoTopUp("w", 1000, 2);
  assert.equal(row.auto_topup_pack, 1000);
});
