// Credits bought with a plan, and the plan picked on the site. They prove: the Stripe webhook adds the credits of a
// plan's first bill once it's paid and never before, a plan alone adds none, and a pick from the site's link keeps only
// plans and amounts we sell.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import Stripe from "stripe";
import { asPick } from "../src/lib/planPick";
import { worth } from "../src/lib/packWorth";

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://db.local";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "k";
process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";

const need = createRequire(import.meta.url);
const guard = need.resolve("server-only");
need.cache[guard] = { id: guard, filename: guard, loaded: true, exports: {} } as NodeJS.Module;

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
let grants: Record<string, unknown>[] = [];
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const r = new Request(u, i);
  if (r.url.includes("/rpc/credit_grant")) {
    grants.push(await r.json());
    return json(true);
  }
  // Everything else (reading the subscription and the plan) is down: the credits still have to arrive, and the answer is
  // 500 so Stripe sends the event again for the plan.
  return json({ error: { message: "down" } }, 400);
}) as typeof fetch;

const send = async (session: object) => {
  grants = [];
  const body = JSON.stringify({ id: "evt_1", object: "event", type: "checkout.session.completed", data: { object: { id: "cs_1", object: "checkout.session", subscription: "sub_1", client_reference_id: "w1", ...session } } });
  const s = new Stripe("sk_test_x");
  const { POST } = await import("../src/app/api/stripe/webhook/route");
  const res = await POST(new Request("http://app.local/api/stripe/webhook", { method: "POST", body, headers: { "stripe-signature": s.webhooks.generateTestHeaderString({ payload: body, secret: "whsec_x" }) } }) as never);
  return [res.status, grants.map((g) => [g.ws, g.p_key, g.p_amount, g.p_bucket])];
};
const credits = { workspace_id: "w1", kind: "credits", credits: "1000" };

test("credits on a plan's first bill are added when it's paid, even if reading the plan fails", async () => {
  assert.deepEqual(await send({ mode: "subscription", payment_status: "paid", metadata: credits }), [500, [["w1", "topup:cs_1", 1000, "bought"]]]);
});

test("nothing is added for an unpaid bill, an amount we don't sell or a plan alone", async () => {
  assert.deepEqual(await send({ mode: "subscription", payment_status: "unpaid", metadata: credits }), [500, []]);
  assert.deepEqual(await send({ mode: "subscription", payment_status: "paid", metadata: { ...credits, credits: "1001" } }), [500, []]);
  assert.deepEqual(await send({ mode: "subscription", payment_status: "paid", metadata: {} }), [500, []]);
});

test("a $1 top-up still works on its own", async () => {
  assert.deepEqual(await send({ mode: "payment", subscription: null, payment_status: "paid", metadata: { ...credits, credits: "100" } }), [200, [["w1", "topup:cs_1", 100, "bought"]]]);
});

test("a pick from the site keeps only what we sell", () => {
  assert.deepEqual(asPick({ plan: "pro", billing: "year", credits: "1000" }), { plan: "pro", interval: "year", credits: 1000 });
  assert.deepEqual(asPick({ plan: "agency" }), { plan: "agency", interval: "month", credits: 0 });
  assert.equal(asPick({ plan: "pro", credits: "999" })!.credits, 0);
  assert.equal(asPick({ plan: "solo", credits: "1000" }), null);
  assert.equal(asPick({}), null);
});

test("what an amount makes is rounded down, and a dollar isn't a video", () => {
  assert.deepEqual([100, 1000, 20000].map(worth), [{ pictures: 16, videos: 0 }, { pictures: 160, videos: 5 }, { pictures: 3300, videos: 110 }]);
});
