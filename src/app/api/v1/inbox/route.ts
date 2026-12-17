import { route } from "@/lib/api/http";
import { inboxQuery } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** Inbox threads, newest first: ?status=open (default) or done, ?channel_id, ?kind (comment, reply, mention, dm). */
export const GET = route(async ({ ops, query }) => ({ body: await ops.inbox(inboxQuery({ status: query.get("status"), channel_id: query.get("channel_id"), kind: query.get("kind") })) }));
