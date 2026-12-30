// What the plans above someone's own add: the locked things we show them, with a figure, a title and one line each.
// Which plan a perk comes with is read from the plan table (plans.ts), never written here, so a price or limit change
// moves the locks too. Pure, covered by tests/perks.test.ts. The server still checks every limit itself (billing.ts):
// a lock only tells people about it.
import { LIFETIME, TIERS, type Plan, type PlanId } from "./plans";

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
  { key: "ai", short: "AI", has: (p) => p.ai, title: () => "AI that writes and draws", lead: () => "The agent writes and schedules your posts, and Capy makes the pictures and videos they need." },
  { key: "posts", short: "unlimited posts", has: (p) => p.postsPerMonth == null, title: () => "Unlimited posts", lead: () => "Schedule as far ahead as you like. Only X has a monthly limit." },
  { key: "badge", short: "your own link page", has: (p) => p.bioBadgeOff, title: () => "A link page that's all yours", lead: () => "Turn off the Made with Capybaroar line, so visitors see only your brand." },
  { key: "team", short: "teammates", has: (p) => p.members == null || p.members > 1, title: (p) => (p.members == null ? "Your whole team" : `A team of ${n(p.members)}`), lead: () => "Invite teammates to write and schedule with you, each with their own sign-in." },
  { key: "channels", short: "more channels", has: (p) => p.channels >= 10, title: (p) => `${n(p.channels)} channels`, lead: () => "Connect more accounts and plan them all from the same calendar." },
  { key: "credits", short: "more AI credits", has: (p) => p.aiCredits >= 1000, title: (p) => `${n(p.aiCredits)} AI credits a month`, lead: () => "More room for pictures, videos and drafts. They refill every month." },
  { key: "reports", short: "reports", has: (p) => p.reports, title: () => "Reports for your clients", lead: () => "Share each brand's results as a link or a PDF, and have them emailed every week or month." },
  { key: "approvals", short: "approvals", has: (p) => p.approvals, title: () => "Client approvals", lead: () => "Invite clients to approve or reject each post before it goes live, without the email back and forth." },
  { key: "brands", short: "more brands", has: (p) => p.brands == null || p.brands > 1, title: (p) => (p.brands == null ? "Unlimited brands" : `Room for ${n(p.brands)} brands`), lead: () => "Give each client a space of their own, with separate channels, posts and approvals." },
  { key: "whiteLabel", short: "your logo on reports", has: (p) => p.whiteLabel, title: () => "Reports with your logo", lead: () => "Add your logo and color, so the reports clients open look like they came from you." },
  { key: "brandLimits", short: "credit limits", has: (p) => p.brandLimits, title: () => "Credit limits for each brand", lead: () => "Set how many credits each brand can use in a month, so one busy client can't use them all." },
  { key: "allBrands", short: "unlimited brands", has: (p) => p.brands == null, title: () => "Unlimited brands", lead: () => "Take on new clients without counting. Every one gets their own space." },
];

const ORDER: PlanId[] = ["free", "solo", "creator", "pro", "agency"];

/** `price` is a month's, or null for a lifetime plan: AppSumo shows that one. One locked thing, ready to show: plain data, so the server can hand it to the browser. */
export type LockedPerk = { key: PerkKey; short: string; title: string; lead: string; plan: string; planName: string; price: number | null };

/** A plan above this one, with only what it adds. `line` sums up its numbers. */
export type PlanAhead = { id: string; name: string; price: number | null; line: string; perks: LockedPerk[] };

/** Everything this plan doesn't have yet, grouped by the first plan that has it, cheapest plan first. Plans that add
 *  nothing are left out. Empty on the top plan. `own`: what they really have, when a lifetime plan adds to it. */
export function plansAhead(plans: Record<PlanId, Plan>, current: PlanId, own: Plan = plans[current]): PlanAhead[] {
  const above = ORDER.slice(ORDER.indexOf(current) + 1).filter((id) => plans[id].sold);
  // A plan nobody can pick only counts when it is the one they have.
  return above.flatMap((id) => adds(id, plans[id], plans[id].price, [own, ...ORDER.slice(0, ORDER.indexOf(id)).filter((x) => plans[x].sold || x === current || x === "free").map((x) => plans[x])]));
}

/** The same for someone on a lifetime plan: the tiers above theirs. */
export const tiersAhead = (tier: number): PlanAhead[] => TIERS.filter((t) => t > tier).flatMap((t) => adds(`tier${t}`, LIFETIME[t], null, TIERS.filter((x) => x < t).map((x) => LIFETIME[x])));

/** What a plan has that none of those below it do. */
function adds(id: string, p: Plan, price: number | null, below: Plan[]): PlanAhead[] {
  const perks = PERKS.filter((k) => k.has(p) && !below.some(k.has)).map((k): LockedPerk => ({ key: k.key, short: k.short, title: k.title(p), lead: k.lead(p), plan: id, planName: p.name, price }));
  return perks.length ? [{ id, name: p.name, price, line: planLine(p), perks }] : [];
}

/** "5 channels, unlimited team", with the monthly AI credits on the plans that have them. */
function planLine(p: Plan) {
  const team = p.members == null ? "unlimited team" : p.members === 1 ? "just you" : `a team of ${n(p.members)}`;
  return [`${n(p.channels)} channels`, team, ...(p.aiCredits ? [`${n(p.aiCredits)} AI credits a month`] : [])].join(", ");
}

/** The sidebar's line: "Reports, Approvals and 4 more". */
export function perksLine(ahead: PlanAhead[]): string {
  const all = ahead.flatMap((p) => p.perks.map((k) => k.short));
  const line = all.length <= 2 ? all.join(" and ") : `${all[0]}, ${all[1]} and ${all.length - 2} more`;
  return line.charAt(0).toUpperCase() + line.slice(1);
}
