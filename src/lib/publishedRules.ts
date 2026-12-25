// How a published post's comments and numbers are laid out. Pure, so tests/published.test.ts runs it.

type Line = { id: string; threadId: string; at: string };

/** Comments as conversations: the newest conversation first, and inside each the oldest message first. */
export function conversations<T extends Line>(list: T[]): T[][] {
  const by = new Map<string, T[]>();
  for (const c of list) by.set(c.threadId, [...(by.get(c.threadId) ?? []), c]);
  const time = (c: T) => new Date(c.at).getTime();
  return [...by.values()].map((t) => t.sort((a, b) => time(a) - time(b))).sort((a, b) => time(b[0]) - time(a[0]));
}

/** The channel to open first: one that needs attention, else the first. */
export function firstTarget<T extends { status: string }>(targets: T[]): T | null {
  return targets.find((t) => t.status === "failed") ?? targets[0] ?? null;
}
