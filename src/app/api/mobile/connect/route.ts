import { networks } from "@/lib/mobile/connect";
import { mobileRoute } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";

/** The networks to connect, and what each asks for. */
export const GET = mobileRoute(async ({ ctx }) => ({ body: { networks: networks(ctx) } }));
