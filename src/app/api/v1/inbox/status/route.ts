import { readJson, route } from "@/lib/api/http";
import { inboxStatusBody } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** Mark a thread done or open again: {"channel_id", "thread_id", "status": "open" | "done"}. */
export const POST = route(async ({ req, ops }) => {
  const b = inboxStatusBody(await readJson(req));
  await ops.setInboxStatus(b.channelId, b.threadId, b.status);
  return { body: { ok: true } };
});
