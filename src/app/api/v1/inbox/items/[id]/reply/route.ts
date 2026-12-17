import { readJson, route } from "@/lib/api/http";
import { id, replyBody } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** Answer a message on its network: {"text"}. The answer as saved; null when it went out but couldn't be saved here. */
export const POST = route<{ id: string }>(async ({ req, ops, params }) => {
  const itemId = id(params.id);
  const { text } = replyBody(await readJson(req));
  return { body: { item: await ops.replyInbox(itemId, text) } };
});
