import "server-only";
import type Stripe from "stripe";
import { adminClient } from "./supabase/server";
import { isLive, pickSubscription, planFields, stripe, syncPlan } from "./billing";
import { grantAutoCharge, grantSession } from "./credits";
import { must } from "./must";
import { trackError } from "./opsdb";

/** Adds one payment's credits if they're missing, and says so. */
async function late(id: string, grant: () => Promise<boolean>) {
  try {
    if (await grant()) await trackError(new Error(`Credits from ${id} were paid but never added: added now`), "credits");
  } catch (e) {
    await trackError(new Error(`Credits from ${id} are paid but couldn't be added: ${e instanceof Error ? e.message : e}`), "credits");
  }
}

/**
 * Hourly: what people pay for in Stripe against what they have here. An event that never arrived, or arrived while we
 * were down, is put right within the hour, and we hear about it. Also adds bought credits from the last 3 days, from
 * Checkout and automatic top-ups, that were paid but never added. One that fails never holds up the next.
 */
export async function reconcilePlans() {
  const s = stripe();
  if (!s) return;
  const db = adminClient();
  const { data } = must(await db.from("workspaces").select("id, plan, plan_status, stripe_customer_id, stripe_subscription_id, current_period_end, billing_interval, credit_anchor").not("stripe_customer_id", "is", null));
  const byCustomer = new Map<string, Stripe.Subscription[]>();
  for await (const x of s.subscriptions.list({ limit: 100 })) {
    const c = typeof x.customer === "string" ? x.customer : x.customer.id;
    byCustomer.set(c, [...(byCustomer.get(c) ?? []), x]);
  }
  for (const w of data ?? []) {
    try {
      const subs = (byCustomer.get(w.stripe_customer_id as string) ?? []).filter((x) => !x.metadata?.workspace_id || x.metadata.workspace_id === w.id);
      if (subs.filter((x) => isLive(x.status)).length > 1) await trackError(new Error(`Workspace ${w.id} pays for more than one plan`), "plans");
      const { sub, plan } = pickSubscription(subs);
      const want = planFields(sub, plan);
      const at = (t: unknown) => (t ? Date.parse(String(t)) : null);
      const right = plan
        ? w.plan === plan && w.plan_status === want.plan_status && w.stripe_subscription_id === want.stripe_subscription_id && w.billing_interval === want.billing_interval && at(w.current_period_end) === at(want.current_period_end) && at(w.credit_anchor) === at(want.credit_anchor)
        : !w.stripe_subscription_id;
      if (right) continue;
      await syncPlan(s, w.id as string, w.stripe_customer_id as string);
      await trackError(new Error(w.plan === (plan ?? "free") ? `Workspace ${w.id} had old billing details for the plan ${w.plan}: put right` : `Workspace ${w.id} had the plan ${w.plan} and pays for ${plan ?? "none"}: put right`), "plans");
    } catch (e) {
      await trackError(e, "plans");
    }
  }
  const since = Math.floor(Date.now() / 1000) - 3 * 86400;
  for await (const cs of s.checkout.sessions.list({ created: { gte: since }, status: "complete", limit: 100 })) {
    // The last few minutes are the webhook's.
    if (cs.created > Date.now() / 1000 - 600) continue;
    await late(cs.id, () => grantSession(cs));
  }
  for await (const pi of s.paymentIntents.list({ created: { gte: since }, limit: 100 })) {
    if (pi.created > Date.now() / 1000 - 600) continue;
    await late(pi.id, () => grantAutoCharge(pi));
  }
}
