// What X costs, the pure half. X bills us for each post, and about 13 times more for one with a link ($0.20, against
// $0.015: docs.x.com/x-api/getting-started/pricing, read 2026-12-30). So each plan has a number of X accounts and X
// posts a month (plans.ts), and a link takes credits. No Supabase, so tests and the composer read the same rules.
import { hasLink, type ThreadPart } from "./networks";

/** Credits for each X post with a link in it. One credit is one cent. */
export const X_LINK_CREDITS = 20;

/** The credits one post takes. A quoted post goes out as a link, so it counts as one. */
export const xCredits = (text: string, settings: Record<string, string> = {}) => (hasLink(text) || settings.quote?.trim() ? X_LINK_CREDITS : 0);

/** What a whole thread takes: X posts, and credits for the ones with links. `done`: parts already out. */
export function xCost(text: string, thread: ThreadPart[], settings: Record<string, string> = {}, done = 0) {
  const each = [xCredits(text, settings), ...thread.map((p) => xCredits(p.text))].slice(done);
  return { posts: each.length, credits: each.reduce((a, b) => a + b, 0) };
}

/** Whether two times are in the same calendar month (UTC), which is how X posts are counted. */
export const sameMonth = (a: Date, b: Date) => a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth();
