import "server-only";
import { ApiError } from "../api/input";
import { mayUseBrand } from "../brands";
import { finishUpload, prepareUpload } from "../media";
import { noClients, type MobileCtx } from "./http";

// A photo or video from the phone goes straight to storage, like the web's uploads: ask for an address, PUT the file
// there, then say it's done. The stored file's first bytes and real size decide (finishUpload), never what was said.

type Claim = { name: string; type: string; size: number };

const claim = (b: unknown): Claim => {
  const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
  if (typeof o.name !== "string" || typeof o.type !== "string" || typeof o.size !== "number") throw new ApiError(400, "invalid_request", "Send the file's name, type and size");
  return { name: o.name, type: o.type, size: o.size };
};

/** Where to PUT the file, with its type as the Content-Type header. */
export async function startUpload(ctx: MobileCtx, body: unknown): Promise<{ path: string; url: string }> {
  noClients(ctx);
  const { path, token } = await prepareUpload(ctx.workspaceId, claim(body));
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim().replace(/\/+$/, "");
  return { path, url: `${base}/storage/v1/object/upload/sign/media/${path}?token=${encodeURIComponent(token)}` };
}

export async function endUpload(ctx: MobileCtx, body: unknown): Promise<{ media_id: string }> {
  noClients(ctx);
  const file = claim(body);
  const { path, brand_id } = body as Record<string, unknown>;
  if (typeof path !== "string") throw new ApiError(400, "invalid_request", "Send the path the upload started with");
  if (brand_id != null && (typeof brand_id !== "string" || !mayUseBrand(ctx, brand_id))) throw new ApiError(404, "not_found", "Brand not found");
  return { media_id: await finishUpload(ctx.workspaceId, ctx.userId, { ...file, path }, brand_id ?? null) };
}
