// The bell's rules, pure: fold repeated failures into one row, say which rows are unread, and pick each row's fix
// button. The badge counts groups, so 72 failures from one missing Pinterest board count as 1.
import type { ApiNotification, NotificationType } from "./api/notifications";

/** Events that need the person. Published and approved never count as unread. */
export const ATTENTION: NotificationType[] = ["post.failed", "channel.reconnect", "post.in_review", "post.rejected"];

/** What a client's bell asks for: approval events only (null: every type). */
export const bellTypes = (role: string): NotificationType[] | null => (role === "client" ? ["post.in_review", "post.approved", "post.rejected"] : null);

export type BellAction =
  | { kind: "retry"; postIds: string[]; channelId: string }
  | { kind: "reconnect" }
  | { kind: "open"; postId: string }
  | { kind: "link"; url: string }
  | null;

export type BellGroup = {
  key: string;
  type: NotificationType;
  at: string;
  count: number;
  channel_id: string | null;
  channel_name: string | null;
  network: string | null;
  reason: string | null;
  text: string | null;
  post_ids: string[];
  resolved: boolean;
  unread: boolean;
  action: BellAction;
};

const RETRYING = /\s*\(retrying\)$/;
// Ids inside messages: a run of 6 or more digits.
const LONG_DIGITS = /\d{6,}/g;

/** A failure reason with the parts that change per post removed, so the same cause groups. Quoted names stay. */
export function reasonKey(reason: string | null): string {
  return (reason ?? "").trim().toLowerCase().replace(RETRYING, "").replace(LONG_DIGITS, "#").trim();
}

const time = (at: string) => Date.parse(at);
const newestFirst = (a: { at: string; id: string }, b: { at: string; id: string }) => time(b.at) - time(a.at) || (a.id === b.id ? 0 : a.id < b.id ? 1 : -1);

function keyOf(e: ApiNotification): string {
  if (e.type === "post.failed") return `failed|${e.channel_id ?? ""}|${reasonKey(e.reason)}`;
  if (e.type === "channel.reconnect") return `reconnect|${e.id}`;
  return e.id;
}

function actionOf(type: NotificationType, resolved: boolean, newest: ApiNotification, postIds: string[]): BellAction {
  if (type === "post.failed") return newest.channel_id && postIds.length ? { kind: "retry", postIds, channelId: newest.channel_id } : null;
  if (type === "channel.reconnect") return resolved ? null : { kind: "reconnect" };
  if (type === "post.published") return newest.url ? { kind: "link", url: newest.url } : null;
  return newest.post_id ? { kind: "open", postId: newest.post_id } : null;
}

/** Events folded into rows, newest first. seenAt: the person's "seen up to" time (null: nothing seen yet). */
export function groupEvents(events: ApiNotification[], seenAt: string | null): BellGroup[] {
  const buckets = new Map<string, ApiNotification[]>();
  for (const e of events) {
    const k = keyOf(e);
    const list = buckets.get(k);
    if (list) list.push(e);
    else buckets.set(k, [e]);
  }
  const seen = seenAt === null ? null : time(seenAt);
  const rows = [...buckets].map(([key, list]) => {
    const sorted = [...list].sort(newestFirst);
    const newest = sorted[0];
    const postIds = [...new Set(sorted.flatMap((e) => (e.post_id ? [e.post_id] : [])))];
    const resolved = newest.type === "channel.reconnect" && newest.resolved_at !== null;
    const unread = ATTENTION.includes(newest.type) && !resolved && (seen === null || time(newest.at) > seen);
    const group: BellGroup = {
      key,
      type: newest.type,
      at: newest.at,
      count: sorted.length,
      channel_id: newest.channel_id,
      channel_name: newest.channel_name,
      network: newest.network,
      reason: newest.reason,
      text: newest.text,
      post_ids: postIds,
      resolved,
      unread,
      action: actionOf(newest.type, resolved, newest, postIds),
    };
    return { group, id: newest.id };
  });
  return rows.sort((a, b) => newestFirst({ at: a.group.at, id: a.id }, { at: b.group.at, id: b.id })).map((r) => r.group);
}

/** How many groups are unread (groups, not events). */
export const unreadCount = (groups: BellGroup[]): number => groups.filter((g) => g.unread).length;
