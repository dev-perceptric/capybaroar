import "server-only";
import { cache } from "react";
import Stripe from "stripe";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { NO_AI } from "./creditRules";
import { plansAhead, tiersAhead, type PlanAhead } from "./perks";
import { PLANS, better, lifetimeOf, movesToNewPlans, planTable, plansOffered, type Plan, type PlanId } from "./plans";

export type Interval = "month" | "year";

// The plan table lives in plans.ts; everything that reads it from here keeps working.
export { PLANS, type Plan, type PlanId };
export const PAID: PlanId[] = ["solo", "creator", "pro", "agency"];
export const isPlan = (v: unknown): v is PlanId => typeof v === "string" && v in PLANS;

export const TRIAL_DAYS = 14;

export type Billing = { plan: PlanId; plan_status: string | null; stripe_customer_id: string | null; stripe_subscription_id: string | null; trial_ends_at: string | null; current_period_end: string | null; billing_interval: Interval | null; credit_anchor: string | null; old_plans_at: string | null; appsumo_tier: number | null; created_at: string };

// The columns from before 061, so the app works whether or not it has run.
const OLD_COLUMNS = "plan, plan_status, stripe_customer_id, stripe_subscription_id, trial_ends_at, current_period_end, billing_interval, credit_anchor, created_at";
const COLUMNS = `${OLD_COLUMNS}, old_plans_at, appsumo_tier`;

export async function getBilling(workspaceId: string): Promise<Billing> {
  const db = adminClient();
  const { data, error } = await db.from("workspaces").select(COLUMNS).eq("id", workspaceId).single();
  if (!error) return data as unknown as Billing;
  if (error.code !== "42703") throw new Error(error.message);
  const old = await db.from("workspaces").select(OLD_COLUMNS).eq("id", workspaceId).single();
  if (old.error) throw new Error(old.error.message);
  // Without 061 nobody is kept on the old plans, and without 065 nobody has a lifetime one.
  return { ...(old.data as unknown as Billing), old_plans_at: null, appsumo_tier: null };
}

/** A lifetime plan ends the trial. */
export const onTrial = (ws: Pick<Billing, "plan" | "trial_ends_at" | "appsumo_tier">) => ws.plan === "free" && !ws.appsumo_tier && !!ws.trial_ends_at && new Date(ws.trial_ends_at).getTime() > Date.now();

export const trialDaysLeft = (ws: Pick<Billing, "plan" | "trial_ends_at" | "appsumo_tier">) => (onTrial(ws) ? Math.ceil((new Date(ws.trial_ends_at!).getTime() - Date.now()) / 86400000) : 0);

/** The plan they have with us: a running trial counts as Pro. What it allows is planOf, which also knows lifetime plans. */
export function effectivePlan(ws: Pick<Billing, "plan" | "trial_ends_at" | "appsumo_tier">): PlanId {
  if (ws.plan !== "free") return ws.plan;
  return onTrial(ws) ? "pro" : "free";
}

export type PlanWs = Pick<Billing, "plan" | "trial_ends_at" | "old_plans_at" | "appsumo_tier">;

/** What a workspace may do, from everything it has: its plan or trial, its lifetime plan, or the better of both. Ask
 *  this for every limit and feature. */
export function planOf(ws: PlanWs): Plan {
  const own = planTable(ws)[effectivePlan(ws)];
  const life = lifetimeOf(ws);
  return !life ? own : ws.plan === "free" ? life : better(own, life);
}

/** Whether they ever had a subscription. One whose first payment never went through doesn't count. */
export const hadPlan = (ws: Pick<Billing, "plan_status">) => !!ws.plan_status && !ws.plan_status.startsWith("incomplete");

/** Stripe Checkout needs a trial to end at least 48 hours out. The extra hour covers the time to open it. */
const MIN_FREE_MS = 49 * 3600000;

/** When a plan picked now is first charged: when the trial ends, or in 49 hours when less than that is left. Null means
 *  right away: the trial is over, or they had a plan before. */
export function firstChargeAt(ws: Pick<Billing, "plan" | "plan_status" | "trial_ends_at">, now = Date.now()): Date | null {
  const end = ws.trial_ends_at ? new Date(ws.trial_ends_at).getTime() : 0;
  if (ws.plan !== "free" || hadPlan(ws) || end <= now) return null;
  return new Date(Math.max(end, now + MIN_FREE_MS));
}

/** none: the trial is over and no plan was picked. */
export type PlanView = { name: string; none: boolean; trial: boolean; ahead: PlanAhead[] };

