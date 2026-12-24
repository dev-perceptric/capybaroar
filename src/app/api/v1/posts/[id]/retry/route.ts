import { readJson, route } from "@/lib/api/http";
import { id, retryBody } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** Send the post's failed channels again now: every failed one, or { channel_ids } only, with corrections in { channel_text, settings }. */
export const POST = route<{ id: string }>(async ({ req, ops, params }) => {
  const postId = id(params.id);
  const { channelIds, fixes } = retryBody(await readJson(req));
  return { body: { post: await ops.retry(postId, channelIds, fixes) } };
});
