import "server-only";
import { bad, isObject } from "../api/input";
import { readTransaction, savePurchase } from "../apple";
import { APPLE_PRODUCTS, type AppleSub } from "../appleRules";
import { effectivePlan, getBilling, trialDaysLeft } from "../billing";
import { must } from "../must";
import { PLANS, planTable, type Plan, type PlanId } from "../plans";
import { canManage } from "../session";
import { adminClient } from "../supabase/server";
import { noClients, type MobileCtx } from "./http";

// The plan as the iPhone app shows and sells it. Prices come from the App Store, never from here.

const many = (n: number | null, one: string, more: string) => (n == null ? `Unlimited ${more}` : `${n} ${n === 1 ? one : more}`);

/** What a plan comes with, in the web's words (BillingSection.tsx). */
const facts = (p: Plan) => [
  many(p.channels, "channel", "channels"),
  many(p.members, "person", "people"),
  many(p.brands, "brand", "brands"),
  `${many(p.xAccounts, "X account", "X accounts")}, ${p.xPosts.toLocaleString("en-US")} X posts a month`,
  ...(p.postsPerMonth == null ? ["Unlimited posts"] : []),
  ...(p.approvals ? ["Client approvals"] : []),
  ...(p.reports ? ["Reports by link, PDF and email"] : []),
  ...(p.whiteLabel ? ["Your logo on reports"] : []),
  ...(p.brandLimits ? ["A credit limit for each brand"] : []),
];

export async function planInfo(ctx: MobileCtx) {
  noClients(ctx);
  const db = adminClient();
  const ws = await getBilling(ctx.workspaceId);
  const [{ count, error }, apple] = await Promise.all([
    db.from("channels").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspaceId),
    ws.apple_subscription_id ? db.from("apple_subscriptions").select("renews").eq("id", ws.apple_subscription_id).eq("workspace_id", ctx.workspaceId).maybeSingle().then((r) => must(r).data as Pick<AppleSub, "renews"> | null) : null,
  ]);
  if (error) throw new Error(error.message);
  const id = effectivePlan(ws);
  const own = planTable(ws)[id];
  const by = ws.apple_subscription_id ? "apple" : ws.stripe_subscription_id ? "stripe" : null;
  const days = trialDaysLeft(ws);
  const have = count ?? 0;
  return {
    plan: { id, name: own.name, billed_by: by, trial_days: days, ended: id === "free" && !own.channels, past_due: ws.plan_status === "past_due", period_end: by ? ws.current_period_end : null, renews: apple ? apple.renews : true, facts: id === "free" ? [] : facts(own) },
    // One plan at a time, so nobody pays twice. A plan from Apple is changed on Apple's own page.
    can_buy: canManage(ctx.role) && ws.plan === "free",
    can_manage: canManage(ctx.role),
    /** Goes into the purchase, and Apple signs it: that's how we know which workspace it's for. */
    account_token: ctx.workspaceId,
    plans: (Object.keys(APPLE_PRODUCTS) as PlanId[]).map((p) => ({
      id: p,
      name: PLANS[p].name,
      product_id: APPLE_PRODUCTS[p]!,
      facts: facts(PLANS[p]),
      // A trial can have more accounts than the plan they pick: say so before they pay.
      problem: have > PLANS[p].channels ? `${PLANS[p].name} has ${PLANS[p].channels} channels and you have ${have} connected. Remove ${have - PLANS[p].channels} or pick a bigger plan.` : null,
    })),
  };
}

/** A purchase from the phone. It counts for the workspace Apple signed it for, whichever one is open in the app. */
export async function takePurchase(ctx: MobileCtx, body: unknown): Promise<{ here: boolean }> {
  const jws = isObject(body) ? body.transaction : null;
  if (typeof jws !== "string" || !jws || jws.length > 50000) throw bad("transaction must be Apple's signed transaction");
  return { here: (await savePurchase(await readTransaction(jws), { here: ctx.workspaceId })) === ctx.workspaceId };
}