/** What the app shows about the plan: its name and what the plans above it add (perks.ts). Read once per page, for the
 *  sidebar, the lock chips and More to try. */
export const planView = cache(async (workspaceId: string): Promise<PlanView> => {
  const ws = await getBilling(workspaceId);
  const id = effectivePlan(ws);
  const own = planOf(ws);
  // Someone with only a lifetime plan moves up on AppSumo.
  const ahead = ws.appsumo_tier && id === "free" ? tiersAhead(ws.appsumo_tier) : plansAhead(plansOffered(ws), id, own);
  return { name: own.name, none: id === "free" && !ws.old_plans_at && !ws.appsumo_tier, trial: onTrial(ws), ahead };
});

export const limitsOf = async (workspaceId: string) => planOf(await getBilling(workspaceId));

/** Throws when connecting these accounts would pass the plan's channel limit. `adding` counts only new accounts. */
export async function assertCanAddChannel(workspaceId: string, adding: number, network?: string) {
  if (adding <= 0) return;
  const limits = await limitsOf(workspaceId);
  const { count, error } = await adminClient().from("channels").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  if (!limits.channels) throw new Error("Your trial has ended. Pick a plan to connect accounts.");
  if ((count ?? 0) + adding > limits.channels) throw new Error(`Your plan allows ${limits.channels} channels. Upgrade to add more.`);
  if (network !== "x") return;
  if (!limits.xAccounts) throw new Error("Your plan doesn't include X. Upgrade to connect it.");
  // X bills us for every post, so plans hold fewer X accounts than others.
  const { count: have, error: e2 } = await adminClient().from("channels").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("network", "x");
  if (e2) throw new Error(e2.message);
  if ((have ?? 0) + adding > limits.xAccounts) throw new Error(`Your plan allows ${limits.xAccounts} X ${limits.xAccounts === 1 ? "account" : "accounts"}. Upgrade to add more.`);
}

/** Throws when one more brand would pass the plan's brand limit. */
export async function assertCanAddBrand(workspaceId: string) {
  const limits = await limitsOf(workspaceId);
  if (limits.brands == null) return;
  const { count, error } = await adminClient().from("brands").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= limits.brands) throw new Error(`Your plan allows ${limits.brands} ${limits.brands === 1 ? "brand" : "brands"}. Upgrade to add more.`);
}

/** Team seats in use: members who aren't clients, plus open invites for team roles. */
export async function seatsUsed(workspaceId: string, withInvites = true) {
  const db = adminClient();
  const [m, i] = await Promise.all([
    db.from("members").select("user_id", { count: "exact", head: true }).eq("workspace_id", workspaceId).neq("role", "client"),
    withInvites
      ? db.from("invites").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).neq("role", "client").is("accepted_at", null).gt("expires_at", new Date().toISOString())
      : Promise.resolve({ count: 0, error: null }),
  ]);
  if (m.error) throw new Error(m.error.message);
  if (i.error) throw new Error(i.error.message);
  return (m.count ?? 0) + (i.count ?? 0);
}

/** Throws when one more team member would pass the plan's member limit. Clients don't count. */
export async function assertCanAddMember(workspaceId: string, role: string, withInvites = true) {
  if (role === "client") return;
  const limits = await limitsOf(workspaceId);
  if (limits.members == null) return;
  if ((await seatsUsed(workspaceId, withInvites)) >= limits.members) throw new Error(`Your plan allows ${limits.members} ${limits.members === 1 ? "member" : "members"}. Upgrade to add more.`);
}

export const monthStart = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));

/** Posts scheduled or published this calendar month (UTC), leaving out the one being edited. */
export async function postsThisMonth(workspaceId: string, exceptId?: string) {
  const start = monthStart();
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
  let q = adminClient().from("posts").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).neq("status", "draft").gte("publish_at", start.toISOString()).lt("publish_at", end.toISOString());
  if (exceptId) q = q.neq("id", exceptId);
  const { count, error } = await q;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

const NO_PLAN = "Your trial has ended. Pick a plan to keep posting.";

/** Throws when the plan's monthly post limit is used up. */
export async function assertCanSchedule(workspaceId: string, editingId?: string) {
  const limits = await limitsOf(workspaceId);
  if (limits.postsPerMonth == null) return;
  if (!limits.postsPerMonth) throw new Error(NO_PLAN);
  if ((await postsThisMonth(workspaceId, editingId)) >= limits.postsPerMonth) throw new Error(`Your plan allows ${limits.postsPerMonth} scheduled posts a month. Upgrade to schedule more.`);
}

