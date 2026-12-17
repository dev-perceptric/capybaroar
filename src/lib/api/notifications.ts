// The notifications list (list_notifications, GET /api/v1/notifications): recent events read from records that
// already exist, newest first, a page at a time. There is no notifications table: each kind of event is read from
// where it lives (published and failed channels of a post, posts in review, approval decisions, channels to
// reconnect, 054_notifications.sql) and the lists are merged here. Pure, so tests cover paging and merging.
import { bad } from "./input";

/** The same names as the webhook events. */
export const NOTIFICATION_TYPES = ["post.published", "post.failed", "post.in_review", "post.approved", "post.rejected", "channel.reconnect"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** One event. reason: why a post failed, or what a rejection asked to change. by: who approved or rejected it. resolved_at: when a channel.reconnect was fixed (null on every other event, and while the channel still needs a reconnect). */
export type ApiNotification = {
  id: string;
  type: NotificationType;
  at: string;
  brand_id: string | null;
  post_id: string | null;
  channel_id: string | null;
  channel_name: string | null;
  network: string | null;
  text: string | null;
  url: string | null;
  reason: string | null;
  by: string | null;
  resolved_at: string | null;
};

export type NotificationPage = { notifications: ApiNotification[]; next_cursor: string | null };

export const MAX_NOTIFICATIONS = 100;
export const DEFAULT_NOTIFICATIONS = 50;
/** Each source reads this many more than a page, so events sharing the cursor's exact time are never skipped. */
export const TIE_ROOM = 50;

/** Where a page starts: strictly older than this event (its time, then its id). */
export type Cursor = { at: string; id: string };

const PREVIEW = 140;
const MAX_CURSOR = 400;
const MAX_CURSOR_ID = 200;
// Runs of any white space, line breaks included: "a \n\t b" becomes "a b"; "ab" has none.
const SPACES = /\s+/g;

/** A post's text on one line, cut to 140 characters. */
export const preview = (text: string | null | undefined) => {
  const t = (text ?? "").replace(SPACES, " ").trim();
  if (!t) return null;
  return t.length > PREVIEW ? `${t.slice(0, PREVIEW - 1)}…` : t;
};

export function encodeCursor(c: Cursor): string {
  return Buffer.from(`${c.at}|${c.id}`, "utf8").toString("base64url");
}

export function decodeCursor(v: string): Cursor {
  let raw = "";
  try {
    raw = Buffer.from(v, "base64url").toString("utf8");
  } catch {
    raw = "";
  }
  const i = raw.indexOf("|");
  const at = i > 0 ? raw.slice(0, i) : "";
  const id = i > 0 ? raw.slice(i + 1) : "";
  if (!at || !id || id.length > MAX_CURSOR_ID || Number.isNaN(Date.parse(at))) throw bad("cursor must be a next_cursor from this list");
  return { at: new Date(at).toISOString(), id };
}

/** What a caller sends: how many (1 to 100, 50 by default), where to start, one brand and some types only. */
export function notificationQuery(v: { limit?: unknown; cursor?: unknown; types?: unknown }): { limit: number; cursor: Cursor | null; types: NotificationType[] | null } {
  let limit = DEFAULT_NOTIFICATIONS;
  if (v.limit != null && v.limit !== "") {
    const n = Number(v.limit);
    if (!Number.isInteger(n) || n < 1 || n > MAX_NOTIFICATIONS) throw bad(`limit must be a whole number from 1 to ${MAX_NOTIFICATIONS}`);
    limit = n;
  }
  let cursor: Cursor | null = null;
  if (v.cursor != null && v.cursor !== "") {
    if (typeof v.cursor !== "string" || v.cursor.length > MAX_CURSOR) throw bad("cursor must be a next_cursor from this list");
    cursor = decodeCursor(v.cursor);
  }
  let types: NotificationType[] | null = null;
  if (v.types != null && v.types !== "") {
    const list = typeof v.types === "string" ? v.types.split(",").map((x) => x.trim()).filter(Boolean) : v.types;
    if (!Array.isArray(list) || !list.length) throw bad(`types must be a list of ${NOTIFICATION_TYPES.join(", ")}`);
    const unknown = list.find((t) => typeof t !== "string" || !(NOTIFICATION_TYPES as readonly string[]).includes(t));
    if (unknown !== undefined) throw bad(`Unknown type "${String(unknown)}". Use ${NOTIFICATION_TYPES.join(", ")}`);
    types = [...new Set(list as NotificationType[])];
  }
  return { limit, cursor, types };
}

/** Newest first; the same time goes by id, so the order (and the cursor) never wobbles. */
export const newestFirst = (a: Pick<ApiNotification, "at" | "id">, b: Pick<ApiNotification, "at" | "id">) => {
  const d = Date.parse(b.at) - Date.parse(a.at);
  if (d !== 0) return d;
  if (a.id === b.id) return 0;
  return a.id < b.id ? 1 : -1;
};

/** Older than the cursor: an earlier time, or the same time and a smaller id. */
export const olderThan = (n: Pick<ApiNotification, "at" | "id">, c: Cursor | null) => {
  if (!c) return true;
  const d = Date.parse(n.at) - Date.parse(c.at);
  return d < 0 || (d === 0 && n.id < c.id);
};

/**
 * One page from every source's newest events (each already read up to the cursor's time, newest first): merged,
 * deduplicated by id, past the cursor only, the first `limit`. next_cursor is set when more may follow.
 */
export function mergePage(sources: ApiNotification[][], limit: number, cursor: Cursor | null): NotificationPage {
  const fresh = sources.flat().filter((n) => !Number.isNaN(Date.parse(n.at)) && olderThan(n, cursor));
  const byId = new Map(fresh.map((n) => [n.id, { ...n, at: new Date(n.at).toISOString() }] as const));
  const all = [...byId.values()].sort(newestFirst);
  const page = all.slice(0, limit);
  const last = page[page.length - 1];
  return { notifications: page, next_cursor: all.length > limit && last ? encodeCursor({ at: last.at, id: last.id }) : null };
}

/** Only these brands' events (null: every brand). An event of no brand is shown only when every brand is allowed. */
export const inScope = (n: Pick<ApiNotification, "brand_id">, brandIds: string[] | null) => !brandIds || (n.brand_id != null && brandIds.includes(n.brand_id));

// Rows as the database returns them, turned into events.

type PostRef = { id: string; brand_id: string | null; text: string | null } | null;
type ChannelRef = { name: string | null; network: string | null } | null;
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));

