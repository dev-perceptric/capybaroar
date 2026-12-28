import { NextResponse, type NextRequest } from "next/server";
import { canManage, getCtx } from "@/lib/session";
import { adminClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/channels";
import { packLine } from "@/lib/credits";
import { packOf } from "@/lib/creditRules";
import { refOf, withRefCode } from "@/lib/referral";
import { PLANS, firstChargeAt, getBilling, isLive, isPlan, priceFor, stripe, stripeCustomer, type Interval } from "@/lib/billing";

// Start a subscription, monthly or yearly: make the Stripe customer once, then send the owner to Checkout.
// Credits picked on the plan's card are one more line, paid once with the first bill; the webhook adds them.
// Days left in the trial stay free, for a first plan only. Credits are still paid today.
export async function POST(request: NextRequest) {
  const s = stripe();
  if (!s) return NextResponse.json({ error: "Billing isn't set up" }, { status: 503 });
  const ctx = await getCtx();
  const db = adminClient();
  if (!canManage(ctx.role)) return NextResponse.json({ error: "Only owners and admins can change the plan" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { plan?: string; interval?: string; credits?: number };
  const plan = isPlan(body.plan) && PLANS[body.plan].sold ? body.plan : null;
  const interval: Interval = body.interval === "year" ? "year" : "month";
  const price = plan ? priceFor(plan, interval) : null;
  const pack = body.credits ? packOf(body.credits) : null;
  if (body.credits && !pack) return NextResponse.json({ error: "Pick a pack" }, { status: 400 });
  if (!plan || !price) return NextResponse.json({ error: "Unknown plan" }, { status: 400 });
  try {
    const ws = await getBilling(ctx.workspaceId);
    // A trial can have more accounts than the plan they pick: say so before they pay.
    const { count, error: counting } = await db.from("channels").select("id", { count: "exact", head: true }).eq("workspace_id", ctx.workspaceId);
    if (counting) throw new Error(counting.message);
    const { name, channels } = PLANS[plan];
    if ((count ?? 0) > channels) return NextResponse.json({ error: `${name} has ${channels} channels and you have ${count} connected. Remove ${count! - channels} or pick a bigger plan.` }, { status: 400 });
    const customer = await stripeCustomer(s, ws, ctx);
    // One plan at a time: a second one would bill them twice. Asked of Stripe, so a tab left open can't start one.
    const { data: subs } = await s.subscriptions.list({ customer, limit: 100 });
    if (subs.some((x) => isLive(x.status))) return NextResponse.json({ error: "You already have a plan. Use Manage billing to change it." }, { status: 409 });
    // An unfinished checkout from another tab could still be paid: close it.
    const { data: open } = await s.checkout.sessions.list({ customer, status: "open", limit: 100 });
    for (const x of open) if (x.mode === "subscription") await s.checkout.sessions.expire(x.id).catch(() => undefined);
    const firstCharge = firstChargeAt(ws);
    const back = `${appUrl()}/settings?tab=billing`;
    const affiliate = await refOf(db, ctx.workspaceId);
    const params = {
      mode: "subscription" as const,
      customer,
      client_reference_id: ctx.workspaceId,
      line_items: [{ price, quantity: 1 }, ...(pack ? [packLine(pack)] : [])],
      ...(pack ? { metadata: { workspace_id: ctx.workspaceId, kind: "credits", credits: String(pack.credits) } } : {}),
      subscription_data: { metadata: { workspace_id: ctx.workspaceId, ...(affiliate ? { affiliate } : {}) }, ...(firstCharge ? { trial_end: Math.floor(firstCharge.getTime() / 1000) } : {}) },
      success_url: `${back}&done=1`,
      cancel_url: back,
    };
    // A code takes its percent off the whole first bill, and credits have a real cost, so codes are for plans alone.
    const session = pack
      ? await s.checkout.sessions.create(params)
      : await withRefCode(affiliate, interval === "month", (code) => s.promotionCodes.list({ code, active: true }), (d) => s.checkout.sessions.create({ ...params, ...d }));
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("stripe checkout", e);
    return NextResponse.json({ error: "Couldn't start checkout" }, { status: 502 });
  }
}