/** Throws when scheduling `n` more posts this month would pass the plan's limit (bulk upload checks before it starts). */
export async function assertCanScheduleMany(workspaceId: string, n: number) {
  const limits = await limitsOf(workspaceId);
  if (limits.postsPerMonth == null || n <= 0) return;
  if (!limits.postsPerMonth) throw new Error(`${NO_PLAN} You can still save these as drafts.`);
  const left = Math.max(0, limits.postsPerMonth - (await postsThisMonth(workspaceId)));
  if (n > left) throw new Error(`Your plan allows ${limits.postsPerMonth} scheduled posts a month and ${left} are left. Upgrade to schedule more, or save these as drafts.`);
}

export { NO_AI };

export async function assertCanUseAi(workspaceId: string) {
  if (!(await limitsOf(workspaceId)).ai) throw new Error(NO_AI);
}

export async function assertCanUseApprovals(workspaceId: string) {
  if (!(await limitsOf(workspaceId)).approvals) throw new Error("Your plan doesn't include approvals. Upgrade to use them.");
}

export async function assertCanUseReports(workspaceId: string) {
  if (!(await limitsOf(workspaceId)).reports) throw new Error("Your plan doesn't include reports. Upgrade to use them.");
}

// Stripe

let client: Stripe | null = null;

/** The Stripe client, or null when billing isn't set up (no STRIPE_SECRET_KEY). */
export function stripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  client ??= new Stripe(key);
  return client;
}

/** The workspace's Stripe customer, made the first time someone pays: for a plan, or for credits on a trial. */
export async function stripeCustomer(s: Stripe, ws: Pick<Billing, "stripe_customer_id">, who: { workspaceId: string; workspaceName: string; email: string }): Promise<string> {
  if (ws.stripe_customer_id) return ws.stripe_customer_id;
  const c = await s.customers.create({ email: who.email, name: who.workspaceName, metadata: { workspace_id: who.workspaceId } });
  // Two people paying at once: the first customer saved is the workspace's, the other stays unused.
  const db = adminClient();
  must(await db.from("workspaces").update({ stripe_customer_id: c.id }).eq("id", who.workspaceId).is("stripe_customer_id", null));
  const { data } = must(await db.from("workspaces").select("stripe_customer_id").eq("id", who.workspaceId).maybeSingle());
  return (data?.stripe_customer_id as string | null) ?? c.id;
}

/** Who can buy credits: anyone who can use them now, on a plan with AI or on a trial. */
export const canBuyCredits = (ws: PlanWs) => planOf(ws).ai;

export const billingReady = () => !!process.env.STRIPE_SECRET_KEY;

const PRICE_ENV: Record<Exclude<PlanId, "free">, Record<Interval, string>> = {
  solo: { month: "STRIPE_PRICE_SOLO", year: "STRIPE_PRICE_SOLO_YEARLY" },
  creator: { month: "STRIPE_PRICE_CREATOR", year: "STRIPE_PRICE_CREATOR_YEARLY" },
  pro: { month: "STRIPE_PRICE_PRO", year: "STRIPE_PRICE_PRO_YEARLY" },
  agency: { month: "STRIPE_PRICE_AGENCY", year: "STRIPE_PRICE_AGENCY_YEARLY" },
};

/** The Stripe price for a plan, or null when it isn't set up. */
export const priceFor = (plan: PlanId, interval: Interval = "month") => (plan === "free" ? null : process.env[PRICE_ENV[plan][interval]] || null);

/** Older prices that still count as a plan, so people who subscribed before a price change keep it:
 *  STRIPE_LEGACY_PRICES="price_abc:pro,price_def:agency". */
function legacyPrices(): Map<string, PlanId> {
  const m = new Map<string, PlanId>();
  for (const pair of (process.env.STRIPE_LEGACY_PRICES ?? "").split(",")) {
    const [id, plan] = pair.split(":").map((x) => x.trim());
    if (id && isPlan(plan) && plan !== "free") m.set(id, plan);
  }
  return m;
}

export function planForPrice(priceId: string | null | undefined): PlanId | null {
  if (!priceId) return null;
  for (const plan of PAID) for (const interval of ["month", "year"] as Interval[]) if (priceId === priceFor(plan, interval)) return plan;
  return legacyPrices().get(priceId) ?? null;
}

const LIVE = ["active", "trialing", "past_due"];
export const isLive = (status: string | null | undefined) => !!status && LIVE.includes(status);

