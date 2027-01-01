import { id } from "@/lib/api/input";
import { mobileRoute } from "@/lib/mobile/http";
import { onePost } from "@/lib/mobile/posts";

export const dynamic = "force-dynamic";

export const GET = mobileRoute<{ id: string }>(async ({ ctx, params }) => ({ body: { post: await onePost(ctx, id(params.id)) } }));
