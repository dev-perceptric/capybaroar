import { NextResponse, type NextRequest } from "next/server";
import { canManage, getCtx } from "@/lib/session";
import { canBuyCredits, getBilling, stripe } from "@/lib/billing";
import { packCheckout } from "@/lib/credits";
import { packOf } from "@/lib/creditRules";

// Buy a credit pack, on a paid plan or a trial: one Checkout payment. The webhook adds the credits when it's paid. On
// a plan the card is kept for automatic top-ups; on a trial it isn't.
export async function POST(request: NextRequest) {
  const s = stripe();
  if (!s) return NextResponse.json({ error: "Billing isn't set up" }, { status: 503 });
  const ctx = await getCtx();
  if (!canManage(ctx.role)) return NextResponse.json({ error: "Only owners and admins can buy credits" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { credits?: number };
  const pack = packOf(body.credits);
  if (!pack) return NextResponse.json({ error: "Pick a pack" }, { status: 400 });
  try {
    const ws = await getBilling(ctx.workspaceId);
    if (!canBuyCredits(ws)) return NextResponse.json({ error: "Pick a plan to buy credits" }, { status: 400 });
    return NextResponse.json({ url: await packCheckout(s, ws, ctx, pack) });
  } catch (e) {
    console.error("stripe credits", e);
    return NextResponse.json({ error: "Couldn't start checkout" }, { status: 502 });
  }
}
