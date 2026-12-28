import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { isLive, stripe, syncPlan, workspaceOfSubscription } from "@/lib/billing";
import { grantAutoCharge, grantSession } from "@/lib/credits";
import { trackError } from "@/lib/opsdb";
import { adminClient } from "@/lib/supabase/server";
import { must } from "@/lib/must";
import { SYSTEM, record } from "@/lib/auditActor";

const planOf = async (workspaceId: string) => {
  const { data } = must(await adminClient().from("workspaces").select("plan, plan_status, billing_interval").eq("id", workspaceId).maybeSingle());
  return data as { plan: string; plan_status: string | null; billing_interval: string | null } | null;
};

/** Writes the plan, then the audit log's billing.plan_changed when the plan, its status or its interval moved. */
async function apply(s: Stripe, sub: Stripe.Subscription, hint?: string | null) {
  const ws = await workspaceOfSubscription(sub, hint);
  if (!ws) return console.error("stripe: no workspace for subscription", sub.id);
  const before = await planOf(ws);
  // Deleted since. Nobody here can cancel it, and it would go on being charged: we do it by hand.
  if (!before && isLive(sub.status)) return trackError(new Error(`Subscription ${sub.id} is paid for workspace ${ws}, which is gone: cancel it in Stripe`), "stripe webhook");
  await syncPlan(s, ws, typeof sub.customer === "string" ? sub.customer : sub.customer.id);
  const after = await planOf(ws).catch(() => null);
  if (!before || !after || (after.plan === before.plan && after.plan_status === before.plan_status && after.billing_interval === before.billing_interval)) return;
  await record(
    { workspaceId: ws, action: "billing.plan_changed", target: { type: "plan", label: after.plan }, meta: { from: before.plan, to: after.plan, status: after.plan_status, interval: after.billing_interval } },
    SYSTEM,
  );
}

// Stripe events. Anything that fails answers 500, so Stripe sends the event again (for three days), and we hear about
// it. Each event re-reads every subscription of the customer from Stripe, so replays and out-of-order deliveries end
// at the same, current state. Credit packs are granted once per payment (the ledger's key), so a replayed event never
// adds them twice. What still slips through is put right hourly (reconcile.ts).
export async function POST(request: NextRequest) {
  const s = stripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secret) return NextResponse.json({ error: "Billing isn't set up" }, { status: 503 });
  const raw = await request.text();
  let event: Stripe.Event;
  try {
    event = await s.webhooks.constructEventAsync(raw, request.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }
  let failed: unknown = null;
  // Each part on its own: a hiccup with the plan can't lose the credits, or the other way round.
  const attempt = (work: () => Promise<unknown>) =>
    work().catch((e) => {
      failed = e ?? new Error("failed");
      console.error("stripe webhook", event.type, event.id, e);
      void trackError(e, `stripe webhook: ${event.type}`);
    });
  // completed comes before the money for a bank payment; async_payment_succeeded says it arrived.
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const cs = event.data.object;
    await attempt(() => grantSession(cs));
    const subId = typeof cs.subscription === "string" ? cs.subscription : cs.subscription?.id;
    if (cs.mode === "subscription" && subId) await attempt(async () => apply(s, await s.subscriptions.retrieve(subId), cs.client_reference_id));
  } else if (event.type === "payment_intent.succeeded") {
    // Automatic top-ups (credits.ts) are charged off-session; this grants them if the charge's own answer was lost.
    const pi = event.data.object;
    await attempt(() => grantAutoCharge(pi));
  } else if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const sub = event.data.object;
    await attempt(() => apply(s, sub));
  }
  return failed ? NextResponse.json({ error: "Try again" }, { status: 500 }) : NextResponse.json({ received: true });
}
