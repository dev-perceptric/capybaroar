import "server-only";
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { adminClient } from "./supabase/server";
import { must, soft } from "./must";
import { NO_AI, effectivePlan, getBilling, monthStart, onTrial, planOf, stripe, stripeCustomer, type Billing, type PlanId } from "./billing";
import { ApiError } from "./api/input";
import { emailsOf, sendEmail } from "./alerts";
import { appUrl } from "./channels";
import { AUTO_PACKS, LOT_MONTHS, STALE_HOLD_MINUTES, TRIAL_PERIOD, alertLevel, grantKey, grantOwed, packOf, periodFor, refusalOf, refusalText, topUpDue, usageRows, type Entry, type PeriodInfo, type UsageRow } from "./creditRules";

// Credits, the server side: the ledger's SQL functions (025_credits.sql) with the plan's period worked out here.
// Every AI action holds its price before it starts and settles when it ends (charge what it used, or nothing when
// it failed). Ledger calls are safe to repeat (each action has its own key), so hiccups are tried again. The rules
// are in creditRules.ts.

/** Who an action is for: the workspace pays, the person and the brand show in the usage list and brand limits. */
export type Spender = { workspaceId: string; userId: string | null; brandId: string | null };
/** What an action is: tool is the kind (image, video, audio, agent, rewrite, caption, reply, bio). */
export type Spend = { tool: string; model?: string | null; postId?: string | null; note?: string | null };

/** `plan`: the plan's id, or appsumo_1 to appsumo_4 for someone with only a lifetime one. */
export type Credits = { plan: string; ai: boolean; period: string; planTotal: number; planLeft: number; bought: number; left: number; /** Bought credits that wait for a plan with AI. */ waiting: number; refillAt: string | null };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A ledger call, tried again on hiccups with growing waits (every call is safe to repeat). Refusals come back as
 *  ApiError 402 at once. */
async function ledger<T>(fn: string, args: Record<string, unknown>, need = 0): Promise<T> {
  for (let i = 0; ; i++) {
    let message: string;
    try {
      const { data, error } = await adminClient().rpc(fn, args);
      if (!error) return data as T;
      const refused = refusalOf(error);
      if (refused) throw new ApiError(402, refused.code, refusalText(refused, need));
      message = error.message;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      message = e instanceof Error ? e.message : String(e);
    }
    if (i >= 3) throw new Error(`Credits: ${message}`);
    await sleep(300 * 3 ** i);
  }
}

const now = () => new Date();

/** The period a workspace's plan credits are in, from its billing row. */
export function periodOfBilling(ws: Billing, at = now()): PeriodInfo & { plan: PlanId } {
  const plan = effectivePlan(ws);
  const { ai, aiCredits } = planOf(ws);
  const info = periodFor({ ai, credits: aiCredits, trial: onTrial(ws), anchor: ws.credit_anchor ?? ws.current_period_end ?? ws.created_at }, at);
  return { ...info, plan };
}

// Grants already made this run, so most spends skip the check (a grant is safe to repeat anyway).
const granted = new Set<string>();

/** Makes sure this period's plan credits are in the ledger. Returns the period. */
async function ensurePlanCredits(workspaceId: string, ws: Billing) {
  const info = periodOfBilling(ws);
  const memo = `${workspaceId}:${info.period}:${info.total}`;
  if (info.total > 0 && !granted.has(memo)) {
    const { data, error } = await adminClient().from("credit_entries").select("amount").eq("workspace_id", workspaceId).eq("bucket", "plan").eq("kind", "grant").eq("period", info.period);
    if (error) throw new Error(`Credits: ${error.message}`);
    const owed = grantOwed(info.total, (data ?? []).reduce((s, r) => s + Number(r.amount), 0));
    if (owed > 0) await ledger("credit_grant", { ws: workspaceId, p_key: grantKey(info.period, info.total), p_bucket: "plan", p_period: info.period, p_amount: owed, p_expires: null, p_note: `${planOf(ws).name} credits` });
    granted.add(memo);
  }
  return info;
}

