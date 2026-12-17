import "server-only";
import { adminClient } from "./supabase/server";
import type { BrandCtx } from "./brands";
import { ATTENTION, BELL_OTHER_EVENTS, QUIET, bellScope, bellTypes, groupEvents, mergeBellReads, recentEvents, unreadCount, type BellGroup } from "./notificationGroups";
import { TIE_ROOM, fromDecision, fromReconnect, fromReview, fromTarget, inScope, mergePage, type ApiNotification, type Cursor, type DecisionRow, type NotificationPage, type NotificationType, type LostRow, type ReviewRow, type TargetRow } from "./api/notifications";

// The notifications list, read from where each event already lives (rules and merging in api/notifications.ts):
// published and failed channels (post_targets), posts waiting for approval (posts in review), approval decisions
// (post_comments) and channels to reconnect (channel_lost). Five small indexed reads per page, nothing stored.

export type NotificationQuery = { limit: number; cursor: Cursor | null; types: NotificationType[] | null };

type Read = { type: NotificationType[]; run: (db: ReturnType<typeof adminClient>, n: number) => Promise<ApiNotification[]> };

const rows = <T,>(r: { data: unknown; error: { message: string } | null }): T[] => {
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? []) as T[];
};
const present = <T,>(v: T | null): v is T => v !== null;

/** One page of a workspace's events, newest first. `scope`: only these brands' (null: every brand). */
export async function listNotifications(workspaceId: string, scope: string[] | null, q: NotificationQuery): Promise<NotificationPage> {
  if (scope && !scope.length) return { notifications: [], next_cursor: null };
  const until = q.cursor?.at ?? null;
  const targets = (status: "published" | "failed", at: "published_at" | "failed_at") => async (db: ReturnType<typeof adminClient>, n: number) => {
    let r = db.from("post_targets").select(`id, channel_id, url, error, ${at}, posts!inner(id, brand_id, text), channels(name, network)`).eq("workspace_id", workspaceId).eq("status", status).not(at, "is", null);
    if (scope) r = r.in("posts.brand_id", scope);
    if (until) r = r.lte(at, until);
    const list = rows<TargetRow>(await r.order(at, { ascending: false }).limit(n));
    return list.map((t) => fromTarget(status === "published" ? "post.published" : "post.failed", t)).filter(present);
  };
  const reads: Read[] = [
    { type: ["post.published"], run: targets("published", "published_at") },
    { type: ["post.failed"], run: targets("failed", "failed_at") },
    {
      type: ["post.in_review"],
      run: async (db, n) => {
        let r = db.from("posts").select("id, brand_id, text, updated_at").eq("workspace_id", workspaceId).eq("status", "review");
        if (scope) r = r.in("brand_id", scope);
        if (until) r = r.lte("updated_at", until);
        return rows<ReviewRow>(await r.order("updated_at", { ascending: false }).limit(n)).map(fromReview);
      },
    },
    {
      type: ["post.approved", "post.rejected"],
      run: async (db, n) => {
        const kinds = (["approved", "rejected"] as const).filter((k) => !q.types || q.types.includes(`post.${k}`));
        let r = db.from("post_comments").select("id, kind, author_name, body, created_at, posts!inner(id, brand_id, text)").eq("workspace_id", workspaceId).in("kind", kinds);
        if (scope) r = r.in("posts.brand_id", scope);
        if (until) r = r.lte("created_at", until);
        return rows<DecisionRow>(await r.order("created_at", { ascending: false }).limit(n)).map(fromDecision).filter(present);
      },
    },
    {
      type: ["channel.reconnect"],
      run: async (db, n) => {
        let r = db.from("channel_lost").select("id, channel_id, brand_id, lost_at, resolved_at, channels(name, network)").eq("workspace_id", workspaceId);
        if (scope) r = r.in("brand_id", scope);
        if (until) r = r.lte("lost_at", until);
        return rows<LostRow>(await r.order("lost_at", { ascending: false }).limit(n)).map(fromReconnect);
      },
    },
  ];
  const db = adminClient();
  const wanted = reads.filter((x) => !q.types || x.type.some((t) => q.types!.includes(t)));
  const lists = await Promise.all(wanted.map((x) => x.run(db, q.limit + TIE_ROOM)));
  const page = mergePage(lists, q.limit, q.cursor);
  return { ...page, notifications: page.notifications.filter((n) => inScope(n, scope)) };
}

/** How many of the newest events the bell reads before grouping. */
export const BELL_EVENTS = 200;
export { bellTypes };

/** The bell: the newest events of the last 30 days in the brands this person may see (approval events only for a
 *  client), grouped, with how many groups are unread since their seen time for this workspace. */
export async function bellFeed(ctx: BrandCtx): Promise<{ groups: BellGroup[]; unread: number; seenAt: string | null }> {
  const scope = bellScope(ctx);
  const clientTypes = bellTypes(ctx.role);
  // Everyone else: attention events and quiet ones are read apart, so a burst of published posts can't push a failure out.
  const [events, seenAt] = await Promise.all([
    clientTypes
      ? listNotifications(ctx.workspaceId, scope, { limit: BELL_EVENTS, cursor: null, types: clientTypes }).then((p) => p.notifications)
      : Promise.all([
          listNotifications(ctx.workspaceId, scope, { limit: BELL_EVENTS, cursor: null, types: ATTENTION }),
          listNotifications(ctx.workspaceId, scope, { limit: BELL_OTHER_EVENTS, cursor: null, types: QUIET }),
        ]).then(([a, o]) => mergeBellReads(a.notifications, o.notifications)),
    readSeen(ctx.userId, ctx.workspaceId),
  ]);
  const groups = groupEvents(recentEvents(events, Date.now()), seenAt);
  return { groups, unread: unreadCount(groups), seenAt };
}

async function readSeen(userId: string, workspaceId: string): Promise<string | null> {
  const { data, error } = await adminClient().from("notification_seen").select("seen_at").eq("user_id", userId).eq("workspace_id", workspaceId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.seen_at as string | undefined) ?? null;
}

/** Remember that this person has seen everything up to `at` in this workspace. Never moves the time back
 *  (mark_notifications_seen, 056_notification_bell.sql). */
export async function markSeen(userId: string, workspaceId: string, at: string): Promise<void> {
  const { error } = await adminClient().rpc("mark_notifications_seen", { p_user: userId, p_workspace: workspaceId, p_at: at });
  if (error) throw new Error(error.message);
}
