// The app's rules, without React or the phone: what needs someone, how a time reads, holding an approval for a few
// seconds, and what stops a post from being sent. Covered by tests/phone-app.test.ts.
import type { AlertType, Channel, Inbox, Me, Post } from "./types";

const DAY = 86400000;

/** 2027-01-07, the day a moment falls on in the workspace's time zone. */
export const dayKey = (at: string | number | Date, tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));

/** A day key moved by whole days. */
export const addDays = (key: string, n: number) => new Date(Date.parse(`${key}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** The Monday to Sunday around a day. */
export const weekOf = (key: string) => {
  const monday = addDays(key, -((new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};

/** The whole weeks, Monday to Sunday, that a day's month touches. */
export const monthGrid = (key: string): string[][] => {
  const first = `${key.slice(0, 7)}-01`;
  const weeks: string[][] = [];
  for (let d = weekOf(first)[0]!; d.slice(0, 7) <= key.slice(0, 7); d = addDays(d, 7)) weeks.push(weekOf(d));
  return weeks;
};

/** The same day some months away, or that month's last day when it's shorter. */
export const addMonths = (key: string, n: number) => {
  const [y, m, d] = key.split("-").map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m + n, 0, 12));
  return `${last.toISOString().slice(0, 8)}${String(Math.min(d, last.getUTCDate())).padStart(2, "0")}`;
};

const part = (key: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(new Date(`${key}T12:00:00Z`));
export const monthName = (key: string, today: string) => part(key, key.slice(0, 4) === today.slice(0, 4) ? { month: "long" } : { month: "long", year: "numeric" });
export const weekday = (key: string, width: "long" | "narrow" = "long") => part(key, { weekday: width });

/** 5:00 PM, kept on one line. */
export const clock = (at: string | Date, tz: string) => new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(at)).replace(/\s/g, "\u00a0");

/** Today, 5:00 PM, then Tomorrow, Yesterday, or the date. */
export function when(at: string | Date, tz: string, now: Date = new Date()): string {
  const day = dayKey(at, tz);
  const today = dayKey(now, tz);
  const name = day === today ? "Today" : day === addDays(today, 1) ? "Tomorrow" : day === addDays(today, -1) ? "Yesterday" : part(day, { weekday: "short", month: "short", day: "numeric", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) });
  return `${name}, ${clock(at, tz)}`;
}

/** 12 minutes ago. */
export function ago(at: string, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - Date.parse(at)) / 60000));
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  return m < 1 ? "Just now" : m < 60 ? say(m, "minute") : m < 1440 ? say(Math.round(m / 60), "hour") : say(Math.round(m / 1440), "day");
}

/** The first line of a post, for a row. */
export const titleOf = (p: Pick<Post, "text" | "media">) => p.text.trim().split("\n")[0]?.trim() || (p.media[0]?.mime.startsWith("video/") ? "Video" : p.media.length ? "Photo" : "Empty post");

/** Friday, January 1 */
export const longDay = (day: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(new Date(`${day}T12:00:00Z`));

/** Jan 4 */
export const shortDay = (day: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" }).format(new Date(`${day}T12:00:00Z`));
/** Today, Tomorrow, or Sunday, January 3. */
export const dayTitle = (day: string, now: string) => (day === now ? "Today" : day === addDays(now, 1) ? "Tomorrow" : longDay(day));

/** 12 min, 2 h, 3 d: short enough for the corner of a row. */
export const shortAgo = (iso: string, now = Date.now()) => {
  const m = Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));
  return m < 1 ? "now" : m < 60 ? `${m} min` : m < 1440 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 1440)} d`;
};

/** "today, 5:00 PM", for the middle of a sentence. */
export const midSentence = (s: string) => s.replace(/^(Today|Tomorrow)/, (w) => w.toLowerCase());

/** A picture to show for a file: the small one for a row, the whole one to look at. A video has only its still. */
export const picture = (m: Post["media"][number] | undefined, big = false) => (!m ? null : m.mime.startsWith("video/") ? (m.preview_url !== m.url ? m.preview_url : null) : m.mime.startsWith("image/") ? (big ? (m.url ?? m.preview_url) : (m.preview_url ?? m.url)) : m.preview_url !== m.url ? m.preview_url : null);

/** What a network's sign-in brought back, when it's the answer to the one we started. */
export function connectAnswer(url: string, redirect: string, state: string): { code: string } | { error: string } {
  const q = new URL(url).searchParams;
  if (url.split("?")[0] !== redirect || q.get("state") !== state) return { error: "That sign-in didn’t match. Please try again." };
  const code = q.get("code");
  return code ? { code } : { error: q.get("error") || "Sign-in didn’t finish. Please try again." };
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Only the picked brand's things; null is every brand. */
export const inBrand = <T extends { brand_id: string | null }>(list: T[], brand: string | null) => (brand ? list.filter((x) => x.brand_id === brand) : list);

/** What Today shows, in the order it matters. */
export function today(a: { approvals: Post[]; posts: Post[]; channels: Channel[]; inbox: Inbox | null; canApprove: boolean; team: boolean; brand: string | null; now: Date }) {
  const approve = a.canApprove ? inBrand(a.approvals, a.brand) : [];
  const channels = inBrand(a.channels, a.brand);
  const mine = new Set(channels.map((c) => c.id));
  // A client can't fix a failed post, so it isn't a thing that needs them.
  const failed = a.team ? inBrand(a.posts, a.brand).filter((p) => p.status === "failed" || p.status === "partial") : [];
  const reconnect = channels.filter((c) => c.status === "reconnect");
  const threads = (a.inbox?.threads ?? []).filter((t) => !a.brand || mine.has(t.channel_id));
  const messages = a.brand ? threads.reduce((n, t) => n + t.open_count, 0) : (a.inbox?.open_count ?? 0);
  const next = inBrand(a.posts, a.brand)
    .filter((p) => p.status === "scheduled" && p.publish_at && Date.parse(p.publish_at) > a.now.getTime())
    .sort((x, y) => x.publish_at!.localeCompare(y.publish_at!))
    .slice(0, 3);
  const needs = [approve.length, failed.length, reconnect.length, messages].filter(Boolean).length;
  return { approve, failed, reconnect, messages, messageNetworks: [...new Set(threads.filter((t) => t.open_count).map((t) => a.channels.find((c) => c.id === t.channel_id)?.network ?? ""))].filter(Boolean), next, needs };
}

/** How long an approval waits on the phone, so a slip can be undone. */
export const HOLD_MS = 5000;

/** Holds one approval at a time. A second one sends the first, and so does leaving the screen or the app. */
export class Hold {
  private held: { id: string; send: () => void; timer: ReturnType<typeof setTimeout> } | null = null;
  constructor(private ms = HOLD_MS) {}
  get id() {
    return this.held?.id ?? null;
  }
  start(id: string, send: () => void) {
    this.flush();
    this.held = { id, send, timer: setTimeout(() => this.flush(), this.ms) };
  }
  /** Take it back. False when it was sent already. */
  undo(id: string): boolean {
    if (this.held?.id !== id) return false;
    clearTimeout(this.held.timer);
    this.held = null;
    return true;
  }
  flush() {
    const h = this.held;
    if (!h) return;
    clearTimeout(h.timer);
    this.held = null;
    h.send();
  }
}

/** Where a tap on an alert goes. */
export function alertRoute(data: unknown, workspaceId: string): string {
  const d = (data && typeof data === "object" ? data : {}) as { type?: AlertType; workspace_id?: string; post_id?: string };
  // Another workspace's alert: its post isn't in this sign-in.
  if (d.workspace_id && d.workspace_id !== workspaceId) return "/";
  if (d.type === "post.in_review") return "/review";
  const id = typeof d.post_id === "string" && /^[0-9a-f-]{36}$/i.test(d.post_id) ? d.post_id : null;
  if (id && (d.type === "post.rejected" || d.type === "post.failed")) return `/post/${id}`;
  return "/";
}

export const ALERT_NAMES: Record<AlertType, string> = {
  "post.in_review": "Posts to approve",
  "post.rejected": "Changes asked for",
  "post.failed": "Posts that didn’t go out",
  "channel.reconnect": "Accounts to reconnect",
};
/** The alerts someone can get. */
export const alertsFor = (me: Pick<Me, "role" | "can_approve">): AlertType[] => (me.role === "client" ? ["post.in_review"] : [...(me.can_approve ? (["post.in_review"] as const) : []), "post.rejected", "post.failed", "channel.reconnect"]);

export type PostForm = { text: string; media: { id: string | null }[]; channels: Channel[]; custom: Record<string, string>; settings: Record<string, Record<string, string>>; mode: "schedule" | "queue" | "draft"; at: Date };

/** The fields an account can't post without, given what's filled in already. */
export const neededSettings = (c: Channel, values: Record<string, string> = {}) =>
  c.settings.filter((s) => s.required && (!s.only_when || (Array.isArray(s.only_when.value) ? s.only_when.value : [s.only_when.value]).includes(values[s.only_when.key] ?? "")));

/** The first thing that stops this post, in words to show. null: it can be sent. */
export function problem(f: PostForm, now = new Date()): string | null {
  if (!f.channels.length) return "Pick at least one account";
  if (f.media.some((m) => !m.id)) return "Your file is still uploading";
  if (!f.text.trim() && !f.media.length && !Object.values(f.custom).some((t) => t.trim())) return "Write something or add a photo";
  if (f.mode === "draft") return null;
  for (const c of f.channels) {
    const over = (f.custom[c.id]?.trim() ? f.custom[c.id]! : f.text).length - c.character_limit;
    if (over > 0) return `${c.name} (${c.network_name}) is ${count(over, "letter")} too long`;
    if (c.needs_media && !f.media.length) return `${c.network_name} needs a photo or video`;
    const s = neededSettings(c, f.settings[c.id]).find((x) => !f.settings[c.id]?.[x.key]?.trim());
    if (s) return `${c.network_name} needs: ${s.label}`;
  }
  return f.mode === "schedule" && f.at.getTime() <= now.getTime() ? "Pick a time that’s still ahead" : null;
}

/** What POST /api/v1/posts takes. */
export const toBody = (f: PostForm) => {
  const ids = new Set(f.channels.map((c) => c.id));
  const only = <T,>(o: Record<string, T>, keep: (v: T) => boolean) => Object.fromEntries(Object.entries(o).filter(([k, v]) => ids.has(k) && keep(v)));
  const custom = only(f.custom, (t) => !!t.trim() && t !== f.text);
  const settings = only(f.settings, (s) => Object.keys(s).length > 0);
  return {
    text: f.text,
    channel_ids: [...ids],
    media_ids: f.media.flatMap((m) => (m.id ? [m.id] : [])),
    mode: f.mode,
    ...(f.mode === "queue" ? {} : { publish_at: f.at.toISOString() }),
    ...(Object.keys(custom).length ? { channel_text: custom } : {}),
    ...(Object.keys(settings).length ? { settings } : {}),
  };
};

/** The next whole hour, at least 30 minutes ahead. */
export const nextHour = (now = new Date()) => new Date(Math.ceil((now.getTime() + 1800000) / 3600000) * 3600000);

/** When a new post starts: the next whole hour, moved to the day picked on the calendar. */
export const startOn = (day: string | undefined, tz: string, now = new Date()) => {
  const at = nextHour(now);
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return at;
  const off = Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${dayKey(at, tz)}T12:00:00Z`)) / DAY);
  return off > 0 ? new Date(at.getTime() + off * DAY) : at;
};

export const past = (at: Date) => at.getTime() <= Date.now();

export const STATUS: Record<Post["status"], { word: string; tone: "gray" | "yellow" | "green" | "red" }> = {
  draft: { word: "Draft", tone: "gray" },
  review: { word: "To approve", tone: "yellow" },
  scheduled: { word: "Scheduled", tone: "gray" },
  publishing: { word: "Publishing", tone: "gray" },
  published: { word: "Published", tone: "green" },
  partial: { word: "Partly out", tone: "red" },
  failed: { word: "Didn’t go out", tone: "red" },
  deleted: { word: "Deleted", tone: "gray" },
};

/** The code from the address sign-in ends on, when it's the answer to the question we asked. */
export function codeFrom(url: string, redirect: string, state: string): { code: string } | { error: string } {
  const u = new URL(url);
  if (url.split("?")[0] !== redirect || u.searchParams.get("state") !== state) return { error: "That sign-in didn’t match. Please try again." };
  const code = u.searchParams.get("code");
  if (code) return { code };
  return { error: u.searchParams.get("error") === "access_denied" ? "" : "Sign-in didn’t finish. Please try again." };
}

/** Whether a message is about the plan, so a button to the plans goes with it. Networks write about their own plans
 *  too, so only a sentence of ours that starts this way counts. */
export const aboutPlan = (text: string) => /(^|[.!] )(Upgrade to|Pick a plan)\b/.test(text);

/** Where the workspace stands with its plan, in a few words. */
export function planLine(p: { name: string; trial_days: number; ended: boolean; past_due: boolean; period_end: string | null; renews: boolean }, tz: string): { title: string; line: string | null } {
  if (p.ended) return { title: "Pick a plan to keep posting", line: null };
  if (p.trial_days) return { title: `${count(p.trial_days, "day")} left on your ${p.name} trial`, line: null };
  const on = p.period_end ? new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: tz }).format(new Date(p.period_end)) : null;
  return { title: `You’re on ${p.name}`, line: p.past_due ? "Your last payment didn’t go through" : on ? `${p.renews ? "Renews" : "Ends"} ${on}` : null };
}

/** How long someone is away before the app looks for new screens, or starts over with them. */
export const AWAY = 30 * 60000;
/** Starting over is only for the main screens: anything else may hold words someone hasn't sent yet. */
export const startOver = (away: number, pending: boolean, at: string | undefined) => pending && away >= AWAY && at === "(tabs)";
