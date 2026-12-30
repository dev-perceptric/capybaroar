// The plans: what each one costs and includes. Pure, so the server (billing.ts), the locked-feature rules (perks.ts) and
// the tests read the same table.

export type PlanId = "free" | "solo" | "creator" | "pro" | "agency";

/** Every plan's price and limits. Change the numbers here. null means unlimited. */
/** members counts the team (owners, admins, editors); clients who only approve don't take a seat. null means unlimited. */
/** sold: people can pick it. free is where a workspace lands when its trial ends without a plan. */
/** yearly: the price for a year (20% off). ai: the agent, AI writing and AI media; without a plan there's none. */
/** aiCredits: credits each month, refilled on the billing date. 0 on the plans sold now: AI is pay as you go, from
 *  credit packs (creditRules.ts has the price list). */
/** xAccounts, xPosts: X accounts, and X posts a month (each post in a thread is one). X bills us for every post, so no
 *  plan has unlimited ones; a link takes credits on top (xRules.ts). */
/** approvals: brands can ask for approval and clients can be invited. brandLimits: a credit limit for each brand. */
/** reports: saved reports with share links and scheduled emails; whiteLabel: the agency's logo and color on them. */
/** bioBadgeOff: link-in-bio pages may turn off "Made with Capybaroar" (without a plan it always shows). */
/** storageGb: room in Media. Only lifetime plans have a limit: they pay once, and files cost us every month. */
export type Plan = { name: string; sold: boolean; price: number; yearly: number; members: number | null; brands: number | null; channels: number; xAccounts: number; xPosts: number; postsPerMonth: number | null; ai: boolean; aiCredits: number; approvals: boolean; brandLimits: boolean; reports: boolean; whiteLabel: boolean; bioBadgeOff: boolean; storageGb: number | null };

/** The plans sold now. The site shows the same numbers (site/build/sell.json, checked by tests/site.test.ts). */
export const PLANS: Record<PlanId, Plan> = {
  free: { name: "No plan", sold: false, price: 0, yearly: 0, members: 1, brands: 1, channels: 0, xAccounts: 0, xPosts: 0, postsPerMonth: 0, ai: false, aiCredits: 0, approvals: false, brandLimits: false, reports: false, whiteLabel: false, bioBadgeOff: false, storageGb: null },
  // Not sold. Here so a subscription moved to it in Stripe never gets more than Creator.
  solo: { name: "Solo", sold: false, price: 15, yearly: 144, members: 1, brands: 1, channels: 3, xAccounts: 1, xPosts: 100, postsPerMonth: null, ai: true, aiCredits: 0, approvals: false, brandLimits: false, reports: false, whiteLabel: false, bioBadgeOff: true, storageGb: null },
  creator: { name: "Creator", sold: true, price: 29, yearly: 276, members: 5, brands: 5, channels: 15, xAccounts: 1, xPosts: 100, postsPerMonth: null, ai: true, aiCredits: 0, approvals: false, brandLimits: false, reports: false, whiteLabel: false, bioBadgeOff: true, storageGb: null },
  pro: { name: "Pro", sold: true, price: 49, yearly: 468, members: null, brands: 15, channels: 40, xAccounts: 3, xPosts: 300, postsPerMonth: null, ai: true, aiCredits: 0, approvals: true, brandLimits: false, reports: true, whiteLabel: false, bioBadgeOff: true, storageGb: null },
  agency: { name: "Agency", sold: true, price: 99, yearly: 948, members: null, brands: null, channels: 200, xAccounts: 10, xPosts: 1000, postsPerMonth: null, ai: true, aiCredits: 0, approvals: true, brandLimits: true, reports: true, whiteLabel: true, bioBadgeOff: true, storageGb: null },
};

/** The plans from before 061_new_plans.sql. Workspaces from that time keep them, and customers who pay can still move
 *  between them. The yes-or-no features (ai, approvals, reports...) are the same in both tables, so code that only asks
 *  about those reads PLANS (tests/plans.test.ts holds that). */
