import { readJson, route } from "@/lib/api/http";
import { id, likeBody } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** Like a message on its network, or take the like back: {"on": true | false}. */
export const POST = route<{ id: string }>(async ({ req, ops, params }) => {
  const itemId = id(params.id);
  const { on } = likeBody(await readJson(req));
  await ops.likeInbox(itemId, on);
  return { body: { ok: true } };
});
