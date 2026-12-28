"use server";

import { getBrandCtx } from "@/lib/brands";
import { getCtx, writerCtx } from "@/lib/session";
import { bellFeed, markSeen } from "@/lib/notifications";
import { retryIds, seenTime, type BellGroup } from "@/lib/notificationGroups";
import { retryPost } from "@/lib/posts";
import { record } from "@/lib/auditActor";
import { adminClient } from "@/lib/supabase/server";
import { must } from "@/lib/must";
import { auditLabel } from "@/lib/appOnly";

// The bell in the sidebar (src/components/NotificationBell.tsx). Read state is the app's only: not in the API or MCP.

/** The bell's rows and how many are unread. */
export async function loadBell(): Promise<{ groups: BellGroup[]; unread: number }> {
  const { groups, unread } = await bellFeed(await getBrandCtx());
  return { groups, unread };
}

/** Mark everything up to `at` (the newest row the person saw) as seen in this workspace. */
export async function markBellSeen(at: string): Promise<void> {
  const ctx = await getCtx();
  await markSeen(ctx.userId, ctx.workspaceId, seenTime(at, Date.now()));
}

/** Send these posts' failed part on one channel again, one post after another. Owners, admins and editors only. */
export async function retryGroup(postIds: string[], channelId: string): Promise<{ done: number; failed: { postId: string; error: string }[] }> {
  const ctx = await writerCtx();
  if (typeof channelId !== "string" || !channelId) throw new Error("Pick a channel");
  const actor = { role: ctx.role, brandIds: ctx.brandIds, brandId: null };
  let done = 0;
  const failed: { postId: string; error: string }[] = [];
  for (const postId of retryIds(postIds)) {
    try {
      await retryPost(ctx.workspaceId, ctx.userId, postId, [channelId], actor);
      done++;
    } catch (e) {
      failed.push({ postId, error: e instanceof Error ? e.message : String(e) });
    }
  }
  if (done) {
    const { data: ch } = must(await adminClient().from("channels").select("name, network").eq("id", channelId).eq("workspace_id", ctx.workspaceId).maybeSingle());
    await record({ workspaceId: ctx.workspaceId, action: "post.retried", target: { type: "channel", id: channelId, label: auditLabel(ch?.network, ch?.name as string | undefined) }, meta: { posts: done, failed: failed.length, network: (ch?.network as string | undefined) ?? null } }, ctx);
  }
  return { done, failed };
}
