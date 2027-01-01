// Plans bought in the iPhone app, through Apple: which product is which plan, and when one counts. Pure, covered by
// tests/apple.test.ts.
import type { PlanId } from "./plans";

export const APPLE_BUNDLE = "com.capybaroar.app";
/** The app's number in App Store Connect (apps/mobile/eas.json has the same one). */
export const APPLE_APP_ID = 6855037180;

/** The products in App Store Connect. Apple never lets an id be used again, so a new price keeps its id. */
export const APPLE_PRODUCTS: Partial<Record<PlanId, string>> = {
  creator: "com.capybaroar.app.creator.monthly",
  pro: "com.capybaroar.app.pro.monthly",
  agency: "com.capybaroar.app.agency.monthly",
};
export const planOfProduct = (product: string | null | undefined): PlanId | null => (Object.keys(APPLE_PRODUCTS) as PlanId[]).find((p) => APPLE_PRODUCTS[p] === product) ?? null;

export type AppleSub = { id: string; workspace_id: string; product_id: string; environment: string; started_at: string; expires_at: string; grace_until: string | null; revoked_at: string | null; ended_at: string | null; renews: boolean };

/** How long a renewal may take to reach us before the plan stops. A test purchase renews every few minutes. */
const LATE_MS = { Production: 86400000, Sandbox: 600000 } as Record<string, number>;

/** Whether this subscription pays for its plan now: paid up, in Apple's grace period, or a renewal on its way. */
export function appleCounts(s: AppleSub, now = Date.now()): boolean {
  if (s.revoked_at || !planOfProduct(s.product_id)) return false;
  const until = Date.parse(s.expires_at);
  if (until > now) return true;
  if (s.grace_until && Date.parse(s.grace_until) > now) return true;
  return s.renews && !s.ended_at && until + (LATE_MS[s.environment] ?? 0) > now;
}

const ORDER: PlanId[] = ["creator", "pro", "agency"];
/** The one a workspace's plan comes from: the biggest plan, then the one that lasts longest. */
export function pickApple(subs: AppleSub[], now = Date.now()): { sub: AppleSub; plan: PlanId } | null {
  const live = subs.filter((s) => appleCounts(s, now)).map((sub) => ({ sub, plan: planOfProduct(sub.product_id)! }));
  live.sort((a, b) => ORDER.indexOf(b.plan) - ORDER.indexOf(a.plan) || Date.parse(b.sub.expires_at) - Date.parse(a.sub.expires_at));
  return live[0] ?? null;
}

/** The workspace's billing columns for a plan from Apple, or for none (planFields in billing.ts does Stripe's). */
export const appleFields = (best: { sub: AppleSub; plan: PlanId } | null, now = Date.now()) => ({
  plan: best?.plan ?? ("free" as const),
  // Past due only in Apple's grace period: a renewal that's a little late isn't a refused card.
  plan_status: !best ? "canceled" : Date.parse(best.sub.expires_at) <= now && best.sub.grace_until && Date.parse(best.sub.grace_until) > now ? "past_due" : "active",
  apple_subscription_id: best?.sub.id ?? null,
  current_period_end: best?.sub.expires_at ?? null,
  billing_interval: best ? ("month" as const) : null,
  credit_anchor: best?.sub.started_at ?? null,
});
