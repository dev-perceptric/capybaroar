import "server-only";
import { Environment, SignedDataVerifier, VerificationException, type JWSRenewalInfoDecodedPayload, type JWSTransactionDecodedPayload } from "@apple/app-store-server-library";
import { ApiError, isId } from "./api/input";
import { APPLE_ROOT } from "./appleRoot";
import { APPLE_APP_ID, APPLE_BUNDLE, appleFields, pickApple, planOfProduct, type AppleSub } from "./appleRules";
import { SYSTEM, record } from "./auditActor";
import { must } from "./must";
import { trackError } from "./opsdb";
import { ANY_WORKSPACE } from "./supabase/guard";
import { adminClient } from "./supabase/server";

// Plans bought in the iPhone app. The app and Apple's own messages both bring a purchase signed by Apple, so nothing
// here trusts the phone and no Apple key is needed. The workspace is in the signed purchase too (appAccountToken).

/** TestFlight and App Review buy in Apple's sandbox, for free, against this same server, so both are read. Only people
 *  on our own team or TestFlight list can make a sandbox purchase of this app. */
const verifiers = [Environment.PRODUCTION, Environment.SANDBOX].map((e) => new SignedDataVerifier([APPLE_ROOT], false, e, APPLE_BUNDLE, APPLE_APP_ID));

/** Reads something Apple signed for this app. Anything else is refused. Tests replace `signed.read`. */
export const signed = {
  async read<T>(what: (v: SignedDataVerifier) => Promise<T>): Promise<T> {
    let last: unknown;
    for (const v of verifiers) {
      try {
        return await what(v);
      } catch (e) {
        last = e;
        // It may be from the other environment: the next one decides.
        if (!(e instanceof VerificationException)) break;
      }
    }
    if (last instanceof VerificationException) throw new ApiError(400, "invalid_purchase", "We couldn't check that purchase with Apple");
    throw last;
  },
};
export const readTransaction = (jws: string) => signed.read((v) => v.verifyAndDecodeTransaction(jws));

const at = (ms: number | undefined) => (ms ? new Date(ms).toISOString() : null);

/** Saves a signed purchase and gives its workspace the plan. Answers the workspace, or null when there's nothing to
 *  save: a plan that was swapped for a bigger one, or something that isn't one of our plans. A purchase made on Apple's
 *  own page can come without a workspace: it goes to the one it was on, or to `here`, the one open in the app. */
export async function savePurchase(t: JWSTransactionDecodedPayload, o: { renewal?: JWSRenewalInfoDecodedPayload | null; ended?: boolean; here?: string } = {}): Promise<string | null> {
  const { renewal } = o;
  if (t.isUpgraded || !planOfProduct(t.productId) || t.inAppOwnershipType === "FAMILY_SHARED") return null;
  if (!t.originalTransactionId || !t.transactionId || !t.purchaseDate || !t.expiresDate || !t.signedDate) throw new ApiError(400, "invalid_purchase", "That purchase is missing its details");
  const db = adminClient();
  let ws = t.appAccountToken?.toLowerCase();
  if (!isId(ws)) {
    const { data: had } = must(await db.from("apple_subscriptions").select("workspace_id").eq("id", t.originalTransactionId).setHeader(ANY_WORKSPACE, "Apple names the subscription, and we look up whose it is").maybeSingle());
    ws = (had?.workspace_id as string | undefined) ?? o.here;
  }
  // The app brings it again with the workspace that's open.
  if (!ws) return null;
  const { data: there } = must(await db.from("workspaces").select("id").eq("id", ws).maybeSingle());
  // Deleted since. Only the person can stop Apple's payments, so we write to them.
  if (!there) {
    await trackError(new Error(`Apple subscription ${t.originalTransactionId} is paid for workspace ${ws}, which is gone: ask them to cancel it`), "apple");
    return null;
  }
  const { data: before } = must(
    await db.rpc("save_apple_subscription", {
      p_id: t.originalTransactionId,
      p_workspace: ws,
      p_product: t.productId,
      p_transaction: t.transactionId,
      p_environment: t.environment === "Production" ? "Production" : "Sandbox",
      p_started: at(t.originalPurchaseDate ?? t.purchaseDate),
      p_purchased: at(t.purchaseDate),
      p_expires: at(t.expiresDate),
      p_grace: at(renewal?.gracePeriodExpiresDate),
      p_revoked: at(t.revocationDate),
      p_ended: o.ended ? at(renewal?.signedDate ?? t.signedDate) : null,
      p_renews: renewal ? renewal.autoRenewStatus === 1 : null,
      p_signed: at(Math.max(t.signedDate, renewal?.signedDate ?? 0)),
    }),
  );
  await settleApple(ws);
  // The same Apple Account now pays for another workspace, so the old one stops.
  if (before && before !== ws) await settleApple(before as string);
  return ws;
}

