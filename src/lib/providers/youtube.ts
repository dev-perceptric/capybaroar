import { failure, AuthError, NoAccounts, PostError, call, form, isVideo, qs, type Account, type InboxItem, type MediaFile, type PostStats, type Provider, type Publishable, type Secret } from "./types";
import { forget, pfmId, pfmOauth, postForMeOn, profileThrough, publishThrough, statsThrough, withGoogle } from "./postforme";
import { captionsProblem, isPlaylistId, tagList, tagsProblem } from "../youtubeRules";

// YouTube: Google sign-in (offline access) + YouTube Data API v3, resumable video upload from our server.
// Until Google audits the app, uploads from an unverified API project are locked to private.
const API = "https://www.googleapis.com/youtube/v3";
const UPLOAD = "https://www.googleapis.com/upload/youtube/v3";
const TOKEN = "https://oauth2.googleapis.com/token";
const id = () => process.env.YOUTUBE_CLIENT_ID ?? "";
const secret = () => process.env.YOUTUBE_CLIENT_SECRET ?? "";
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const SCOPES = [
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  // Answering and removing comments (Inbox).
  "https://www.googleapis.com/auth/youtube.force-ssl",
  "https://www.googleapis.com/auth/userinfo.profile",
].join(" ");

type Channel = {
  id: string;
  snippet: { title: string; customUrl?: string; thumbnails?: { default?: { url?: string }; medium?: { url?: string } } };
  statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean };
};

/** Raw fetch for the upload steps (call() hides headers), with the same error mapping. */
async function send(url: string, init: RequestInit, what: string, timeout = 60000) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
  if (res.ok) return res;
  const msg = `${what}: ${res.status} ${(await res.text()).slice(0, 300)}`;
  if (res.status === 401) throw new AuthError(msg);
  if (res.status === 400 || res.status === 403 || res.status === 422) throw new PostError(msg);
  throw failure(res.status, msg);
}

type YtComment = { id: string; snippet: { authorDisplayName?: string; authorProfileImageUrl?: string; authorChannelUrl?: string; authorChannelId?: { value?: string }; textOriginal?: string; publishedAt: string; parentId?: string } };
type YtThread = { id: string; snippet: { videoId?: string; topLevelComment: YtComment }; replies?: { comments?: YtComment[] } };

const CATEGORIES = new Set(["1", "2", "10", "15", "17", "19", "20", "22", "23", "24", "25", "26", "27", "28", "29"]);

/** The video's snippet and status: title, description, tags, category, visibility, made for kids and the synthetic content label. */
export function videoResource(p: Pick<Publishable, "text" | "settings">) {
  return {
    snippet: { title: (p.settings.title ?? "").trim().slice(0, 100), description: p.text, tags: tagList(p.settings.tags), categoryId: CATEGORIES.has(p.settings.category) ? p.settings.category : "22", ...(p.settings.language ? { defaultAudioLanguage: p.settings.language } : {}) },
    status: {
      privacyStatus: p.settings.privacy || "public",
      selfDeclaredMadeForKids: p.settings.for_kids === "yes",
      containsSyntheticMedia: p.settings.synthetic === "yes",
      ...(p.settings.license ? { license: p.settings.license } : {}),
      ...(p.settings.embed ? { embeddable: p.settings.embed !== "no" } : {}),
    },
  };
}

/** The title, description and tag rules, for a new video and for a change to one. */
export function youtubeTextProblem(p: Pick<Publishable, "text" | "settings">): string | null {
  const title = (p.settings.title ?? "").trim();
  if (!title) return "YouTube needs a title";
  if (title.length > 100) return "YouTube titles are up to 100 characters";
  if (/[<>]/.test(title) || /[<>]/.test(p.text)) return "YouTube titles and descriptions can't contain < or >";
  if (Buffer.byteLength(p.text, "utf8") > 5000) return "YouTube descriptions are up to 5,000 characters";
  return tagsProblem(p.settings.tags);
}

/** Rules for what goes with a new video: its thumbnail and captions. */
function extrasProblem(p: Publishable): string | null {
  if (p.cover && !p.cover.mime.startsWith("image/")) return "A YouTube thumbnail must be a picture";
  if (!p.settings.captions) return null;
  return captionsProblem(p.settings.captions) ?? (p.settings.language ? null : "Pick the video language for the captions");
}

/** Google raised the thumbnail limit in 2026, but some uploads are still held to 2 MB, so every thumbnail stays under it. */
const THUMB_BYTES = 2 * 1024 * 1024;

