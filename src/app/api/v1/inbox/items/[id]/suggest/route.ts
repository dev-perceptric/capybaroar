import { route } from "@/lib/api/http";
import { id } from "@/lib/api/input";

export const dynamic = "force-dynamic";

/** A draft answer from Claude, in the brand's voice. Nothing is sent. Uses AI credits. */
export const POST = route<{ id: string }>(async ({ ops, params }) => ({ body: { text: await ops.suggestInboxReply(id(params.id)) } }));
