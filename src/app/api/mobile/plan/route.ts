import { mobileRoute } from "@/lib/mobile/http";
import { planInfo, takePurchase } from "@/lib/mobile/plan";

export const dynamic = "force-dynamic";

/** The workspace's plan, and the plans the app sells. */
export const GET = mobileRoute(async ({ ctx }) => ({ body: await planInfo(ctx) }));

/** A purchase, signed by Apple: { transaction }. Sending one again changes nothing. */
export const POST = mobileRoute(async ({ req, ctx }) => ({ body: await takePurchase(ctx, await req.json().catch(() => null)) }));
