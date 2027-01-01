import { range } from "@/lib/api/input";
import { mobileRoute } from "@/lib/mobile/http";
import { calendar } from "@/lib/mobile/posts";

export const dynamic = "force-dynamic";

/** The calendar between from and to (the next 30 days without them). */
export const GET = mobileRoute(async ({ ctx, query }) => {
  const r = range(query.get("from"), query.get("to"));
  return { body: { posts: await calendar(ctx, r.from, r.to) } };
});
