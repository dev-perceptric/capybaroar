import { AuthError, NotFound, PostError, call, qs, sleep, type Account, type MediaFile, type PostStats, type Provider, type Publishable, type Published, type Secret } from "./types";

// YouTube through Post for Me (api.postforme.dev), which has its own approved Google app: people sign in there and it
// uploads the videos. On when POSTFORME_API_KEY is set. Use a Post for Me project made only for Capybaroar, with its
// redirect URL set to APP_URL/integrations/social/youtube: the project decides where people land after signing in.
//
// A channel connected this way keeps only its Post for Me account id (extra.pfm), never a Google token. Comments, edits
// and deletes aren't in Post for Me's API, so they use the short-lived token it shows for the account, when it shows one.
const API = "https://api.postforme.dev/v1";
const key = () => process.env.POSTFORME_API_KEY?.trim() ?? "";
export const postForMeOn = () => Boolean(key());

type PfmAccount = { id: string; platform: string; username?: string | null; user_id: string; profile_photo_url?: string | null; access_token?: string | null; access_token_expires_at?: string | null; status: string; external_id?: string | null };
type PfmPost = { id: string; status: "draft" | "scheduled" | "processing" | "processed"; created_at?: string };
type PfmResult = { id: string; social_account_id: string; success: boolean; error?: unknown; platform_data?: { id?: string | null; url?: string | null } | null };
type PfmFeedItem = { platform_post_id: string; metrics?: Record<string, unknown> | null };

/** The Post for Me account behind a channel, or null for one connected with our own Google app. */
export const pfmId = (s: Pick<Secret, "extra">): string | null => (typeof s.extra?.pfm === "string" && s.extra.pfm ? s.extra.pfm : null);