/** The workspace's credits now. */
export async function creditsOf(workspaceId: string): Promise<Credits> {
  const ws = await getBilling(workspaceId);
  const info = await ensurePlanCredits(workspaceId, ws);
  const rows = await ledger<{ plan: number; bought: number }[]>("credit_left", { ws: workspaceId, p_period: info.period });
  const planLeft = Number(rows?.[0]?.plan ?? 0);
  const ai = planOf(ws).ai;
  // Bought credits wait, unused, while the plan has no AI (they still end on their date).
  const all = Number(rows?.[0]?.bought ?? 0);
  const bought = ai ? all : 0;
  return { plan: ws.plan === "free" && ws.appsumo_tier ? `appsumo_${ws.appsumo_tier}` : info.plan, ai, period: info.period, planTotal: info.total, planLeft, bought, left: planLeft + bought, waiting: all - bought, refillAt: info.refillAt };
}

/** Holds credits for an action that's starting. Without `partial` it holds all of `amount` or throws ApiError 402
 *  (out_of_credits, brand_limit, or upgrade_required on a plan without AI); with it, it holds what there is. Returns
 *  the credits held. Holding again with the same key and seq returns the first hold. */
export async function hold(sp: Spender, key: string, amount: number, spend: Spend, opts: { partial?: boolean; seq?: number } = {}): Promise<number> {
  const ws = await getBilling(sp.workspaceId);
  if (!planOf(ws).ai) throw new ApiError(402, "upgrade_required", NO_AI);
  const info = await ensurePlanCredits(sp.workspaceId, ws);
  const got = await ledger<number>(
    "credit_take",
    {
      ws: sp.workspaceId,
      p_key: key,
      p_kind: "hold",
      p_seq: opts.seq ?? 0,
      p_amount: Math.max(0, Math.ceil(amount)),
      p_period: info.period,
      p_partial: !!opts.partial,
      p_brand: sp.brandId,
      p_user: sp.userId,
      p_tool: spend.tool,
      p_model: spend.model ?? null,
      p_post: spend.postId ?? null,
      p_note: spend.note ?? null,
    },
    amount,
  );
  return Number(got ?? 0);
}

/** Ends an action: gives its holds back and charges `amount` (0 when it failed). Returns the credits charged. Safe
 *  to repeat. Never throws for alerts or top-ups that follow. */
export async function settle(workspaceId: string, key: string, amount: number, postId: string | null = null): Promise<number> {
  const ws = await getBilling(workspaceId);
  const info = periodOfBilling(ws);
  const charged = Number((await ledger<number>("credit_settle", { ws: workspaceId, p_key: key, p_amount: Math.max(0, Math.ceil(amount)), p_period: info.period, p_post: postId })) ?? 0);
  if (charged > 0) void afterSpend(workspaceId).catch((e) => console.error("credits after spend:", e instanceof Error ? e.message : e));
  return charged;
}

/** Runs an action with a fixed price: holds it, runs, charges it when the action works and nothing when it throws. */
export async function withCredits<T>(sp: Spender, spend: Spend, amount: number, run: () => Promise<T>): Promise<T> {
  const key = `${spend.tool}:${randomUUID()}`;
  await hold(sp, key, amount, spend);
  let out: T;
  try {
    out = await run();
  } catch (e) {
    await settle(sp.workspaceId, key, 0).catch((x) => console.error("credits release:", x instanceof Error ? x.message : x));
    throw e;
  }
  // A hiccup here leaves the hold for the hourly sweep, which gives it back: the person isn't charged twice.
  await settle(sp.workspaceId, key, amount).catch((x) => console.error("credits settle:", x instanceof Error ? x.message : x));
  return out;
}

/** Adds bought credits (a pack) once per key. They last LOT_MONTHS. */
export async function grantBought(workspaceId: string, key: string, credits: number, note: string) {
  const ends = new Date();
  ends.setUTCMonth(ends.getUTCMonth() + LOT_MONTHS);
  return ledger<boolean>("credit_grant", { ws: workspaceId, p_key: key, p_bucket: "bought", p_period: null, p_amount: credits, p_expires: ends.toISOString(), p_note: note });
}

/** Adds the credits a paid Checkout session bought, alone or with a plan's first bill. Once, however often it's called. */
export async function grantSession(cs: Pick<Stripe.Checkout.Session, "id" | "metadata" | "payment_status">) {
  const pack = packOf(Number(cs.metadata?.credits));
  if (cs.metadata?.kind !== "credits" || cs.payment_status !== "paid" || !pack || !cs.metadata.workspace_id) return false;
  return grantBought(cs.metadata.workspace_id, `topup:${cs.id}`, pack.credits, `${pack.credits.toLocaleString("en-US")} credits`);
}