/** One of Apple's messages about a subscription: renewed, turned off, card refused, paid back, over. */
export async function appleMessage(payload: string): Promise<void> {
  const n = await signed.read((v) => v.verifyAndDecodeNotification(payload));
  const jws = n.data?.signedTransactionInfo;
  if (!jws) return;
  const t = await readTransaction(jws);
  const info = n.data?.signedRenewalInfo;
  const renewal = info ? await signed.read((v) => v.verifyAndDecodeRenewalInfo(info)) : null;
  await savePurchase(t, { renewal, ended: n.notificationType === "EXPIRED" || n.notificationType === "GRACE_PERIOD_EXPIRED" });
}

/** Writes the plan a workspace has through Apple, if anything changed. Safe to run any number of times. A running
 *  Stripe plan always wins: syncPlan (billing.ts) calls this again when that one ends. */
export async function settleApple(workspaceId: string): Promise<void> {
  const db = adminClient();
  const [{ data: subs }, { data: ws }] = [
    must(await db.from("apple_subscriptions").select("*").eq("workspace_id", workspaceId)),
    must(await db.from("workspaces").select("plan, plan_status, stripe_subscription_id, apple_subscription_id, current_period_end, old_plans_at").eq("id", workspaceId).maybeSingle()),
  ];
  if (!ws) return;
  const best = pickApple((subs ?? []) as AppleSub[]);
  if (ws.stripe_subscription_id) {
    if (best) await trackError(new Error(`Workspace ${workspaceId} pays through both Apple and Stripe`), "plans");
    return;
  }
  if (!best && !ws.apple_subscription_id) return;
  const want = appleFields(best);
  if (ws.plan === want.plan && ws.plan_status === want.plan_status && ws.apple_subscription_id === want.apple_subscription_id && (ws.current_period_end ? Date.parse(ws.current_period_end as string) : null) === (want.current_period_end ? Date.parse(want.current_period_end) : null)) return;
  // Only the plans sold now are sold through Apple, so a workspace from before moves to them.
  must(await db.from("workspaces").update({ ...want, ...(best ? { old_plans_at: null } : {}) }).eq("id", workspaceId).is("stripe_subscription_id", null));
  if (ws.plan !== want.plan || ws.plan_status !== want.plan_status)
    await record({ workspaceId, action: "billing.plan_changed", target: { type: "plan", label: want.plan }, meta: { from: ws.plan, to: want.plan, status: want.plan_status, interval: want.billing_interval } }, SYSTEM);
}

/** Hourly: plans whose Apple subscription ran out without a message reaching us. */
export async function reconcileApple() {
  const { data } = must(await adminClient().from("apple_subscriptions").select("workspace_id").setHeader(ANY_WORKSPACE, "the hourly check of every plan"));
  for (const id of new Set((data ?? []).map((r) => r.workspace_id as string))) await settleApple(id).catch((e) => trackError(e, "plans"));
}