type SubLike = Pick<Stripe.Subscription, "id" | "status" | "created"> & { items: { data: { price: { id: string } }[] } };

/**
 * The subscription a workspace is on, out of all its customer has: a running one beats an ended one, then the bigger
 * plan, then the newer. So an old one renewing or ending never takes the place of the one they're on. Throws when the
 * only running one has a price we don't know: they pay, so they're never dropped to no plan.
 */
export function pickSubscription<T extends SubLike>(subs: T[]): { sub: T | null; plan: PlanId | null } {
  const newest = (a: T, b: T) => b.created - a.created;
  const live = subs.filter((x) => isLive(x.status)).map((sub) => ({ sub, plan: planForPrice(sub.items.data[0]?.price.id) }));
  const known = live.filter((x): x is { sub: T; plan: PlanId } => !!x.plan).sort((a, b) => PAID.indexOf(b.plan) - PAID.indexOf(a.plan) || newest(a.sub, b.sub));
  if (known.length) return known[0];
  if (live.length) throw new Error(`stripe: subscription ${live[0].sub.id} has price ${live[0].sub.items.data[0]?.price.id}, which isn't any plan's (STRIPE_LEGACY_PRICES)`);
  return { sub: [...subs].sort(newest)[0] ?? null, plan: null };
}

/** The workspace of a Stripe customer: by the subscription's own note, or by the customer. */
export async function workspaceOfSubscription(sub: Stripe.Subscription, hint?: string | null): Promise<string | null> {
  const id = hint || (sub.metadata?.workspace_id as string | undefined) || null;
  if (id) return id;
  const { data } = must(await adminClient().from("workspaces").select("id").eq("stripe_customer_id", customerOf(sub)).maybeSingle());
  return (data?.id as string | undefined) ?? null;
}
const customerOf = (sub: Stripe.Subscription) => (typeof sub.customer === "string" ? sub.customer : sub.customer.id);

/** The workspace's billing columns for the subscription it's on, or for none. syncPlan writes them and the hourly check
 *  (reconcile.ts) compares them, so both mean the same by "right". */
export function planFields(sub: Stripe.Subscription | null, plan: PlanId | null) {
  const item = sub?.items.data[0];
  const time = (at: number | null | undefined) => (plan && at ? new Date(at * 1000).toISOString() : null);
  return {
    plan: plan ?? ("free" as const),
    plan_status: sub?.status ?? null,
    stripe_subscription_id: plan ? (sub?.id ?? null) : null,
    current_period_end: time(item?.current_period_end),
    billing_interval: plan ? ((item?.price.recurring?.interval === "year" ? "year" : "month") as Interval) : null,
    // Credits refill monthly from the day the subscription's billing started (creditRules.ts periodOf).
    credit_anchor: time(sub?.billing_cycle_anchor),
  };
}

/** Writes what a customer pays for onto their workspace, from all their subscriptions as Stripe has them now. Safe to
 *  run any number of times. Throws when anything fails, so Stripe sends the event again. */
export async function syncPlan(s: Stripe, workspaceId: string, customer: string) {
  const db = adminClient();
  const all: Stripe.Subscription[] = [];
  for await (const x of s.subscriptions.list({ customer, status: "all", limit: 100 })) all.push(x);
  const { sub, plan } = pickSubscription(all.filter((x) => !x.metadata?.workspace_id || x.metadata.workspace_id === workspaceId));
  if (!sub) return;
  // A subscription from after the plans changed gets the new ones. One from before keeps the old ones, however often
  // it changes, lapses or renews.
  const { data: terms } = must(await db.from("workspaces").select("old_plans_at").eq("id", workspaceId).maybeSingle());
  const moves = !!plan && !!terms && movesToNewPlans(terms as { old_plans_at: string | null }, new Date(sub.created * 1000));
  must(
    await db
      .from("workspaces")
      .update({
        ...planFields(sub, plan),
        stripe_customer_id: customer,
        ...(moves ? { old_plans_at: null } : {}),
      })
      .eq("id", workspaceId),
  );
}

/** How many of these accounts aren't connected yet (reconnecting doesn't count against the limit). */
export async function newChannelCount(workspaceId: string, network: string, accountIds: string[]) {
  if (!accountIds.length) return 0;
  const { data, error } = await adminClient().from("channels").select("account_id").eq("workspace_id", workspaceId).eq("network", network).in("account_id", accountIds);
  if (error) throw new Error(error.message);
  const have = new Set((data ?? []).map((r) => r.account_id as string));
  return new Set(accountIds.filter((id) => !have.has(id))).size;
}
