import type { NetworkId } from "../networks";

/** What a network gives back when someone connects: one or more accounts (a person, their Pages). */
export type Account = {
  accountId: string;
  name: string;
  username?: string | null;
  avatar?: string | null;
  accessToken: string;
  refreshToken?: string | null;
  expiresAt?: Date | null;
  extra?: Record<string, unknown>;
  /** Characters this account may post when it's more than its network allows (X Premium). */
  textLimit?: number | null;
};

/** The stored tokens for one channel, already decrypted. */
export type Secret = { accessToken: string; refreshToken: string | null; expiresAt: Date | null; extra: Record<string, unknown> };

export type MediaFile = { url: string; mime: string; size: number; name: string; alt?: string | null; bytes: () => Promise<Buffer> };

/**
 * One post for one channel. `text` is that channel's text (its own edit, or the shared text).
 * `settings` holds the network's own fields (see NETWORKS[].fields): first_comment, privacy, title, tags, format,
 * subreddit, board, link... always strings. `cover` is the picture chosen for a video, when the network takes one.
 */
export type Publishable = { text: string; media: MediaFile[]; settings: Record<string, string>; cover?: MediaFile | null; reply?: ReplyTo;
  /** The same for every try of one post, for a network that can look up what an earlier try already sent. */
  key?: string;
  /** Call it right before the request that makes the post public (and again once the network named it, with that name
   *  as `ref`). From then on a lost answer means "it may be out", and the post is looked up (`outcome`), never just
   *  sent again. */
  sending?: (ref?: string) => Promise<void> };

/**
 * A thread part's place: it answers `parent` (the part before), and `root` is the thread's first post. Both are ids
 * exactly as publish returned them. Only networks marked `thread` in networks.ts get one.
 */
export type ReplyTo = { parent: string; root: string };

/** An earlier request nobody heard back from: what the network called it (`sending`), and when it was sent. */
export type Asked = { ref: string | null; at: Date };

/** `note` reports something that went wrong after the post was already out (a first comment that failed). */
export type Published = { id: string; url?: string | null; note?: string | null };

/**
 * A published post as unpublish sees it: `id` and `url` exactly as publish returned them, when it went out, and how
 * many files and characters it had (Telegram sends an album or a long caption as several messages).
 */
export type Remote = { id: string; url: string | null; at: Date | null; media: number; text: string;
  /** The settings as last saved here, before an edit: what differs from them is what the person changed. */
  settings?: Record<string, string>;
};

/** One published post's results. Leave out (or null) whatever the network doesn't report. */
export type PostStats = {
  views?: number | null;
  reach?: number | null;
  impressions?: number | null;
  likes?: number | null;
  comments?: number | null;
  shares?: number | null;
  saves?: number | null;
  clicks?: number | null;
};

export type InboxKind = "comment" | "reply" | "mention" | "dm";

/**
 * One comment, reply, mention or message, as the network gives it. `networkId` is unique within the channel.
 * `parentId` is the comment it answers (null when it answers the post itself, or for a message). `threadId` groups a
 * conversation: the top-level comment or the DM conversation; leave it out when the network doesn't say and it is
 * worked out from `parentId`. `postRemoteId` is the post in the same form publish returns as `id`.
 * `mine` marks what the channel itself wrote (a reply sent from here or on the network). `extra` keeps what a reply,
 * like or hide needs later (a Bluesky cid, a LinkedIn object urn).
 */
export type InboxItem = {
  networkId: string;
  kind: InboxKind;
  threadId?: string | null;
  parentId?: string | null;
  postRemoteId?: string | null;
  postUrl?: string | null;
  postText?: string | null;
  url?: string | null;
  authorId?: string | null;
  authorName: string;
  authorHandle?: string | null;
  authorAvatar?: string | null;
  text: string;
  createdAt: Date;
  mine?: boolean;
  liked?: boolean;
  hidden?: boolean;
  extra?: Record<string, string>;
};

/** What a fetch starts from: the network's own cursor from last time, and the oldest item still worth reading. */
export type InboxQuery = { cursor: string | null; since: Date };

export type InboxBatch = { items: InboxItem[]; cursor: string | null };

/** A saved item, as reply, like and hide get it back. `likeRef` is what like returned (to undo it). */
export type InboxRef = Pick<InboxItem, "networkId" | "kind" | "threadId" | "parentId" | "postRemoteId" | "authorId" | "authorHandle"> & { likeRef?: string | null; extra: Record<string, string> };

/**
 * Comments and messages. `fetch` reads what's new; throw AuthError (reconnect), PostError (a permission or setting
 * is missing; no retry) or Error (try again next round). `enabled` is off when reading costs money per call and
 * isn't switched on (X). `like` returns what `unlike` needs, when the network wants one (Bluesky's like record).
 */
