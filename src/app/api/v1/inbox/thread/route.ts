import { route } from "@/lib/api/http";
import { inboxThreadArgs } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** One thread, oldest first, with the post it's under: ?channel_id&thread_id. */
export const GET = route(async ({ ops, query }) => {
  const t = inboxThreadArgs({ channel_id: query.get("channel_id"), thread_id: query.get("thread_id") });
  return { body: await ops.inboxThread(t.channelId, t.threadId) };
});
