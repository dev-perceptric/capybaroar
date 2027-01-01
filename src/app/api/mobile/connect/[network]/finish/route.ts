import { readJson } from "@/lib/api/http";
import { finishConnect } from "@/lib/mobile/connect";
import { mobileRoute } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";

/** The network said yes: trade its code for the account. */
export const POST = mobileRoute<{ network: string }>(async ({ req, ctx, params }) => ({ body: await finishConnect(ctx, params.network, await readJson(req)) }));