/** Adds the credits of a paid automatic top-up. Once, however often it's called: by the charge itself, the webhook, the
 *  next top-up and the hourly check. */
export async function grantAutoCharge(pi: Pick<Stripe.PaymentIntent, "id" | "metadata" | "status">) {
  const pack = packOf(Number(pi.metadata?.credits));
  if (pi.metadata?.kind !== "auto_credits" || pi.status !== "succeeded" || !pack || !pi.metadata.workspace_id) return false;
  return grantBought(pi.metadata.workspace_id, `auto:${pi.id}`, pack.credits, "Automatic top-up");
}

/** A pack as a line on a Checkout page, paid once. */
export const packLine = (pack: { credits: number; price: number }) => ({ quantity: 1, price_data: { currency: "usd", unit_amount: pack.price * 100, product_data: { name: `${pack.credits.toLocaleString("en-US")} credits` } } });

/** Starts one Checkout payment for a pack and returns its address. The webhook adds the credits when it's paid. On a
 *  paid plan the card is kept for automatic top-ups; on a trial it isn't. `path`: the screen to come back to. */
export async function packCheckout(s: Stripe, ws: Billing, who: { workspaceId: string; workspaceName: string; email: string }, pack: { credits: number; price: number }, path = "/settings?tab=billing") {
  const back = `${appUrl()}${path}`;
  const meta = { workspace_id: who.workspaceId, kind: "credits", credits: String(pack.credits) };
  const session = await s.checkout.sessions.create({
    mode: "payment",
    customer: await stripeCustomer(s, ws, who),
    client_reference_id: who.workspaceId,
    line_items: [packLine(pack)],
    payment_intent_data: { ...(onTrial(ws) ? {} : { setup_future_usage: "off_session" as const }), metadata: meta },
    metadata: meta,
    success_url: `${back}${path.includes("?") ? "&" : "?"}credits=1`,
    cancel_url: back,
  });
  return session.url;
}

// After a spend: alerts and automatic top-ups

async function alertOnce(workspaceId: string, kind: "credits" | "topup_failed", ref: string, mail: { subject: string; title: string; body: string; button: string; href: string }) {
  const db = adminClient();
  const { error: dup } = await db.from("alerts").insert({ workspace_id: workspaceId, kind, ref });
  if (dup) return;
  const { data: members } = must(await db.from("members").select("user_id").eq("workspace_id", workspaceId).in("role", ["owner", "admin"]));
  const to = await emailsOf((members ?? []).map((m) => m.user_id as string));
  await sendEmail(to, mail.subject, mail);
}

/** Emails at 80% and 100% of a period's plan credits, and asks for an automatic top-up when one is due. */
async function afterSpend(workspaceId: string) {
  const c = await creditsOf(workspaceId);
  const level = alertLevel(c.planTotal, c.planLeft);
  if (level) {
    const href = `${appUrl()}/settings?tab=billing`;
    const whose = c.period === TRIAL_PERIOD ? "trial" : "plan's";
    await alertOnce(workspaceId, "credits", `${workspaceId}:${c.period}:${level}`, {
      subject: level === 100 ? `Your ${whose} credits are used` : `80% of your ${whose} credits are used`,
      title: level === 100 ? `Your ${whose} credits are used` : `80% of your ${whose} credits are used`,
      body: level === 100 ? (c.bought ? `Bought credits are in use now: ${c.bought.toLocaleString("en-US")} left.` : c.refillAt ? "AI waits until your credits refill or you buy more." : "AI waits until you buy more.") : `${c.planLeft.toLocaleString("en-US")} of ${c.planTotal.toLocaleString("en-US")} credits are left${c.refillAt ? " this month" : ""}.`,
      button: "Buy credits",
      href,
    });
  }
  const { data: ws } = must(await adminClient().from("workspaces").select("auto_topup_pack, auto_topup_max").eq("id", workspaceId).single());
  if (!ws?.auto_topup_pack) return;
  if (!topUpDue({ pack: ws.auto_topup_pack as number, max: ws.auto_topup_max as number, left: c.left, boughtThisMonth: await autoThisMonth(workspaceId) })) return;
  soft("top-up asked", await adminClient().from("workspaces").update({ topup_wanted_at: new Date().toISOString() }).eq("id", workspaceId).is("topup_wanted_at", null));
}

