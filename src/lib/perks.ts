// What the plans above someone's own add: the locked things we show them, with a figure, a title and one line each.
// Which plan a perk comes with is read from the plan table (plans.ts), never written here, so a price or limit change
// moves the locks too. Pure, covered by tests/perks.test.ts. The server still checks every limit itself (billing.ts):
// a lock only tells people about it.
import type { Plan, PlanId } from "./plans";

export type PerkKey = "ai" | "posts" | "badge" | "channels" | "team" | "credits" | "reports" | "approvals" | "brands" | "whiteLabel" | "brandLimits" | "allBrands";

type Perk = {
  key: PerkKey;
  /** The short name, for the sidebar's line, written as it reads inside a sentence. */
  short: string;
  has: (p: Plan) => boolean;
  /** Both get the first plan that has it, so its numbers are always the plan's own. */
  title: (p: Plan) => string;
  lead: (p: Plan) => string;
};

const n = (v: number) => v.toLocaleString("en-US");

/** In the order they show, the most wanted of each plan first. */
const PERKS: Perk[] = [
  { key: "ai", short: "AI", has: (p) => p.ai, title: () => "AI content creation", lead: () => "Post drafting and scheduling by the agent, with AI pictures and videos." },
  { key: "posts", short: "unlimited posts", has: (p) => p.postsPerMonth == null, title: () => "Unlimited posts", lead: () => "No monthly limit on scheduled posts." },
  { key: "badge", short: "unbranded link page", has: (p) => p.bioBadgeOff, title: () => "Unbranded link page", lead: () => "Link in bio page without the Made with Capybaroar line." },
  { key: "team", short: "teammates", has: (p) => p.members == null || p.members > 1, title: (p) => (p.members == null ? "Unlimited members" : `${n(p.members)} members`), lead: () => "Individual sign-ins for teammates who write and schedule." },
  { key: "channels", short: "more channels", has: (p) => p.channels >= 10, title: (p) => `${n(p.channels)} channels`, lead: () => "More connected accounts in one calendar." },
  { key: "credits", short: "more AI credits", has: (p) => p.aiCredits >= 1000, title: (p) => `${n(p.aiCredits)} monthly AI credits`, lead: () => "Credits for AI pictures, videos and drafts, refilled every month." },
  { key: "reports", short: "reports", has: (p) => p.reports, title: () => "Client reports", lead: () => "Brand results as a link or PDF, with weekly or monthly emails." },
  { key: "approvals", short: "approvals", has: (p) => p.approvals, title: () => "Client approvals", lead: () => "Client approval of each post before publication." },
  { key: "brands", short: "more brands", has: (p) => p.brands == null || p.brands > 1, title: (p) => (p.brands == null ? "Unlimited brands" : `${n(p.brands)} brands`), lead: () => "Separate channels, posts and approvals for each client." },
  { key: "whiteLabel", short: "branded reports", has: (p) => p.whiteLabel, title: () => "Branded reports", lead: () => "Custom logo and color on client reports." },
  { key: "brandLimits", short: "credit limits", has: (p) => p.brandLimits, title: () => "Brand credit limits", lead: () => "A monthly credit limit for each brand." },
  { key: "allBrands", short: "unlimited brands", has: (p) => p.brands == null, title: () => "Unlimited brands", lead: () => "No limit on client brands." },
];

const ORDER: PlanId[] = ["free", "solo", "creator", "pro", "agency"];

/** One locked thing, ready to show: plain data, so the server can hand it to the browser. */
export type LockedPerk = { key: PerkKey; short: string; title: string; lead: string; plan: PlanId; planName: string; price: number };

/** A plan above this one, with only what it adds. `line` sums up its numbers. */
export type PlanAhead = { id: PlanId; name: string; price: number; line: string; perks: LockedPerk[] };

/** Everything this plan doesn't have yet, grouped by the first plan that has it, cheapest plan first. Plans that add
 *  nothing are left out. Empty on the top plan. */
export function plansAhead(plans: Record<PlanId, Plan>, current: PlanId): PlanAhead[] {
  const above = ORDER.slice(ORDER.indexOf(current) + 1);
  return above.flatMap((id) => {
    const p = plans[id];
    const below = ORDER.slice(0, ORDER.indexOf(id)).map((x) => plans[x]);
    const perks = PERKS.filter((k) => k.has(p) && !below.some(k.has)).map((k): LockedPerk => ({ key: k.key, short: k.short, title: k.title(p), lead: k.lead(p), plan: id, planName: p.name, price: p.price }));
    return perks.length ? [{ id, name: p.name, price: p.price, line: planLine(p), perks }] : [];
  });
}

/** "30 channels, unlimited team, 2,500 AI credits a month" */
function planLine(p: Plan) {
  const team = p.members == null ? "unlimited members" : p.members === 1 ? "1 member" : `${n(p.members)} members`;
  return [`${n(p.channels)} channels`, team, ...(p.ai ? [`${n(p.aiCredits)} monthly AI credits`] : [])].join(", ");
}

/** The sidebar's line: "Reports, Approvals and 4 more". */
export function perksLine(ahead: PlanAhead[]): string {
  const all = ahead.flatMap((p) => p.perks.map((k) => k.short));
  const line = all.length <= 2 ? all.join(" and ") : `${all[0]}, ${all[1]} and ${all.length - 2} more`;
  return line.charAt(0).toUpperCase() + line.slice(1);
}
