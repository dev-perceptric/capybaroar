// The monthly X limits, the pure half (covered by tests/xLimits.test.ts). X bills us for every post, $0.015, and $0.20
// for one with a link, so each plan has a number of X posts and how many of those may have a link (plans.ts).
// - Every post counts: each part of a thread is one, on each X channel it goes to.
// - Months are UTC calendar months, by the time the post goes out.
import type { ThreadPart } from "./networks";
import { partSettings } from "./thread";

/** accounts: X channels. posts: X posts a month. links: how many of those posts may have a link. */
export type XPlan = { accounts: number; posts: number; links: number };
export type XUnits = { posts: number; links: number };

// X turns bare domains into links too ("capybaroar.com"). It knows every ending; these are the ones people post.
// Endings that are mostly file names (.py, .sh, .md) are left out.
const ENDINGS = "com|net|org|io|co|ai|app|dev|me|tv|gg|xyz|info|biz|shop|store|online|site|tech|blog|news|live|link|page|club|design|studio|agency|media|social|so|to|ly|fm|be|us|uk|ca|au|nz|ie|in|de|fr|es|it|nl|pt|br|mx|ar|cl|pl|se|no|dk|fi|ch|at|cz|ro|gr|tr|ru|ua|jp|kr|cn|tw|hk|sg|my|th|vn|ph|id|za|ng|ke|eg|il|ae|sa|eu|asia|edu|gov|chat|cloud|pro|world|today|life|fun|art|academy|events|email";
const SCHEME = /\bhttps?:\/\/\S/i;
const BARE = new RegExp(`(?<![@\\w.-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\.)+(?:${ENDINGS})(?![\\w-]|\\.\\w|@)`, "i");

/** Whether X will show a link in this text, which is what it charges more for. */
export const hasLink = (text: string) => SCHEME.test(text) || BARE.test(text);

/** A quoted post goes out as its link (xText in providers/x.ts), so it counts as one. */
export const postHasLink = (text: string, settings: Record<string, string>) => hasLink(text) || !!settings.quote?.trim();

/** What one X channel's post uses: the post and its thread. */
export function xUnits(text: string, settings: Record<string, string>, thread: ThreadPart[] = []): XUnits {
  const later = partSettings(settings);
  const links = [postHasLink(text, settings), ...thread.map((p) => postHasLink(p.text, later))].filter(Boolean).length;
  return { posts: 1 + thread.length, links };
}

export const addUnits = (list: XUnits[]): XUnits => list.reduce((a, b) => ({ posts: a.posts + b.posts, links: a.links + b.links }), { posts: 0, links: 0 });

/** The UTC month around a date: from its first moment up to the next month's. */
export function monthOf(at: Date): { from: Date; to: Date } {
  return { from: new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), 1)), to: new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1)) };
}

const n = (v: number) => v.toLocaleString("en-US");
const NO_X = "Posting to X comes with a paid plan. Upgrade to use it.";

/** Why these posts don't fit this month, or null when they do. */
export function xRefusal(plan: XPlan, used: XUnits, adding: XUnits, trial = false): string | null {
  if (!adding.posts) return null;
  if (!plan.posts) return NO_X;
  const whose = trial ? "Your trial" : "Your plan";
  const left = (max: number, u: number) => n(Math.max(0, max - u));
  if (used.posts + adding.posts > plan.posts) return `${whose} allows ${n(plan.posts)} X posts a month and ${left(plan.posts, used.posts)} are left. Upgrade to post more.`;
  if (adding.links && used.links + adding.links > plan.links) return `${whose} allows ${n(plan.links)} X posts with a link a month and ${left(plan.links, used.links)} are left. Take the link out or upgrade.`;
  return null;
}

/** Why another X account can't be connected, or null when it can. */
export function xAccountRefusal(plan: XPlan, have: number, adding: number, trial = false): string | null {
  if (adding <= 0 || have + adding <= plan.accounts) return null;
  if (!plan.accounts) return NO_X;
  return `${trial ? "Your trial" : "Your plan"} allows ${n(plan.accounts)} X ${plan.accounts === 1 ? "account" : "accounts"}. Upgrade to add more.`;
}