/** One call. A refused key is our problem, not the channel's, so it never asks the person to reconnect. */
async function pfm<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!key()) throw new Error("YouTube isn't set up");
  try {
    return await call<T>(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${key()}`, ...(init.body ? { "Content-Type": "application/json" } : {}) } }, { what: "YouTube (Post for Me)" });
  } catch (e) {
    if (e instanceof AuthError) throw new Error(e.message);
    throw e;
  }
}

const accountOf = (id: string) => pfm<PfmAccount>(`/social-accounts/${encodeURIComponent(id)}`);

/** The account while it's connected. Gone or disconnected means the person signs in again. */
async function liveAccount(id: string): Promise<PfmAccount> {
  const a = await accountOf(id).catch((e: unknown) => {
    if (e instanceof NotFound) throw new AuthError("YouTube sign-in ended");
    throw e;
  });
  if (a.status !== "connected") throw new AuthError("YouTube sign-in ended");
  return a;
}

const NOT_HERE = "This YouTube channel's connection can't do that. Use YouTube Studio";

/** What YouTube's own API needs, for a channel connected through Post for Me. */
async function googleSecret(id: string, s: Secret): Promise<Secret> {
  const a = await liveAccount(id);
  const until = a.access_token_expires_at ? new Date(a.access_token_expires_at).getTime() : NaN;
  if (!a.access_token || !(until > Date.now() + 30_000)) throw new PostError(NOT_HERE);
  return { ...s, accessToken: a.access_token, refreshToken: null, expiresAt: new Date(until) };
}

/** Runs `fn` with a token YouTube takes. A token Google refuses isn't a lost channel here: Post for Me still holds it. */
export async function withGoogle<T>(s: Secret, fn: (s: Secret) => Promise<T>): Promise<T> {
  const id = pfmId(s);
  if (!id) return fn(s);
  const g = await googleSecret(id, s);
  try {
    return await fn(g);
  } catch (e) {
    if (e instanceof AuthError) throw new Error(e.message);
    throw e;
  }
}

/** Copies a file to Post for Me and returns its address there. Our own links are private and run out. */
async function upload(m: Pick<MediaFile, "mime">, bytes: Buffer): Promise<string> {
  const { upload_url, media_url } = await pfm<{ upload_url: string; media_url: string }>("/media/create-upload-url", { method: "POST" });
  const put = await fetch(upload_url, { method: "PUT", headers: { "Content-Type": m.mime }, body: new Uint8Array(bytes), signal: AbortSignal.timeout(8 * 60000) });
  if (!put.ok) throw new Error(`YouTube upload: ${put.status}`);
  return media_url;
}

const textOf = (e: unknown): string => (typeof e === "string" ? e : e && typeof e === "object" ? String((e as { message?: unknown }).message ?? JSON.stringify(e)) : "YouTube didn't take the video").slice(0, 300);
const SIGNED_OUT = /invalid_grant|invalid credentials|unauthori[sz]ed|token (has been |was )?(expired|revoked)|expired token/i;

/** How long one try waits for an upload to finish, under the 10 minutes a job is held. A later try picks it up again. */
let WAIT_MS = 7 * 60000;
let STEP_MS = 5000;
export const setPostForMeWait = (wait: number, step: number) => {
  WAIT_MS = wait;
  STEP_MS = step;
};

const resultOf = async (postId: string, account: string) => (await pfm<{ data?: PfmResult[] }>(`/social-post-results?${qs({ post_id: postId })}`)).data?.find((r) => r.social_account_id === account) ?? null;

/** The video resource youtube.ts builds, in Post for Me's names. */
export type VideoResource = { snippet: { title: string; description: string; tags: string[]; categoryId: string; defaultAudioLanguage?: string }; status: { privacyStatus: string; selfDeclaredMadeForKids: boolean; containsSyntheticMedia: boolean; license?: string; embeddable?: boolean } };

/**
 * Uploads a video. `p.key` is the same for every try of one post, so a retry finds the upload that's already running
 * (or done) and never posts the video twice. One that failed is sent again.
 */
export async function publishThrough(s: Secret, p: Publishable, v: VideoResource, picture: { mime: string; bytes: Buffer } | null): Promise<Published> {
  const id = pfmId(s)!;
  await liveAccount(id);
  const ref = `cb-${p.key ?? crypto.randomUUID()}`;
  let post: PfmPost | null = null;
  let done: PfmResult | null = null;
  if (p.key) {
    const had = (await pfm<{ data?: PfmPost[] }>(`/social-posts?${qs({ external_id: ref, limit: "20" })}`)).data ?? [];
    post = had.sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))[0] ?? null;
    if (post?.status === "processed") {
      done = await resultOf(post.id, id);
      if (done && !done.success) post = done = null;
    }
  }
  if (!post) {
    const url = await upload(p.media[0], await p.media[0].bytes());
    const thumb = picture ? await upload(picture, picture.bytes) : null;
    post = await pfm<PfmPost>("/social-posts", {
      method: "POST",
      body: JSON.stringify({
        caption: v.snippet.description || v.snippet.title,
        external_id: ref,
        social_accounts: [id],
        media: [{ url, ...(thumb ? { thumbnail_url: thumb } : {}) }],
        platform_configurations: {
          youtube: {
            title: v.snippet.title,
            description: v.snippet.description,
            tags: v.snippet.tags,
            category_id: v.snippet.categoryId,
            privacy_status: v.status.privacyStatus,
            made_for_kids: v.status.selfDeclaredMadeForKids,
            contains_synthetic_media: v.status.containsSyntheticMedia,
            localizations: {},
            ...(v.snippet.defaultAudioLanguage ? { default_language: v.snippet.defaultAudioLanguage } : {}),
            ...(v.status.license ? { license: v.status.license } : {}),
            ...(v.status.embeddable === undefined ? {} : { embeddable: v.status.embeddable }),
          },
        },
      }),
    });
  }
  for (const end = Date.now() + WAIT_MS; !done && Date.now() < end; ) {
    done = await resultOf(post.id, id);
    if (!done) await sleep(STEP_MS);
  }
  if (!done) throw new Error("YouTube is still working on this video");
  if (!done.success) {
    const why = textOf(done.error);
    if (SIGNED_OUT.test(why)) throw new AuthError(`YouTube: ${why}`);
    throw new PostError(`YouTube: ${why}`);
  }
  const url = done.platform_data?.url ?? null;
  const videoId = done.platform_data?.id || /(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/.exec(url ?? "")?.[1] || done.id;
  return { id: videoId, url: url ?? `https://www.youtube.com/watch?v=${videoId}`, note: null };
}

export async function statsThrough(s: Secret, videoId: string): Promise<PostStats> {
  const r = await pfm<{ data?: PfmFeedItem[] }>(`/social-account-feeds/${encodeURIComponent(pfmId(s)!)}?${qs({ platform_post_id: videoId, expand: "metrics" })}`);
  const m = r.data?.find((x) => x.platform_post_id === videoId)?.metrics;
  const out: PostStats = {};
  for (const k of ["views", "likes", "comments", "shares"] as const) if (typeof m?.[k] === "number") out[k] = m[k] as number;
  return out;
}

export async function profileThrough(s: Secret) {
  const a = await liveAccount(pfmId(s)!);
  return { name: a.username || "YouTube channel", username: a.username ?? null, avatar: a.profile_photo_url ?? null, followers: null as number | null };
}

export const forget = async (s: Secret) => {
  await pfm(`/social-accounts/${encodeURIComponent(pfmId(s)!)}`, { method: "DELETE" });
};

/**
 * Sign-in through Post for Me. It doesn't hand our state back, so the callback takes it from the cookie (`stateless`).
 * The account carries the workspace that asked (external_id), checked before it's saved: a made-up account id in the
 * return address can't bring in someone else's channel.
 */
export const pfmOauth: NonNullable<Provider["oauth"]> = {
  configured: postForMeOn,
  stateless: postForMeOn,
  authUrl: async ({ owner }) => {
    if (!owner) throw new Error("YouTube sign-in needs a workspace");
    const { url } = await pfm<{ url: string }>("/social-accounts/auth-url", { method: "POST", body: JSON.stringify({ platform: "youtube", external_id: owner, permissions: ["posts", "feeds"] }) });
    return { url, keep: { pfm: owner } };
  },
  codeFrom: (q) => (q.get("isSuccess") === "true" ? q.get("accountIds") : null),
  problem: (q) => {
    const e = q.get("error") ?? "";
    if (/external id already exists/i.test(e)) return "This YouTube channel is already connected in another workspace. Disconnect it there first";
    return q.get("isSuccess") === "false" ? "YouTube sign-in didn't finish" : null;
  },
  exchange: async ({ code, input }): Promise<Account[]> => {
    const ids = [...new Set(code.split(",").map((x) => x.trim()).filter((x) => /^[\w-]{1,80}$/.test(x)))].slice(0, 10);
    const found = await Promise.all(ids.map(accountOf));
    const ours = found.filter((a) => a.platform === "youtube" && a.status === "connected" && !!input.pfm && a.external_id === input.pfm);
    if (!ours.length) throw new PostError("YouTube sign-in didn't finish");
    return ours.map((a) => ({ accountId: a.user_id, name: a.username || "YouTube channel", username: a.username ?? null, avatar: a.profile_photo_url ?? null, accessToken: "postforme", refreshToken: null, expiresAt: null, extra: { pfm: a.id } }));
  },
};
