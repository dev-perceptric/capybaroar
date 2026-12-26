// The bell's rules, pure: fold repeated failures into one row, say which rows are unread, and pick each row's fix
// button. The badge counts groups, so 72 failures from one missing Pinterest board count as 1.
import type { ApiNotification, NotificationType } from "./api/notifications";

/** Events that need the person. Published and approved never count as unread. */
export const ATTENTION: NotificationType[] = ["post.failed", "channel.reconnect", "post.in_review", "post.rejected"];

/** What a client's bell asks for: approval events only (null: every type). */
export const bellTypes = (role: string): NotificationType[] | null => (role === "client" ? ["post.in_review", "post.approved", "post.rejected"] : null);

/** Quiet events (published, approved) the bell reads next to the attention ones, so they can't push a failure out. */
export const BELL_OTHER_EVENTS = 30;
export const QUIET: NotificationType[] = ["post.published", "post.approved"];

/** The two bell reads as one list: each event once (by id), newest first. */
export function mergeBellReads(attention: ApiNotification[], other: ApiNotification[]): ApiNotification[] {
  const byId = new Map<string, ApiNotification>();
  for (const e of [...attention, ...other]) byId.set(e.id, e);
  return [...byId.values()].sort(newestFirst);
}

/** How far back the bell looks, in days. */
export const BELL_DAYS = 30;
/** The most posts one Retry sends again. */
export const RETRY_MAX = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
/** How far ahead of the server a browser's clock may be when it says what it saw. */
const CLOCK_SLACK_MS = 60 * 1000;

/** The brands the bell reads: every brand the person may see (null: all), not the switcher's pick. The seen time is
 *  one per person per workspace, so a bell that followed the switcher would mark the other brands' events read
 *  without the person seeing them. */
export const bellScope = (ctx: { brandIds: string[] | null }): string[] | null => ctx.brandIds;

/** Events from the last BELL_DAYS days. */
export const recentEvents = <T extends { at: string }>(events: T[], now: number): T[] => events.filter((e) => Date.parse(e.at) >= now - BELL_DAYS * DAY_MS);

/** The posts one Retry sends again: each once, in the order given, at most RETRY_MAX. Anything not a string is dropped. */
export function retryIds(ids: string[]): string[] {
  if (!Array.isArray(ids)) throw new Error("Select the posts to retry");
  return [...new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0))].slice(0, RETRY_MAX);
}

/** A "seen up to" time from the browser, as ISO. Throws unless it's a date no more than a minute ahead of `now`. */
export function seenTime(at: string, now: number): string {
  const ms = typeof at === "string" && at ? Date.parse(at) : NaN;
  if (Number.isNaN(ms)) throw new Error("Invalid time");
  if (ms > now + CLOCK_SLACK_MS) throw new Error("That time is in the future");
  return new Date(ms).toISOString();
}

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
  /** The newest event's brand: Open switches to it first when another brand is picked. */
  brand_id: string | null;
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
      brand_id: newest.brand_id,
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
