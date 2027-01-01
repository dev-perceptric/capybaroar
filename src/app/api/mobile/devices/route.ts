import { readJson } from "@/lib/api/http";
import { saveDevice } from "@/lib/mobile/alerts";
import { mobileRoute } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";

/** Send alerts to this phone. Signing out (/api/oauth/revoke) stops them. */
export const PUT = mobileRoute(async ({ req, ctx }) => ({ body: await saveDevice(ctx, await readJson(req)) }));