export type Inbox = {
  enabled?: () => boolean;
  /** Minutes between reads when 10 is too often for the network's quota or price (YouTube, X). */
  every?: number;
  fetch: (s: Secret, accountId: string, q: InboxQuery) => Promise<InboxBatch>;
  reply: (s: Secret, accountId: string, to: InboxRef, text: string) => Promise<{ id: string; url?: string | null }>;
  like?: (s: Secret, accountId: string, to: InboxRef, on: boolean) => Promise<string | null>;
  hide?: (s: Secret, accountId: string, to: InboxRef, on: boolean) => Promise<void>;
};

/** Values a person typed before signing in (a Mastodon server) and values kept between the two steps of sign-in. */
export type OAuthInput = Record<string, string>;

export type Provider = {
  network: NetworkId;
  /** Sign in with the network. Missing for networks connected with a form (Bluesky). */
  oauth?: {
    configured: () => boolean;
    /** Fields asked before sign-in (Mastodon: the server). */
    asks?: { key: string; label: string; placeholder?: string }[];
    /** The sign-in address. May return values to keep until exchange (an app registered on the fly). */
    authUrl: (o: { state: string; redirect: string; verifier: string; input: OAuthInput; /** The workspace that asked. */ owner?: string }) => string | Promise<string | { url: string; keep: OAuthInput }>;
    exchange: (o: { code: string; redirect: string; verifier: string; input: OAuthInput }) => Promise<Account[]>;
    /** The code from the return address when the network doesn't send `code` (WordPress sends the password itself). */
    codeFrom?: (q: URLSearchParams) => string | null;
    /** On when the return address comes back without our state (Post for Me), so it is read from the browser's cookie. */
    stateless?: () => boolean;
    /** What went wrong, in our words, from the return address. */
    problem?: (q: URLSearchParams) => string | null;
  };
  /**
   * Connected with a form instead of sign-in (Bluesky app password, Telegram channel, Discord webhook). A network with
   * both (WordPress) signs in first and offers the form as the other way.
   */
  form?: {
    configured: () => boolean;
    fields: { key: string; label: string; placeholder?: string; secret?: boolean; optional?: boolean }[];
    connect: (values: Record<string, string>) => Promise<Account[]>;
  };
  refresh?: (s: Secret) => Promise<Pick<Account, "accessToken" | "refreshToken" | "expiresAt">>;
  /** Whether these tokens can be refreshed. Defaults to having a refresh token. */
  refreshable?: (s: Secret) => boolean;
  /** Checks before scheduling: returns a reason this post can't go to this network. */
  check?: (p: Publishable) => string | null;
  /**
   * Post it. Throw AuthError (reconnect), PostError (the post is wrong, no retry) or Error (retry later).
   * Never throw after the post is live: report later problems (first comment) in `note`, or the retry posts twice.
   */
  publish: (s: Secret, accountId: string, p: Publishable) => Promise<Published>;
  /**
   * What came of a request whose answer was lost: the post when it's out, "none" when it isn't and may be sent again,
   * null when the network can't say (a person looks), a PostError when it refused the post in the end. Throw to ask
   * again later. Missing: always a person.
   */
  outcome?: (s: Secret, accountId: string, p: Publishable, asked: Asked) => Promise<Published | "none" | PostError | null>;
  /** Ends the app's access on the network's side when someone disconnects the channel. Best effort. */
  revoke?: (s: Secret) => Promise<void>;
  followers?: (s: Secret, accountId: string) => Promise<number | null>;
  /** The channel as it is now, with its followers, for networks whose rules ask for stored details to be kept fresh.
   *  Read once a day in place of `followers`; null when the network no longer has it. */
  profile?: (s: Secret, accountId: string) => Promise<{ name: string; username: string | null; avatar: string | null; followers: number | null } | null>;
  /**
   * Results for one published post. `remoteId` is exactly what publish returned as `id`.
   * Throw AuthError when the token is bad; return {} when the post is gone or the network has no numbers for it.
   */
  postStats?: (s: Secret, accountId: string, remoteId: string) => Promise<PostStats>;
  /** Comments, replies, mentions and messages for the Inbox. */
  inbox?: Inbox;
  /**
   * Delete a published post on the network. Missing when the network has no way to (Instagram, TikTok): people delete
   * it in the app. A post that's already gone counts as deleted: return, or let `call` throw NotFound (a 404).
   * Throw AuthError (reconnect) or Error (it stays, with the message shown). May return a note about what's left.
   */
  unpublish?: (s: Secret, accountId: string, r: Remote) => Promise<{ note?: string | null } | void>;
  /**
   * Change a published post on the network: its text, and the settings listed in the network's `edit.settings`.
   * `p` holds the whole new text and settings (unchanged ones too); files never change. Present only when the network's
   * API allows editing a live post, and `edit` is set in networks.ts. Throw AuthError (reconnect), PostError (the change
   * is wrong for the network, like too long) or Error (try again). The post stays as it was when this throws.
   */
  edit?: (s: Secret, accountId: string, r: Remote, p: Publishable) => Promise<void>;
  /** The post's text and editable settings as they are on the network now, for networks where people also change them there. */
  current?: (s: Secret, accountId: string, r: Remote) => Promise<{ text: string; settings: Record<string, string> }>;
  /** Why this post can't be deleted from here: an id that wasn't kept, a permission the channel wasn't given, too old. */
  unpublishable?: (s: Secret, r: Remote) => string | null;
};

