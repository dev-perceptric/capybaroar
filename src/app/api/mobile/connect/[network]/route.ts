import { readJson } from "@/lib/api/http";
import { startConnect } from "@/lib/mobile/connect";
import { mobileRoute } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";

/** Start connecting an account: the network's sign-in page, or connected already for a form. */
export const POST = mobileRoute<{ network: string }>(async ({ req, ctx, params }) => ({ body: await startConnect(ctx, params.network, await readJson(req)) }));