/** The picture as YouTube takes it: JPEG and PNG up to 2 MB go as they are, the rest become a JPEG that fits. */
export async function thumbnail(cover: MediaFile): Promise<{ mime: string; bytes: Buffer }> {
  const bytes = await cover.bytes();
  if (/^image\/(jpeg|png)$/.test(cover.mime) && bytes.length <= THUMB_BYTES) return { mime: cover.mime, bytes };
  const sharp = (await import("sharp")).default;
  const at = (quality: number) => sharp(bytes, { failOn: "none" }).rotate().resize({ width: 1920, height: 1080, fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality }).toBuffer();
  const good = await at(88);
  return { mime: "image/jpeg", bytes: good.length <= THUMB_BYTES ? good : await at(60) };
}

/** Sets a video's thumbnail (50 quota units). */
async function setThumbnail(token: string, videoId: string, cover: MediaFile) {
  const img = await thumbnail(cover);
  await send(`${UPLOAD}/thumbnails/set?${qs({ videoId })}`, { method: "POST", headers: { ...auth(token), "Content-Type": img.mime }, body: new Uint8Array(img.bytes) }, "YouTube thumbnail");
}

export type Playlist = { id: string; title: string };

/** The channel's own playlists, up to 250 (1 quota unit per 50). */
export async function playlists(token: string): Promise<Playlist[]> {
  const out: Playlist[] = [];
  let page = "";
  for (let i = 0; i < 5; i++) {
    const r = await call<{ items?: { id: string; snippet?: { title?: string } }[]; nextPageToken?: string }>(
      `${API}/playlists?${qs({ part: "snippet", mine: "true", maxResults: "50", ...(page ? { pageToken: page } : {}) })}`,
      { headers: auth(token) },
      { what: "YouTube playlists" },
    );
    for (const p of r.items ?? []) out.push({ id: p.id, title: p.snippet?.title || p.id });
    if (!r.nextPageToken) break;
    page = r.nextPageToken;
  }
  return out;
}

/** Adds a video to one of the channel's playlists, given by id or name (50 quota units). */
async function addToPlaylist(token: string, videoId: string, wanted: string) {
  const name = wanted.trim();
  const playlistId = isPlaylistId(name) ? name : (await playlists(token)).find((p) => p.id === name || p.title.trim().toLowerCase() === name.toLowerCase())?.id;
  if (!playlistId) throw new PostError(`this channel has no playlist called "${name}"`);
  await call(
    `${API}/playlistItems?${qs({ part: "snippet" })}`,
    { method: "POST", headers: { ...auth(token), "Content-Type": "application/json" }, body: JSON.stringify({ snippet: { playlistId, resourceId: { kind: "youtube#video", videoId } } }) },
    { what: "YouTube playlist" },
  ).catch(reconnectFor("add to a playlist"));
}

