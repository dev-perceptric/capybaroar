import { createHash } from "node:crypto";
import { reasonKey } from "../notificationGroups";

// The phone's alerts, the pure half: which events send one, what makes two events the same alert, who gets it and what
// it says. A lock screen is for anyone who walks by, so an alert never holds a post's words or a person's comment.

export const ALERTS = ["post.in_review", "post.rejected", "post.failed", "channel.reconnect"] as const;
export type AlertType = (typeof ALERTS)[number];
export const isAlert = (v: unknown): v is AlertType => typeof v === "string" && (ALERTS as readonly string[]).includes(v);

/** How long an event waits, so a burst of the same thing becomes one alert. */
export const WAIT_MS = 30_000;
/** The same failure on the same channel stays silent this long after an alert about it. */
export const QUIET_MS = 3600_000;

export type AlertData = { post_id?: string | null; brand_id?: string | null; channel_id?: string | null };

const short = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);

/** Events with the same key are one alert. Null: nothing to tell about. */
export function alertKey(type: AlertType, d: Record<string, unknown>): string | null {
  const id = (k: string) => (typeof d[k] === "string" && d[k] ? (d[k] as string) : null);
  if (type === "post.in_review") return id("post_id") && `review:${id("brand_id") ?? "none"}`;
  if (type === "post.rejected") return id("post_id") && `rejected:${id("post_id")}`;
  if (type === "channel.reconnect") return id("channel_id") && `reconnect:${id("channel_id")}`;
  return id("channel_id") && `failed:${id("channel_id")}:${short(reasonKey(typeof d.error === "string" ? d.error : null))}`;
}

export type Member = { user_id: string; role: string; brand_ids: string[] | null };

/** Who hears about it. author: who wrote the post, or every post that waits (they don't need to hear of their own). Brands limit editors and clients, as on the web. */
export function alertPeople(type: AlertType, members: Member[], brandId: string | null, author: string | null): string[] {
  const manages = (m: Member) => m.role === "owner" || m.role === "admin";
  const sees = (m: Member) => manages(m) || !m.brand_ids || (brandId !== null && m.brand_ids.includes(brandId));
  const wants = (m: Member) => {
    if (type === "post.in_review") return m.role !== "editor" && m.user_id !== author;
    if (type === "post.rejected") return m.user_id === author;
    return m.role !== "client";
  };
  return members.filter((m) => sees(m) && wants(m)).map((m) => m.user_id);
}

export type Words = { title: string; body: string };

/** What the alert says. n: how many posts it's about. */
export function alertWords(type: AlertType, a: { brand: string | null; channel: string | null; n: number }): Words {
  const brand = a.brand ?? "Capybaroar";
  const channel = a.channel ?? "a channel";
  if (type === "post.in_review") return { title: brand, body: a.n === 1 ? "A post is ready for you to approve" : `${a.n} posts are ready for you to approve` };
  if (type === "post.rejected") return { title: brand, body: "Someone asked for changes to your post" };
  if (type === "channel.reconnect") return { title: brand, body: `Please reconnect ${channel}, so its posts can go out` };
  return { title: brand, body: a.n === 1 ? `A post to ${channel} didn't go out` : `${a.n} posts to ${channel} didn't go out` };
}

/** Expo's name for a phone. */
export const isPushToken = (v: unknown): v is string => typeof v === "string" && /^Expo(nent)?PushToken\[[\w-]{10,150}\]$/.test(v);

/** The alerts a phone asked for: at least an empty list, nothing unknown. */
export function cleanEvents(v: unknown): AlertType[] | null {
  if (v === undefined) return [...ALERTS];
  return Array.isArray(v) && v.every(isAlert) ? [...new Set(v)] : null;
}

/** The phones Expo says are gone: the app was deleted, or its alerts are off for good. Answers come in the order sent. */
export function goneTokens(sent: string[], tickets: unknown): string[] {
  if (!Array.isArray(tickets)) return [];
  return sent.filter((_, i) => (tickets[i] as { details?: { error?: string } } | undefined)?.details?.error === "DeviceNotRegistered");
}
