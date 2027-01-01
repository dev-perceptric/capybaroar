import { mobileRoute } from "@/lib/mobile/http";
import { approvals } from "@/lib/mobile/posts";

export const dynamic = "force-dynamic";

export const GET = mobileRoute(async ({ ctx }) => ({ body: { posts: await approvals(ctx) } }));
