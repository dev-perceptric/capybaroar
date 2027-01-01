import { readJson } from "@/lib/api/http";
import { mobileRoute } from "@/lib/mobile/http";
import { startUpload } from "@/lib/mobile/uploads";

export const dynamic = "force-dynamic";

export const POST = mobileRoute(async ({ req, ctx }) => ({ status: 201, body: await startUpload(ctx, await readJson(req)) }));