export const OLD_PLANS: Record<PlanId, Plan> = {
  free: { ...PLANS.free, name: "Free", channels: 3, postsPerMonth: 30 },
  solo: { ...PLANS.solo, sold: true, channels: 5, aiCredits: 300 },
  creator: { ...PLANS.creator, members: 3, brands: 1, channels: 10, aiCredits: 1000 },
  pro: { ...PLANS.pro, brands: 5, channels: 30, aiCredits: 2500 },
  agency: { ...PLANS.agency, channels: 100, aiCredits: 8000 },
};

/** The table a workspace's own limits and credits come from. */
export const planTable = (ws: { old_plans_at: string | null }) => (ws.old_plans_at ? OLD_PLANS : PLANS);

/** The table of plans a workspace can pick from: someone paying on the old plans moves between those, and everyone else
 *  gets the ones sold now. */
export const plansOffered = (ws: { plan: PlanId; old_plans_at: string | null }) => (ws.plan === "free" ? PLANS : planTable(ws));

/** Whether a subscription that started at `created` puts its workspace on the new plans. */
export const movesToNewPlans = (ws: { old_plans_at: string | null }, created: Date) => !!ws.old_plans_at && created.getTime() > Date.parse(ws.old_plans_at);

/** The lifetime plans sold on AppSumo, by tier. `price` is paid once, there. A workspace has one through its license
 *  (065_appsumo.sql), beside whatever it pays for on Stripe. The numbers are a promise for life: raise them if you
 *  like, but never lower one that has been sold. Costs are in docs/appsumo.md. */
export type Tier = 1 | 2 | 3 | 4;
const LIFE = { sold: false, yearly: 0, postsPerMonth: null, ai: true, aiCredits: 0, bioBadgeOff: true };
export const LIFETIME: Record<Tier, Plan> = {
  1: { ...LIFE, name: "AppSumo Tier 1", price: 59, members: 1, brands: 3, channels: 15, xAccounts: 0, xPosts: 0, approvals: false, brandLimits: false, reports: false, whiteLabel: false, storageGb: 5 },
  2: { ...LIFE, name: "AppSumo Tier 2", price: 149, members: 5, brands: 10, channels: 40, xAccounts: 1, xPosts: 30, approvals: true, brandLimits: false, reports: true, whiteLabel: false, storageGb: 15 },
  3: { ...LIFE, name: "AppSumo Tier 3", price: 299, members: 15, brands: 30, channels: 100, xAccounts: 2, xPosts: 50, approvals: true, brandLimits: false, reports: true, whiteLabel: true, storageGb: 50 },
  4: { ...LIFE, name: "AppSumo Tier 4", price: 599, members: null, brands: null, channels: 200, xAccounts: 5, xPosts: 100, approvals: true, brandLimits: true, reports: true, whiteLabel: true, storageGb: 100 },
};
export const TIERS: Tier[] = [1, 2, 3, 4];
export const lifetimeOf = (ws: { appsumo_tier: number | null }): Plan | null => LIFETIME[ws.appsumo_tier as Tier] ?? null;

/** What someone has who pays for a plan and owns a lifetime one: the better of the two, line by line. */
export function better(a: Plan, b: Plan): Plan {
  const more = (x: number | null, y: number | null) => (x == null || y == null ? null : Math.max(x, y));
  return {
    ...a,
    name: `${a.name} and ${b.name}`,
    members: more(a.members, b.members),
    brands: more(a.brands, b.brands),
    channels: Math.max(a.channels, b.channels),
    xAccounts: Math.max(a.xAccounts, b.xAccounts),
    xPosts: Math.max(a.xPosts, b.xPosts),
    postsPerMonth: more(a.postsPerMonth, b.postsPerMonth),
    ai: a.ai || b.ai,
    aiCredits: Math.max(a.aiCredits, b.aiCredits),
    approvals: a.approvals || b.approvals,
    brandLimits: a.brandLimits || b.brandLimits,
    reports: a.reports || b.reports,
    whiteLabel: a.whiteLabel || b.whiteLabel,
    bioBadgeOff: a.bioBadgeOff || b.bioBadgeOff,
    storageGb: more(a.storageGb, b.storageGb),
  };
}
