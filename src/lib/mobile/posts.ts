import "server-only";
import { ApiError } from "../api/input";
import { toPost } from "../api/ops";
import type { ApiPost } from "../api/types";
import { appOnlyIds, hasAppOnly, isAppOnly } from "../appOnly";
import { listBrands, mayUseBrand } from "../brands";
import { listChannels } from "../channels";
import { mediaThumbs } from "../media";
import { approvePost, getPost, postsBetween, postsInReview, rejectPost, type PostRow } from "../posts";
import { canApprove } from "../session";
import { adminClient } from "../supabase/server";
import type { MobileCtx } from "./http";

/** A post as the phone shows it: the API's post with what a screen needs, so a client never has to ask /api/v1.
 *  web_only: it also goes to YouTube, so it's only changed or approved on the web (appOnly.ts). */
export type MobilePost = Omit<ApiPost, "channels"> & {
  brand_name: string | null;
  web_only: boolean;
  channels: (ApiPost["channels"][number] & { name: string; network: string })[];
  media: { id: string; mime: string; url: string | null; preview_url: string | null; alt: string | null }[];
};

async function toMobile(ctx: MobileCtx, rows: PostRow[]): Promise<MobilePost[]> {
  if (!rows.length) return [];
  const files = [...new Set(rows.flatMap((p) => [...(p.media_ids ?? []), ...(p.thread ?? []).flatMap((t) => t.media_ids ?? [])]))];
  const [channels, brands, media] = await Promise.all([listChannels(ctx.workspaceId), listBrands(ctx.workspaceId), mediaThumbs(ctx.workspaceId, files)]);
  const channelOf = new Map(channels.map((c) => [c.id, c]));
  const brandOf = new Map(brands.map((b) => [b.id, b.name]));
  const mediaOf = new Map(media.map((m) => [m.id, m]));
  const hidden = appOnlyIds(channels);
  return rows.map((p) => {
    const a = toPost({ ...p, post_targets: p.post_targets.filter((t) => !hidden.has(t.channel_id)) });
    return {
      ...a,
      brand_name: brandOf.get(p.brand_id ?? "") ?? null,
      web_only: hasAppOnly(p, hidden),
      channels: a.channels.map((t) => ({ ...t, name: channelOf.get(t.channel_id)?.name ?? "A channel you removed", network: channelOf.get(t.channel_id)?.network ?? "" })),
      media: [...new Set([...a.media_ids, ...a.thread.flatMap((t) => t.media_ids)])].flatMap((id) => {
        const m = mediaOf.get(id);
        return m ? [{ id, mime: m.mime, url: m.thumb, preview_url: m.tile, alt: m.alt }] : [];
      }),
    };
  });
}

/** Posts waiting for a yes in the person's brands, the one going out first on top. */
export const approvals = async (ctx: MobileCtx) => toMobile(ctx, await postsInReview(ctx.workspaceId, ctx.brandIds));

export const calendar = async (ctx: MobileCtx, from: Date, to: Date) => toMobile(ctx, await postsBetween(ctx.workspaceId, from, to, ctx.brandIds));

async function load(ctx: MobileCtx, id: string): Promise<PostRow> {
  const p = await getPost(ctx.workspaceId, id);
  if (!p || p.status === "deleted" || !mayUseBrand(ctx, p.brand_id)) throw new ApiError(404, "not_found", "Post not found");
  return p;
}

export const onePost = async (ctx: MobileCtx, id: string) => (await toMobile(ctx, [await load(ctx, id)]))[0];

/** The person's name on their decision, as the web writes it (getCtx). */
async function nameOf(userId: string): Promise<string> {
  const { data } = await adminClient().auth.admin.getUserById(userId);
  return (data?.user?.user_metadata?.name as string | undefined) || data?.user?.email?.split("@")[0] || "Someone";
}

/** Approve a post, or send it back with what should change. The same checks as the web, and the same two functions. */
export async function decide(ctx: MobileCtx, id: string, d: { ok: true } | { ok: false; comment: string }): Promise<MobilePost> {
  if (!canApprove(ctx.role)) throw new ApiError(403, "forbidden", "Only owners, admins and clients can approve posts");
  const p = await load(ctx, id);
  if (p.status !== "review") throw new ApiError(409, "conflict", "This post isn't waiting for approval anymore");
  const channels = await listChannels(ctx.workspaceId);
  if (p.post_targets.some((t) => isAppOnly(channels.find((c) => c.id === t.channel_id)?.network))) throw new ApiError(403, "web_only", "This post also goes to YouTube, so please review it on the web");
  const by = { userId: ctx.userId, name: await nameOf(ctx.userId), brandIds: ctx.brandIds };
  if (d.ok) await approvePost(ctx.workspaceId, id, by);
  else await rejectPost(ctx.workspaceId, id, by, d.comment);
  return onePost(ctx, id);
}
