// The plans: what each one costs and includes. Pure, so the server (billing.ts), the locked-feature rules (perks.ts) and
// the tests read the same table.

export type PlanId = "free" | "solo" | "creator" | "pro" | "agency";

/** Every plan's price and limits. Change the numbers here. null means unlimited. */
/** members counts the team (owners, admins, editors); clients who only approve don't take a seat. null means unlimited. */
/** free is no longer sold: it is where a workspace lands when its trial ends without a plan, and where older free accounts stay. */
/** yearly: the price for a year (20% off). ai: the agent, AI writing and AI media; Free has none. */
/** aiCredits: credits each month, refilled on the billing date (creditRules.ts has the price list). */
/** approvals: brands can ask for approval and clients can be invited. brandLimits: a credit limit for each brand. */
/** reports: saved reports with share links and scheduled emails; whiteLabel: the agency's logo and color on them. */
/** bioBadgeOff: link-in-bio pages may turn off "Made with Capybaroar" (on Free it always shows). */
export type Plan = { name: string; price: number; yearly: number; members: number | null; brands: number | null; channels: number; postsPerMonth: number | null; ai: boolean; aiCredits: number; approvals: boolean; brandLimits: boolean; reports: boolean; whiteLabel: boolean; bioBadgeOff: boolean };
export const PLANS: Record<PlanId, Plan> = {
  free: { name: "Free", price: 0, yearly: 0, members: 1, brands: 1, channels: 3, postsPerMonth: 30, ai: false, aiCredits: 0, approvals: false, brandLimits: false, reports: false, whiteLabel: false, bioBadgeOff: false },
  solo: { name: "Solo", price: 15, yearly: 144, members: 1, brands: 1, channels: 5, postsPerMonth: null, ai: true, aiCredits: 300, approvals: false, brandLimits: false, reports: false, whiteLabel: false, bioBadgeOff: true },
  creator: { name: "Creator", price: 29, yearly: 276, members: 3, brands: 1, channels: 10, postsPerMonth: null, ai: true, aiCredits: 1000, approvals: false, brandLimits: false, reports: false, whiteLabel: false, bioBadgeOff: true },
  pro: { name: "Pro", price: 49, yearly: 468, members: null, brands: 5, channels: 30, postsPerMonth: null, ai: true, aiCredits: 2500, approvals: true, brandLimits: false, reports: true, whiteLabel: false, bioBadgeOff: true },
  agency: { name: "Agency", price: 99, yearly: 948, members: null, brands: null, channels: 100, postsPerMonth: null, ai: true, aiCredits: 8000, approvals: true, brandLimits: true, reports: true, whiteLabel: true, bioBadgeOff: true },
};