export type TargetRow = { id: string; channel_id: string; url?: string | null; error?: string | null; published_at?: string | null; failed_at?: string | null; posts: PostRef | PostRef[]; channels: ChannelRef | ChannelRef[] };
export type ReviewRow = { id: string; brand_id: string | null; text: string | null; updated_at: string };
export type DecisionRow = { id: number | string; kind: "approved" | "rejected"; author_name: string | null; body: string | null; created_at: string; posts: PostRef | PostRef[] };
export type LostRow = { id: string; channel_id: string; brand_id: string | null; lost_at: string; resolved_at: string | null; channels: ChannelRef | ChannelRef[] };

const base = { post_id: null, channel_id: null, channel_name: null, network: null, text: null, url: null, reason: null, by: null, resolved_at: null } as const;

export function fromTarget(type: "post.published" | "post.failed", t: TargetRow): ApiNotification | null {
  const p = one(t.posts);
  const c = one(t.channels);
  const at = type === "post.published" ? t.published_at : t.failed_at;
  if (!p || !at) return null;
  return {
    ...base,
    id: `${type === "post.published" ? "published" : "failed"}:${t.id}`,
    type,
    at,
    brand_id: p.brand_id,
    post_id: p.id,
    channel_id: t.channel_id,
    channel_name: c?.name ?? null,
    network: c?.network ?? null,
    text: preview(p.text),
    url: type === "post.published" ? (t.url ?? null) : null,
    reason: type === "post.failed" ? (t.error ?? null) : null,
  };
}

export const fromReview = (p: ReviewRow): ApiNotification => ({ ...base, id: `review:${p.id}`, type: "post.in_review", at: p.updated_at, brand_id: p.brand_id, post_id: p.id, text: preview(p.text) });

export function fromDecision(d: DecisionRow): ApiNotification | null {
  const p = one(d.posts);
  if (!p) return null;
  const approved = d.kind === "approved";
  return { ...base, id: `${d.kind}:${d.id}`, type: approved ? "post.approved" : "post.rejected", at: d.created_at, brand_id: p.brand_id, post_id: p.id, text: preview(p.text), reason: approved ? null : d.body?.trim() || null, by: d.author_name?.trim() || null };
}

/** One disconnect from channel_lost: its own event (by the loss id), kept after the channel is fixed. */
export function fromReconnect(r: LostRow): ApiNotification {
  const c = one(r.channels);
  return { ...base, id: `reconnect:${r.id}`, type: "channel.reconnect", at: r.lost_at, brand_id: r.brand_id, channel_id: r.channel_id, channel_name: c?.name ?? null, network: c?.network ?? null, resolved_at: r.resolved_at };
}
