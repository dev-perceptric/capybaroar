import { id } from "@/lib/api/input";
import { mobileRoute } from "@/lib/mobile/http";
import { decide } from "@/lib/mobile/posts";

export const dynamic = "force-dynamic";

export const POST = mobileRoute<{ id: string }>(async ({ ctx, params }) => ({ body: { post: await decide(ctx, id(params.id), { ok: true }) } }));