/** Plain text from a little HTML (Mastodon statuses): line breaks kept, tags dropped, entities decoded. */
export function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>\s*<p[^>]*>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " })[e] ?? "")
    .trim();
}

/** A failure that a retry won't fix: the person must reconnect the channel. */
export class AuthError extends Error {}

/** A failure that a retry won't fix: the post itself is wrong for this network. */
export class PostError extends Error {}

/** A sign-in that worked but shared nothing to post to (no Facebook Page, no YouTube channel). A PostError, so it reads
 *  the same everywhere; the white-label connect tells it apart (cb_status=error&reason=no_accounts). */
export class NoAccounts extends PostError {}

/** The network answered 404: what was asked for isn't there (a deleted post). Still a plain, retryable Error elsewhere. */
export class NotFound extends Error {}

/** The network turned the request away (too many requests, down for a moment): nothing was posted, and it can be tried again. */
export class Refused extends Error {}

/** The error for an answer that isn't a yes: under 500 (and 503) the request wasn't taken, above it may have been. */
export const failure = (status: number, msg: string) => (status < 500 || status === 503 ? new Refused(msg) : new Error(msg));

/** The request never reached the network. */
const NEVER_SENT = new Set(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "ENETUNREACH", "EHOSTUNREACH", "UND_ERR_CONNECT_TIMEOUT", "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT"]);

/** Whether this failure means the post is certainly not out. Anything else (a timeout, a dropped line, a 500) may be. */
export function certain(e: unknown): boolean {
  if (e instanceof AuthError || e instanceof PostError || e instanceof NotFound || e instanceof Refused) return true;
  const x = e as { code?: string; cause?: { code?: string } } | null;
  return NEVER_SENT.has(x?.cause?.code ?? x?.code ?? "");
}

const bare = (t: string) => t.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim();
/**
 * Looks for a post among the account's newest: found by its text (links aside: networks rewrite them), "none" when
 * nothing at all went out since it was asked, null when something did but it doesn't match.
 */
export function findSent(list: { id: string; url?: string | null; text: string; at: Date }[], text: string, since: Date): Published | "none" | null {
  const after = list.filter((x) => x.at.getTime() >= since.getTime() - 5000);
  if (!after.length) return "none";
  const want = bare(text);
  const hit = want ? after.find((x) => bare(x.text) === want) : null;
  return hit ? { id: hit.id, url: hit.url ?? null } : null;
}

/** fetch that turns network errors into AuthError, PostError, NotFound (404) or a plain (retryable) Error. */
export async function call<T = Record<string, unknown>>(url: string, init: RequestInit = {}, opts: { what: string } = { what: "Request" }): Promise<T> {
  const res = await fetch(url, { ...init, signal: init.signal ?? AbortSignal.timeout(60000) });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (res.ok) return body as T;
  const msg = errorText(body) || `${res.status} ${res.statusText}`;
  const fb = (body as { error?: { code?: number } } | null)?.error?.code;
  if (res.status === 401 || fb === 190) throw new AuthError(`${opts.what}: ${msg}`);
  if (res.status === 400 || res.status === 403 || res.status === 422) throw new PostError(`${opts.what}: ${msg}`);
  if (res.status === 404) throw new NotFound(`${opts.what}: ${msg}`);
  throw failure(res.status, `${opts.what}: ${msg}`);
}

function errorText(body: unknown): string {
  if (!body) return "";
  if (typeof body === "string") return body.slice(0, 300);
  const b = body as Record<string, unknown>;
  const e = b.error as Record<string, unknown> | string | undefined;
  if (typeof e === "string") return String(b.error_description ?? b.message ?? e);
  if (e && typeof e === "object") return String(e.message ?? e.error_user_msg ?? JSON.stringify(e)).slice(0, 300);
  // X answers with a problem object: { title, detail, reason }.
  if (b.reason === "client-not-enrolled") return "the X app isn't attached to a Project in the X developer portal";
  return String(b.message ?? b.error_description ?? b.detail ?? b.title ?? JSON.stringify(b)).slice(0, 300);
}

export const form = (o: Record<string, string>) => new URLSearchParams(o);
export const qs = (o: Record<string, string>) => new URLSearchParams(o).toString();
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const isVideo = (m: MediaFile) => m.mime.startsWith("video/");
export const isPdf = (m: Pick<MediaFile, "mime">) => m.mime === "application/pdf";
