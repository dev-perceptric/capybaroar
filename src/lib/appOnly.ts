// Networks that only people signed in to the app can use. The REST API, the MCP server, the partner API, webhooks, the
// in-app agent and anything that posts on its own can't see them or act on them. Pure, so tests/appOnly.test.ts runs it.
//
// YouTube is here because of the YouTube API Services Developer Policies: an app must not offer an API that gives access
// to YouTube data or features (III.I.15), and every upload and reply needs the person's own yes (III.I.2, III.C.3). Our
// privacy policy, homepage and answers to Google say the same, so don't take it out of this list without them.

export const APP_ONLY: ReadonlySet<string> = new Set(["youtube"]);

export const isAppOnly = (network: unknown): boolean => typeof network === "string" && APP_ONLY.has(network);

/** The channels a caller outside the app may know about. */
export const outsideChannels = <C extends { network: string }>(channels: C[]): C[] => channels.filter((c) => !isAppOnly(c.network));

/** The ids of the channels it may not. */
export const appOnlyIds = (channels: { id: string; network: string }[]): Set<string> => new Set(channels.filter((c) => isAppOnly(c.network)).map((c) => c.id));

type Targets = { post_targets: { channel_id: string }[] };

/** A post as a caller outside the app sees it: without its app-only channels. Null when it has no other channel. */
export function outsidePost<P extends Targets>(p: P, hidden: ReadonlySet<string>): P | null {
  const post_targets = p.post_targets.filter((t) => !hidden.has(t.channel_id));
  if (post_targets.length === p.post_targets.length) return p;
  return post_targets.length ? { ...p, post_targets } : null;
}

/** Whether a post also goes to an app-only channel. Such a post is only changed, sent again or deleted in the app. */
export const hasAppOnly = (p: Targets, hidden: ReadonlySet<string>): boolean => p.post_targets.some((t) => hidden.has(t.channel_id));

/** What a channel is called in the audit log. The log is kept 365 days, so a YouTube channel's own name never goes in. */
export const auditLabel = (network: unknown, name: string | null | undefined): string | null => (isAppOnly(network) ? "YouTube channel" : (name ?? null));

export const APP_ONLY_POST = "This post also goes to YouTube, so it can only be changed in Capybaroar";