/** Uploads a caption file (400 quota units): the track's details and the file, as one multipart body. */
async function addCaptions(token: string, videoId: string, language: string, text: string) {
  const edge = `capybaroar-${crypto.randomUUID()}`;
  const body = [
    `--${edge}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify({ snippet: { videoId, language, name: "", isDraft: false } }),
    `--${edge}`,
    "Content-Type: application/octet-stream",
    "",
    text,
    `--${edge}--`,
    "",
  ].join("\r\n");
  await send(`${UPLOAD}/captions?${qs({ part: "snippet", uploadType: "multipart" })}`, { method: "POST", headers: { ...auth(token), "Content-Type": `multipart/related; boundary=${edge}` }, body }, "YouTube captions").catch(reconnectFor("add captions"));
}

type LiveVideo = { snippet?: Record<string, unknown>; status?: Record<string, unknown> };

/** The video as it is on YouTube now (1 quota unit). */
async function liveVideo(token: string, id: string): Promise<LiveVideo> {
  const cur = await call<{ items?: LiveVideo[] }>(`${API}/videos?${qs({ part: "snippet,status", id })}`, { headers: auth(token) }, { what: "YouTube video" });
  const v = cur.items?.[0];
  if (!v) throw new PostError("This video is no longer on YouTube");
  return v;
}

/** Where each setting lives in a video, for keeping what's on YouTube when the person didn't change it. */
const LIVE: { key: string; part: "snippet" | "status"; field: string }[] = [
  { key: "title", part: "snippet", field: "title" },
  { key: "tags", part: "snippet", field: "tags" },
  { key: "category", part: "snippet", field: "categoryId" },
  { key: "privacy", part: "status", field: "privacyStatus" },
  { key: "for_kids", part: "status", field: "selfDeclaredMadeForKids" },
  // YouTube never sends this one back, so the saved value stands.
  { key: "synthetic", part: "status", field: "containsSyntheticMedia" },
  { key: "language", part: "snippet", field: "defaultAudioLanguage" },
  { key: "license", part: "status", field: "license" },
  { key: "embed", part: "status", field: "embeddable" },
];

/** The fields of `o` named in `keys` that have a value. */
const pick = (o: Record<string, unknown> | undefined, keys: string[]) => Object.fromEntries(keys.filter((k) => o?.[k] !== undefined && o?.[k] !== null).map((k) => [k, o![k]]));

/** A 403 for a missing scope: channels connected before youtube.force-ssl was asked for. */
const reconnectFor = (what: string) => (e: unknown) => {
  if (e instanceof PostError && /scope|insufficient/i.test(e.message)) throw new PostError(`Reconnect YouTube to ${what} from here`);
  throw e;
};

const shown = (c: Channel) => ({ name: c.snippet.title, username: c.snippet.customUrl ?? null, avatar: c.snippet.thumbnails?.medium?.url ?? c.snippet.thumbnails?.default?.url ?? null });

/** What goes on a video once it's up: each one that fails is said in the note, and the video stays. */
async function addExtras(token: string, id: string, p: Publishable, cover: MediaFile | null | undefined): Promise<string | null> {
  const { playlist, captions, language } = p.settings;
  const extras: [string, (() => Promise<void>) | null][] = [
    ["Thumbnail not set", cover ? () => setThumbnail(token, id, cover) : null],
    ["Not added to the playlist", playlist?.trim() ? () => addToPlaylist(token, id, playlist) : null],
    ["Captions not added", captions ? () => addCaptions(token, id, language, captions) : null],
  ];
  const notes: string[] = [];
  for (const [failed, run] of extras) {
    try {
      await run?.();
    } catch (e) {
      notes.push(`${failed}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return notes.join(". ") || null;
}

/** YouTube with our own Google app. */
const direct = {
  network: "youtube",
  oauth: {
    configured: () => Boolean(id() && secret()),
    authUrl: ({ state, redirect }) =>
      `https://accounts.google.com/o/oauth2/v2/auth?${qs({
        client_id: id(),
        redirect_uri: redirect,
        response_type: "code",
        scope: SCOPES,
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: "true",
        state,
      })}`,
    exchange: async ({ code, redirect }): Promise<Account[]> => {
      const t = await call<{ access_token: string; expires_in: number; refresh_token?: string }>(
        TOKEN,
        { method: "POST", body: form({ grant_type: "authorization_code", code, redirect_uri: redirect, client_id: id(), client_secret: secret() }) },
        { what: "YouTube sign-in" },
      );
      const r = await call<{ items?: Channel[] }>(`${API}/channels?${qs({ part: "snippet,statistics", mine: "true" })}`, { headers: auth(t.access_token) }, { what: "YouTube channel" });
      if (!r.items?.length) throw new NoAccounts("This Google account has no YouTube channel");
      return r.items.map((c) => ({
        accountId: c.id,
        ...shown(c),
        accessToken: t.access_token,
        refreshToken: t.refresh_token ?? null,
        expiresAt: new Date(Date.now() + t.expires_in * 1000),
      }));
    },
  },
  refresh: (s) => googleRefresh(s, id(), secret(), "YouTube"),
  revoke: (s) => googleRevoke(s, "YouTube"),
  check: (p) => (p.media.length !== 1 || !isVideo(p.media[0]) ? "YouTube needs exactly one video" : (youtubeTextProblem(p) ?? extrasProblem(p))),
  publish: async (s, _channelId, p) => {
    const token = s.accessToken;
    const video = p.media[0];
    const bytes = await video.bytes();
    const init = await send(
      `${UPLOAD}/videos?${qs({ uploadType: "resumable", part: "snippet,status", notifySubscribers: p.settings.notify === "no" ? "false" : "true" })}`,
      {
        method: "POST",
        headers: { ...auth(token), "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Length": String(bytes.length), "X-Upload-Content-Type": video.mime },
        body: JSON.stringify(videoResource(p)),
      },
      "YouTube upload",
    );
    const location = init.headers.get("location");
    if (!location) throw new Error("YouTube upload: no upload address");
    // One PUT of the whole file. If its answer is lost, the upload address says whether it all arrived (outcome).
    await p.sending?.(location);
    const put = await send(location, { method: "PUT", headers: { "Content-Type": video.mime, "Content-Length": String(bytes.length) }, body: new Uint8Array(bytes) }, "YouTube upload", 30 * 60000);
    const v = (await put.json()) as { id: string };
    // The video is live from here: report problems in `note`, never throw.
    // Shorts also open at /watch?v=, and the API doesn't say whether an upload became a Short.
    const out = { id: v.id, url: `https://www.youtube.com/watch?v=${v.id}`, note: null as string | null };
    out.note = await addExtras(token, v.id, p, p.cover);
    return out;
  },
  // videos.delete takes youtube.force-ssl, asked for since the Inbox; a channel connected before that answers 403.
  outcome: async (s, _channelId, p, asked) => {
    if (!asked.ref) return null;
    const res = await fetch(asked.ref, { method: "PUT", headers: { "Content-Length": "0", "Content-Range": "bytes */*" }, redirect: "manual", signal: AbortSignal.timeout(60000) });
    // 308: the file never fully arrived, so there is no video.
    if (res.status === 308) return "none";
    if (res.status === 404 || res.status === 410) return null;
    if (!res.ok) throw new Error(`YouTube upload: ${res.status}`);
    const v = (await res.json().catch(() => null)) as { id?: string } | null;
    if (!v?.id) return null;
    return { id: v.id, url: `https://www.youtube.com/watch?v=${v.id}`, note: await addExtras(s.accessToken, v.id, p, p.cover) };
  },
  unpublish: async (s, _channelId, r) => {
    await call(`${API}/videos?${qs({ id: r.id })}`, { method: "DELETE", headers: auth(s.accessToken) }, { what: "YouTube delete" }).catch(reconnectFor("delete"));
  },
  // videos.update (youtube.force-ssl, 50 quota units + 1 for the read). It replaces the whole snippet and status:
  // a writable field left out is wiped, so the video is read first and the fields Capybaroar doesn't set are sent
  // back as they are (default language, embedding, license, public stats; a scheduled time only while private).
  // People also change videos in YouTube Studio, so a field that wasn't changed here keeps what YouTube has.
  edit: async (s, _channelId, r, p) => {
    const problem = youtubeTextProblem(p);
    if (problem) throw new PostError(problem);
    const token = s.accessToken;
    const before = r.settings;
    const same = (key: string) => (p.settings[key] ?? "") === (before?.[key] ?? "");
    // The thumbnail first: when YouTube refuses it (channels without a verified phone), nothing else has changed.
    if (p.cover) {
      await setThumbnail(token, r.id, p.cover);
      if (before && p.text === r.text && LIVE.every(({ key }) => same(key))) return;
    }
    const v = await liveVideo(token, r.id);
    const next = videoResource(p);
    if (before) {
      for (const { key, part, field } of LIVE) {
        if (!same(key)) continue;
        const live = v[part]?.[field];
        // YouTube leaves tags out when there are none; anything else missing keeps the saved value.
        if (live !== undefined && live !== null) Object.assign(next[part], { [field]: live });
        else if (key === "tags") next.snippet.tags = [];
      }
      if (p.text === r.text && typeof v.snippet?.description === "string") next.snippet.description = v.snippet.description;
    }
    const keep = ["embeddable", "license", "publicStatsViewable", ...(next.status.privacyStatus === "private" ? ["publishAt"] : [])];
    const body = { id: r.id, snippet: { ...pick(v.snippet, before ? ["defaultLanguage"] : ["defaultLanguage", "defaultAudioLanguage"]), ...next.snippet }, status: { ...pick(v.status, keep), ...next.status } };
    await call(
      `${API}/videos?${qs({ part: "snippet,status" })}`,
      { method: "PUT", headers: { ...auth(token), "Content-Type": "application/json; charset=UTF-8" }, body: JSON.stringify(body) },
      { what: "YouTube edit" },
    ).catch(reconnectFor("edit"));
  },
  current: async (s, _channelId, r) => {
    const v = await liveVideo(s.accessToken, r.id);
    const settings: Record<string, string> = {};
    for (const { key, part, field } of LIVE) {
      const live = v[part]?.[field];
      if (key === "tags") settings.tags = Array.isArray(live) ? live.join(", ") : "";
      else if (key === "language" && typeof live !== "string") settings.language = "";
      else if (typeof live === "boolean") settings[key] = live ? "yes" : "no";
      else if (typeof live === "string") settings[key] = live;
    }
    return { text: typeof v.snippet?.description === "string" ? v.snippet.description : r.text, settings };
  },
  // One read a day (1 quota unit) keeps the name and picture fresh too: YouTube asks for that at least every 30 days.
  profile: async (s, channelId) => {
    const r = await call<{ items?: Channel[] }>(`${API}/channels?${qs({ part: "snippet,statistics", id: channelId })}`, { headers: auth(s.accessToken) }, { what: "YouTube channel" });
    const c = r.items?.[0];
    if (!c) return null;
    const st = c.statistics;
    return { ...shown(c), followers: st && !st.hiddenSubscriberCount && st.subscriberCount ? Number(st.subscriberCount) : null };
  },
  postStats: async (s, _channelId, videoId) => {
    try {
      // A deleted video is simply missing from items.
      const r = await call<{ items?: { statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }[] }>(
        `${API}/videos?${qs({ part: "statistics", id: videoId })}`,
        { headers: auth(s.accessToken) },
        { what: "YouTube video stats" },
      );
      const st = r.items?.[0]?.statistics;
      if (!st) return {};
      // likeCount and commentCount are left out when hidden or comments are off.
      const n = (v?: string) => (v === undefined || v === "" ? undefined : Number(v));
      const out: PostStats = { views: n(st.viewCount), likes: n(st.likeCount), comments: n(st.commentCount) };
      return Object.fromEntries(Object.entries(out).filter(([, x]) => typeof x === "number" && Number.isFinite(x))) as PostStats;
    } catch (e) {
      if (e instanceof PostError || (e instanceof Error && !(e instanceof AuthError) && /not found|404/i.test(e.message))) return {};
      throw e;
    }
  },
  inbox: {
    // Every read costs 1 unit of the project's daily quota (10,000 by default), shared by all channels.
    every: 30,
    // Newest comment threads on the channel's videos, with up to 5 replies each: 1 quota unit a call.
    fetch: async (s, channelId, q) => {
      const r = await call<{ items?: YtThread[] }>(
        `${API}/commentThreads?${qs({ part: "snippet,replies", allThreadsRelatedToChannelId: channelId, order: "time", maxResults: "50", textFormat: "plainText" })}`,
        { headers: auth(s.accessToken) },
        { what: "YouTube comments" },
      );
      const items: InboxItem[] = [];
      const add = (t: YtThread, c: YtComment, top: boolean) => {
        const at = new Date(c.snippet.publishedAt);
        if (at < q.since) return;
        const video = t.snippet.videoId ?? null;
        items.push({
          networkId: c.id,
          kind: top ? "comment" : "reply",
          threadId: t.id,
          parentId: top ? null : t.id,
          postRemoteId: video,
          postUrl: video ? `https://www.youtube.com/watch?v=${video}` : null,
          url: video ? `https://www.youtube.com/watch?v=${video}&lc=${c.id}` : null,
          authorId: c.snippet.authorChannelId?.value ?? null,
          authorName: c.snippet.authorDisplayName || "YouTube user",
          authorHandle: c.snippet.authorChannelUrl?.split("/").pop()?.replace(/^@/, "") ?? null,
          authorAvatar: c.snippet.authorProfileImageUrl ?? null,
          text: c.snippet.textOriginal ?? "",
          createdAt: at,
          mine: c.snippet.authorChannelId?.value === channelId,
        });
      };
      for (const t of r.items ?? []) {
        add(t, t.snippet.topLevelComment, true);
        for (const c of t.replies?.comments ?? []) add(t, c, false);
      }
      return { items, cursor: null };
    },
    // comments.insert: 50 quota units. Replies always go under the top-level comment.
    reply: async (s, _channelId, to, text) => {
      const r = await call<{ id: string }>(
        `${API}/comments?${qs({ part: "snippet" })}`,
        { method: "POST", headers: { ...auth(s.accessToken), "Content-Type": "application/json" }, body: JSON.stringify({ snippet: { parentId: to.threadId || to.networkId, textOriginal: text } }) },
        { what: "YouTube reply" },
      );
      return { id: r.id };
    },
    // Rejecting removes the comment from the channel for good; YouTube can't show it again (50 quota units).
    hide: async (s, _channelId, to, on) => {
      if (!on) throw new PostError("YouTube can't show a removed comment again");
      await send(`${API}/comments/setModerationStatus?${qs({ id: to.networkId, moderationStatus: "rejected" })}`, { method: "POST", headers: auth(s.accessToken) }, "YouTube hide");
    },
  },
} satisfies Provider;

/**
 * YouTube as the app uses it: through Post for Me when it's on, and with our own Google app for channels connected that
 * way. Each channel remembers which one it came from (extra.pfm).
 */
export const youtube: Provider = {
  ...direct,
  oauth: {
    configured: () => postForMeOn() || direct.oauth.configured(),
    stateless: postForMeOn,
    codeFrom: (q) => (postForMeOn() ? pfmOauth.codeFrom!(q) : q.get("code")),
    problem: (q) => (postForMeOn() ? pfmOauth.problem!(q) : null),
    authUrl: (o) => (postForMeOn() ? pfmOauth.authUrl(o) : direct.oauth.authUrl(o)),
    exchange: (o) => (o.input.pfm ? pfmOauth.exchange(o) : direct.oauth.exchange(o)),
  },
  refreshable: (s) => !pfmId(s) && Boolean(s.refreshToken),
  revoke: (s) => (pfmId(s) ? forget(s) : direct.revoke(s)),
  check: (p) => direct.check(p) ?? (postForMeOn() && p.settings.notify === "no" ? "YouTube always tells subscribers about videos posted from here. Set Notify subscribers to Yes" : null),
  publish: async (s, channelId, p) => {
    if (!pfmId(s)) return direct.publish(s, channelId, p);
    const problem = direct.check(p);
    if (problem) throw new PostError(problem);
    const out = await publishThrough(s, p, videoResource(p), p.cover ? await thumbnail(p.cover) : null);
    if (p.settings.playlist?.trim() || p.settings.captions) out.note = await withGoogle(s, (g) => addExtras(g.accessToken, out.id, p, null)).catch((e: unknown) => `Playlist and captions not added: ${e instanceof Error ? e.message : String(e)}`);
    return out;
  },
  // Post for Me looks up an earlier try by itself (publishThrough), so it never marks one.
  outcome: async (s, c, p, asked) => (pfmId(s) ? null : direct.outcome(s, c, p, asked)),
  unpublish: (s, c, r) => withGoogle(s, (g) => direct.unpublish(g, c, r)),
  edit: (s, c, r, p) => withGoogle(s, (g) => direct.edit(g, c, r, p)),
  current: (s, c, r) => withGoogle(s, (g) => direct.current(g, c, r)),
  profile: async (s, c) => {
    if (!pfmId(s)) return direct.profile(s, c);
    // Followers come from YouTube itself, when its token is there.
    return (await withGoogle(s, (g) => direct.profile(g, c)).catch(() => null)) ?? profileThrough(s);
  },
  postStats: (s, c, id) => (pfmId(s) ? statsThrough(s, id) : direct.postStats(s, c, id)),
  inbox: {
    every: direct.inbox.every,
    fetch: (s, c, q) => withGoogle(s, (g) => direct.inbox.fetch(g, c, q)),
    reply: (s, c, to, text) => withGoogle(s, (g) => direct.inbox.reply(g, c, to, text)),
    hide: (s, c, to, on) => withGoogle(s, (g) => direct.inbox.hide(g, c, to, on)),
  },
};

/**
 * Google's revoke (oauth2.googleapis.com/revoke). It ends the person's whole grant to the project, every token of it,
 * so the caller only runs it when no other channel still relies on that sign-in (retention.ts revokeBlocked).
 */
export async function googleRevoke(s: Secret, name: string) {
  await call("https://oauth2.googleapis.com/revoke", { method: "POST", body: form({ token: s.refreshToken || s.accessToken }) }, { what: `${name} disconnect` });
}

/** Google's refresh: keeps the old refresh token (Google rarely sends a new one); a revoked grant means reconnect. */
export async function googleRefresh(s: Secret, clientId: string, clientSecret: string, name: string) {
  if (!s.refreshToken) throw new AuthError(`${name} sign-in expired`);
  try {
    const t = await call<{ access_token: string; expires_in: number; refresh_token?: string }>(
      TOKEN,
      { method: "POST", body: form({ grant_type: "refresh_token", refresh_token: s.refreshToken, client_id: clientId, client_secret: clientSecret }) },
      { what: `${name} refresh` },
    );
    return { accessToken: t.access_token, refreshToken: t.refresh_token ?? s.refreshToken, expiresAt: new Date(Date.now() + t.expires_in * 1000) };
  } catch (e) {
    // invalid_grant comes back as 400: the person revoked access or the token expired (7 days for apps in testing).
    if (e instanceof PostError) throw new AuthError(e.message);
    throw e;
  }
}
