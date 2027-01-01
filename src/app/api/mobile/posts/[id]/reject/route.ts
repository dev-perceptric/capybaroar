import { readJson } from "@/lib/api/http";
import { id } from "@/lib/api/input";
import { mobileRoute } from "@/lib/mobile/http";
import { decide } from "@/lib/mobile/posts";

export const dynamic = "force-dynamic";

/** Ask for changes. comment says what should change. */
export const POST = mobileRoute<{ id: string }>(async ({ req, ctx, params }) => {
  const b = (await readJson(req)) as { comment?: unknown } | null;
  return { body: { post: await decide(ctx, id(params.id), { ok: false, comment: typeof b?.comment === "string" ? b.comment : "" }) } };
});
