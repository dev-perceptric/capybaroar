import { route } from "@/lib/api/http";
import { optionalId } from "@/lib/api/input";
import { notificationQuery } from "@/lib/api/notifications";

export const dynamic = "force-dynamic";

/** Recent events, newest first: ?limit (1 to 100), ?cursor (next_cursor), ?types (comma list), ?brand_id. */
export const GET = route(async ({ ops, query }) => {
  const q = notificationQuery({ limit: query.get("limit"), cursor: query.get("cursor"), types: query.get("types") });
  return { body: await ops.notifications({ ...q, brandId: optionalId(query.get("brand_id"), "brand_id") }) };
});