async function autoThisMonth(workspaceId: string) {
  const { count, error } = await adminClient().from("credit_entries").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("kind", "grant").like("key", "auto:%").gte("created_at", monthStart().toISOString());
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/** The runner's loop: buys the pack for each workspace that asked for an automatic top-up. One server claims each
 *  request (compare and set), and Stripe's idempotency key (the month, the pack's number in it, the pack and the card)
 *  means a retry never charges the card twice. When Stripe or the database can't answer, the request is put back for
 *  the next round; a card that's declined isn't tried again until someone spends. */
export async function runAutoTopUps() {
  const s = stripe();
  if (!s) return;
  const db = adminClient();
  const { data } = must(await db.from("workspaces").select("id, topup_wanted_at").not("topup_wanted_at", "is", null).limit(10));
  for (const row of data ?? []) {
    const { data: claimed } = must(await db.from("workspaces").update({ topup_wanted_at: null }).eq("id", row.id).eq("topup_wanted_at", row.topup_wanted_at).select("id"));
    if (!claimed?.length) continue;
    try {
      await autoTopUp(s, row.id as string);
    } catch (e) {
      console.error("auto top-up:", row.id, e instanceof Error ? e.message : e);
      soft("top-up put back", await db.from("workspaces").update({ topup_wanted_at: row.topup_wanted_at }).eq("id", row.id).is("topup_wanted_at", null));
    }
  }
}

/** Stripe said no for good (the card, or what we asked), as against not answering. */
const refused = (e: unknown) => ["StripeCardError", "StripeInvalidRequestError"].includes((e as { type?: string } | null)?.type ?? "");

async function autoTopUp(s: Stripe, workspaceId: string) {
  const { data: ws } = must(await adminClient().from("workspaces").select("plan, appsumo_tier, stripe_customer_id, stripe_subscription_id, auto_topup_pack, auto_topup_max, deleting_at").eq("id", workspaceId).single());
  const pack = packOf(ws?.auto_topup_pack);
  if (!ws || !pack || (ws.plan === "free" && !ws.appsumo_tier) || !ws.stripe_customer_id || ws.deleting_at) return;
  const [c, bought] = await Promise.all([creditsOf(workspaceId), autoThisMonth(workspaceId)]);
  if (!topUpDue({ pack: pack.credits, max: ws.auto_topup_max as number, left: c.left, boughtThisMonth: bought })) return;
  // One that was charged but never added (the answer was lost, or the ledger was down) comes first: no second charge.
  let added = false;
  for await (const pi of s.paymentIntents.list({ customer: ws.stripe_customer_id as string, created: { gte: Math.floor(Date.now() / 1000) - 30 * 86400 }, limit: 100 })) added = (await grantAutoCharge(pi)) || added;
  if (added) return;
  const customer = (await s.customers.retrieve(ws.stripe_customer_id as string)) as Stripe.Customer;
  let pm = customer.invoice_settings?.default_payment_method ?? null;
  if (!pm && ws.stripe_subscription_id) pm = (await s.subscriptions.retrieve(ws.stripe_subscription_id as string)).default_payment_method ?? null;
  const failed = (why: string) =>
    alertOnce(workspaceId, "topup_failed", `${workspaceId}:${new Date().toISOString().slice(0, 10)}`, {
      subject: "An automatic top-up didn't go through",
      title: "An automatic top-up didn't go through",
      body: why,
      button: "Open billing",
      href: `${appUrl()}/settings?tab=billing`,
    });
  if (!pm) return failed("There's no card on file. Add one in Card and invoices, or buy credits yourself.");
  const card = typeof pm === "string" ? pm : pm.id;
  const month = new Date().toISOString().slice(0, 7);
  let pi: Stripe.PaymentIntent;
  try {
    pi = await s.paymentIntents.create(
      {
        amount: pack.price * 100,
        currency: "usd",
        customer: ws.stripe_customer_id as string,
        payment_method: card,
        off_session: true,
        confirm: true,
        description: `${pack.credits.toLocaleString("en-US")} Capybaroar credits`,
        metadata: { workspace_id: workspaceId, kind: "auto_credits", credits: String(pack.credits) },
      },
      // Stripe repeats its first answer to a key for a day, so another card or pack needs a key of its own.
      { idempotencyKey: `auto:${workspaceId}:${month}:${bought + 1}:${pack.credits}:${card}` },
    );
  } catch (e) {
    if (!refused(e)) throw e;
    return failed((e as { type: string }).type === "StripeCardError" && e instanceof Error ? e.message : "The card couldn't be charged. Check it in Card and invoices, or buy credits yourself.");
  }
  // Outside the try: from here the card is charged, so a hiccup is never told as a failed payment. The webhook
  // (payment_intent.succeeded) grants it too; the key makes it once.
  await grantAutoCharge(pi);
}

// The hourly sweep

/** Holds a stopped server left behind: a picture, video or audio request settles by how it ended; anything else is
 *  given back. */
export async function sweepHolds() {
  const stale = await ledger<{ workspace_id: string; key: string }[]>("credit_stale_holds", { age: `${STALE_HOLD_MINUTES} minutes`, n: 200 });
  for (const h of stale ?? []) {
    try {
      if (h.key.startsWith("gen:")) {
        const { data: g } = must(await adminClient().from("generations").select("status, credits, post_id").eq("id", h.key.slice(4)).maybeSingle());
        if (g && (g.status === "queued" || g.status === "running")) continue;
        await settle(h.workspace_id, h.key, g?.status === "done" ? Number(g.credits) : 0, (g?.post_id as string | null) ?? null);
      } else await settle(h.workspace_id, h.key, 0);
    } catch (e) {
      console.error("credits sweep:", h.key, e instanceof Error ? e.message : e);
    }
  }
}

// Settings

/** The usage list: one row per action and grant, newest first. */
export async function usageOf(workspaceId: string, max = 300): Promise<UsageRow[]> {
  // An action is a few entries (hold, release, charge, each from one or more lots). The database hands out at most
  // PAGE rows at a time, whatever the limit says.
  const PAGE = 1000;
  const most = max * 6;
  const entries: Entry[] = [];
  while (entries.length < most) {
    const size = Math.min(PAGE, most - entries.length);
    const { data, error } = await adminClient()
      .from("credit_entries")
      .select("key, kind, bucket, amount, tool, model, note, brand_id, user_id, post_id, created_at")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(entries.length, entries.length + size - 1);
    if (error) throw new Error(error.message);
    entries.push(...((data ?? []) as Entry[]));
    if ((data ?? []).length < size) break;
  }
  return usageRows(entries).slice(0, max);
}

/** What each brand used this period, for Agency's brand limits. */
export async function brandUse(workspaceId: string): Promise<Record<string, number>> {
  const c = await creditsOf(workspaceId);
  const rows = await ledger<{ brand_id: string; used: number }[]>("credit_brand_used", { ws: workspaceId, p_period: c.period });
  return Object.fromEntries((rows ?? []).map((r) => [r.brand_id, Number(r.used)]));
}

export async function setBrandLimit(workspaceId: string, brandId: string, limit: number | null) {
  if (!planOf(await getBilling(workspaceId)).brandLimits) throw new Error("Your plan doesn't include brand limits. Upgrade to use them.");
  if (limit != null && (!Number.isInteger(limit) || limit < 0 || limit > 10_000_000)) throw new Error("Enter a whole number of credits");
  const { error } = await adminClient().from("brands").update({ credit_limit: limit }).eq("id", brandId).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
}

export async function setAutoTopUp(workspaceId: string, pack: number | null, max: number) {
  if (pack != null && !AUTO_PACKS.some((p) => p.credits === pack)) throw new Error("Pick a pack");
  if (!Number.isInteger(max) || max < 1 || max > 10) throw new Error("Pick 1 to 10 a month");
  const ws = pack == null ? null : await getBilling(workspaceId);
  if (ws?.plan === "free" && !ws.appsumo_tier) throw new Error("Automatic top-ups come with paid plans");
  const { error } = await adminClient().from("workspaces").update({ auto_topup_pack: pack, auto_topup_max: max }).eq("id", workspaceId);
  if (error) throw new Error(error.message);
}

/** The brand a person's AI counts against: the one their key or role is limited to, when there's exactly one. */
export const brandOfScope = (brandIds: string[] | null | undefined) => (brandIds?.length === 1 ? brandIds[0] : null);
