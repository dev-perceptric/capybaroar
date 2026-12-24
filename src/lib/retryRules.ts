// Retrying a post's failed channels, the pure half: which channels go again. The rest (savePost with retry) is in
// posts.ts, so a retry passes the same plan, settings, brand and approval checks as saving the post in the calendar.

/** A post's state as far as a retry cares. */
export type RetrySource = { status: string; post_targets: { channel_id: string; status: string }[] };

/** "conflict": nothing to retry now. "invalid_request": a channel that isn't in the post. */
export class RetryError extends Error {
  constructor(
    public code: "conflict" | "invalid_request",
    message: string,
  ) {
    super(message);
  }
}

/** Posts with channels that failed: all of them failed, or some went out and some failed. */
export const RETRYABLE = ["failed", "partial"];

/** The channels to send again: every failed one, or the picked ones, which must be in the post and have failed. */
export function retryChannels(p: RetrySource, picked: string[] | null): string[] {
  if (!RETRYABLE.includes(p.status)) throw new RetryError("conflict", `Only a post that failed can be retried. This one is ${p.status}.`);
  const failed = p.post_targets.filter((t) => t.status === "failed").map((t) => t.channel_id);
  if (!failed.length) throw new RetryError("conflict", "This post has no failed channels");
  if (!picked) return failed;
  const inPost = new Set(p.post_targets.map((t) => t.channel_id));
  const missing = picked.find((c) => !inPost.has(c));
  if (missing) throw new RetryError("invalid_request", `Channel ${missing} isn't in this post`);
  const fine = picked.find((c) => !failed.includes(c));
  if (fine) throw new RetryError("conflict", `Channel ${fine} didn't fail. Only failed channels can be retried.`);
  return [...new Set(picked)];
}

/** Corrections to send with a retry, by channel: a new text (null: the shared one) and the settings that change. */
export type RetryFixes = Record<string, { text?: string | null; settings?: Record<string, string> }>;

type Failed = { channel_id: string; text: string | null; settings: Record<string, string> | null };

/**
 * What each channel sends this time: what's saved, with its corrections over it. A setting that isn't named keeps its
 * saved value, so correcting a title never makes a private video public.
 */
export function fixedTargets(targets: Failed[], send: string[], fixes: RetryFixes = {}): { channelId: string; text: string | null; settings: Record<string, string> }[] {
  const stray = Object.keys(fixes).find((c) => !send.includes(c));
  if (stray) throw new RetryError("invalid_request", `Channel ${stray} isn't being sent again`);
  return targets
    .filter((t) => send.includes(t.channel_id))
    .map((t) => {
      const fix = fixes[t.channel_id];
      return { channelId: t.channel_id, text: fix?.text === undefined ? t.text : fix.text, settings: { ...(t.settings ?? {}), ...fix?.settings } };
    });
}
