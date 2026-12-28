import { Refused, AuthError, PostError, call, form, isVideo, qs, type Account, type MediaFile, type Provider, type Publishable, type Secret } from "./types";

// Reddit: OAuth (permanent) + the oauth.reddit.com API. Reddit blocks requests without a descriptive User-Agent.
const API = "https://oauth.reddit.com";
const UA = "web:capybaroar:1.0 (by /u/capybaroar)";
const id = () => process.env.REDDIT_CLIENT_ID ?? "";
const secret = () => process.env.REDDIT_CLIENT_SECRET ?? "";
const basic = () => `Basic ${Buffer.from(`${id()}:${secret()}`).toString("base64")}`;
const auth = (token: string) => ({ Authorization: `Bearer ${token}`, "User-Agent": UA });

type Token = { access_token?: string; expires_in?: number; refresh_token?: string; scope?: string; error?: string; message?: string };
type Me = { name: string; icon_img?: string; subreddit?: { title?: string; subscribers?: number } | null };

// Reddit can answer a bad grant with 200 and { error }, so check for the token itself.
async function token(body: Record<string, string>, what: string) {
  const t = await call<Token>("https://www.reddit.com/api/v1/access_token", { method: "POST", headers: { Authorization: basic(), "User-Agent": UA }, body: form(body) }, { what });
  if (!t.access_token) throw new AuthError(`${what}: ${t.message ?? t.error ?? "no token"}`);
  return t as Token & { access_token: string };
}

const expires = (t: Token) => new Date(Date.now() + (t.expires_in ?? 3600) * 1000);
const strip = (u?: string | null) => (u ? u.split("?")[0].replace(/&amp;/g, "&") : null);
const sub = (s: string) => s.trim().replace(/^\/?r\//i, "");

type Errors = [string, string, string?][];

/** Reddit's api_type=json errors. RATELIMIT ("you are doing that too much") clears by itself, so it's retried. */
function refused(errors: Errors | undefined, what: string) {
  if (!errors?.length) return;
  const msg = errors.map((e) => e[1] || e[0]).join("; ");
  if (errors.some((e) => e[0] === "RATELIMIT")) throw new Refused(`${what}: ${msg}`);
  throw new PostError(`${what}: ${msg}`);
}

const MB = 1024 * 1024;
// Verify: Reddit's limits are 20 MB a picture, 1 GB a video and 20 pictures a gallery (help pages, not the API doc).
const MAX_IMAGE = 20 * MB;
const MAX_VIDEO = 1024 * MB;
const MAX_GALLERY = 20;
const yes = (v: string | undefined) => v === "yes";

/** Why this post can't go to Reddit as it is. */
export function redditProblem(p: Pick<Publishable, "media" | "settings" | "cover">): string | null {
  if (!sub(p.settings.subreddit ?? "")) return "Reddit needs a subreddit";
  const title = (p.settings.title ?? "").trim();
  if (!title) return "Reddit needs a title";
  if (title.length > 300) return "Reddit titles are up to 300 characters";
  const link = (p.settings.link ?? "").trim();
  if (link && !/^https?:\/\/\S+$/i.test(link)) return "The Reddit link must start with https://";
  if (link && p.media.length) return "A Reddit post has a link or files, not both";
  const videos = p.media.filter(isVideo);
  if (videos.length && p.media.length > 1) return "Reddit takes one video on its own, or up to 20 pictures";
  if (videos.length && !p.cover) return "Pick a cover picture for the Reddit video";
  if (p.media.length > MAX_GALLERY) return "Reddit takes up to 20 pictures";
  if (p.media.length > 1 && p.media.some((m) => m.mime === "image/gif")) return "A Reddit gallery can't hold GIFs";
  if (p.media.some((m) => !isVideo(m) && m.size > MAX_IMAGE)) return "Reddit pictures must be under 20 MB";
  if (videos.some((m) => m.size > MAX_VIDEO)) return "Reddit videos must be under 1 GB";
  return null;
}

/** The post id in a Reddit post's address (…/comments/<id>/…). */
export const postIdOf = (url: string | null | undefined) => url?.match(/\/comments\/([a-z0-9]+)/i)?.[1] ?? null;

type Flair = { id: string; text?: string | null; text_editable?: boolean };

/** The flair template whose text matches what the person typed (case and spaces ignored). */
export function pickFlair(flairs: Flair[], wanted: string): Flair | null {
  const norm = (t: string) => t.toLowerCase().replace(/\s+/g, " ").trim();
  const w = norm(wanted);
  return flairs.find((f) => norm(f.text ?? "") === w) ?? null;
}

/** What every kind of post sends: the subreddit, title, flair and labels. */
async function redditBase(tok: string, sr: string, p: Publishable): Promise<Record<string, string>> {
  const base: Record<string, string> = {
    sr,
    title: (p.settings.title ?? "").trim().slice(0, 300),
    nsfw: String(yes(p.settings.nsfw)),
    spoiler: String(yes(p.settings.spoiler)),
    sendreplies: String(p.settings.replies !== "no"),
    validate_on_submit: "true",
  };
  const wanted = (p.settings.flair ?? "").trim();
  if (!wanted) return base;
  // GET /r/{sr}/api/link_flair_v2 lists the subreddit's post flairs. A subreddit without flairs answers 403.
  const flairs = await call<Flair[]>(`${API}/r/${encodeURIComponent(sr)}/api/link_flair_v2`, { headers: auth(tok) }, { what: "Reddit flairs" }).catch((e) => {
    if (e instanceof PostError) throw new PostError(`r/${sr} has no post flairs`);
    throw e;
  });
  const f = pickFlair(flairs ?? [], wanted);
  if (!f) {
    const names = (flairs ?? []).map((x) => x.text).filter(Boolean).slice(0, 15).join(", ");
    throw new PostError(names ? `r/${sr} has no flair "${wanted}". Its flairs: ${names}` : `r/${sr} has no post flairs`);
  }
  base.flair_id = f.id;
  return base;
}

type Lease = { args: { action: string; fields: { name: string; value: string }[] }; asset: { asset_id: string } };

/**
 * Uploads a file to Reddit (POST /api/media/asset.json, then the returned form to Reddit's storage). Returns the
 * file's address for image and video posts, and its asset id for galleries. Reddit's API doc lists the endpoint
 * without detail; this follows PRAW (praw/models/media.py).
 */
async function upload(tok: string, m: MediaFile): Promise<{ url: string; assetId: string }> {
  const lease = await call<Lease>(`${API}/api/media/asset.json`, { method: "POST", headers: auth(tok), body: form({ filepath: m.name, mimetype: m.mime }) }, { what: "Reddit upload" });
  const action = lease.args.action.startsWith("//") ? `https:${lease.args.action}` : lease.args.action;
  const fd = new FormData();
  for (const f of lease.args.fields) fd.append(f.name, f.value);
  fd.append("file", new Blob([new Uint8Array(await m.bytes())], { type: m.mime }), m.name);
  const res = await fetch(action, { method: "POST", body: fd, signal: AbortSignal.timeout(600000) });
  if (!res.ok) {
    const text = (await res.text()).slice(0, 300);
    if (/EntityTooLarge|MaxSizeAllowed/.test(text)) throw new PostError(`Reddit upload: ${m.name} is too large`);
    if (res.status >= 400 && res.status < 500) throw new PostError(`Reddit upload: ${res.status} ${text}`);
    throw new Error(`Reddit upload: ${res.status} ${text}`);
  }
  const key = lease.args.fields.find((f) => f.name === "key")?.value ?? "";
  return { url: `${action}/${key}`, assetId: lease.asset.asset_id };
}

type Wait = { state: "ok"; url: string } | { state: "failed" } | { state: "unknown" };

/** Waits for Reddit's websocket to say the post was made ({type:"success", payload:{redirect}}) or failed. */
export function waitForPost(url: string | null, ms = 120000): Promise<Wait> {
  if (!url || typeof WebSocket === "undefined") return Promise.resolve({ state: "unknown" });
  return new Promise((resolve) => {
    let ws: WebSocket;
    const finish = (w: Wait) => {
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        // already closed
      }
      resolve(w);
    };
    const timer = setTimeout(() => finish({ state: "unknown" }), ms);
    try {
      ws = new WebSocket(url);
    } catch {
      clearTimeout(timer);
      return resolve({ state: "unknown" });
    }
    ws.onmessage = (e) => {
      try {
        const m = JSON.parse(String(e.data)) as { type?: string; payload?: { redirect?: string } };
        if (m.type === "failed") finish({ state: "failed" });
        else if (m.payload?.redirect) finish({ state: "ok", url: m.payload.redirect });
      } catch {
        // not JSON: keep waiting
      }
    };
    ws.onerror = () => finish({ state: "unknown" });
    ws.onclose = () => finish({ state: "unknown" });
  });
}

/** The post just made, found in the account's latest posts by subreddit and title, when the websocket said nothing. */
async function findRecent(tok: string, name: string, sr: string, title: string) {
  type Listing = { data?: { children?: { data?: { name?: string; title?: string; subreddit?: string; permalink?: string; created_utc?: number } }[] } };
  const r = await call<Listing>(`${API}/user/${encodeURIComponent(name)}/submitted?${qs({ limit: "10", sort: "new", raw_json: "1" })}`, { headers: auth(tok) }, { what: "Reddit posts" });
  const since = Date.now() / 1000 - 15 * 60;
  const hit = r.data?.children?.map((c) => c.data).find((d) => d?.name && d.title === title && d.subreddit?.toLowerCase() === sr.toLowerCase() && (d.created_utc ?? 0) > since);
  return hit?.name ? { id: hit.name, url: hit.permalink ? `https://www.reddit.com${hit.permalink}` : null } : null;
}

const hasEdit = (s: Secret) => Array.isArray(s.extra.scopes) && (s.extra.scopes as unknown[]).includes("edit");

export const reddit: Provider = {
  network: "reddit",
  oauth: {
    configured: () => Boolean(id() && secret()),
    authUrl: ({ state, redirect }) =>
      `https://www.reddit.com/api/v1/authorize?${qs({ client_id: id(), response_type: "code", state, redirect_uri: redirect, duration: "permanent", scope: "identity submit read flair edit history" })}`,
    exchange: async ({ code, redirect }): Promise<Account[]> => {
      const t = await token({ grant_type: "authorization_code", code, redirect_uri: redirect }, "Reddit sign-in");
      const me = await call<Me>(`${API}/api/v1/me`, { headers: auth(t.access_token) }, { what: "Reddit profile" });
      return [
        {
          accountId: me.name,
          name: me.name,
          username: me.name,
          avatar: strip(me.icon_img),
          accessToken: t.access_token,
          refreshToken: t.refresh_token ?? null,
          expiresAt: expires(t),
          // What was granted: deleting needs "edit", which channels connected before it was asked for don't have.
          extra: { scopes: (t.scope ?? "").split(/[\s,]+/).filter(Boolean) },
        },
      ];
    },
  },
  refresh: async (s: Secret) => {
    if (!s.refreshToken) throw new AuthError("Reddit sign-in expired");
    try {
      const t = await token({ grant_type: "refresh_token", refresh_token: s.refreshToken }, "Reddit refresh");
      return { accessToken: t.access_token, refreshToken: t.refresh_token ?? s.refreshToken, expiresAt: expires(t) };
    } catch (e) {
      if (e instanceof PostError) throw new AuthError(e.message);
      throw e;
    }
  },
  // POST /api/v1/revoke_token with the app's Basic auth. Ending the refresh token ends its access tokens too.
  revoke: async (s: Secret) => {
    const [tok, hint] = s.refreshToken ? [s.refreshToken, "refresh_token"] : [s.accessToken, "access_token"];
    await call("https://www.reddit.com/api/v1/revoke_token", { method: "POST", headers: { Authorization: basic(), "User-Agent": UA }, body: form({ token: tok, token_type_hint: hint }) }, { what: "Reddit disconnect" });
  },
  check: (p) => redditProblem(p),
  publish: async (s, name, p) => {
    const problem = redditProblem(p);
    if (problem) throw new PostError(problem);
    const tok = s.accessToken;
    const sr = sub(p.settings.subreddit ?? "");
    const base = await redditBase(tok, sr, p);
    const video = p.media.find(isVideo);
    // Several pictures: a gallery post. Each picture is uploaded as an asset and named by its id.
    if (p.media.length > 1) {
      const items = [];
      for (const m of p.media) items.push({ caption: (m.alt ?? "").trim().slice(0, 180), outbound_url: "", media_id: (await upload(tok, m)).assetId });
      await p.sending?.();
      const r = await call<{ json: { errors?: Errors; data?: { id?: string; url?: string } } }>(
        `${API}/api/submit_gallery_post.json`,
        { method: "POST", headers: { ...auth(tok), "Content-Type": "application/json" }, body: JSON.stringify({ ...base, api_type: "json", show_error_list: true, items }) },
        { what: "Reddit gallery" },
      );
      refused(r.json?.errors, "Reddit gallery");
      const url = r.json?.data?.url ?? null;
      const id = postIdOf(url) ?? r.json?.data?.id ?? null;
      if (!id) throw new Error("Reddit gallery: no post id in the answer");
      return { id: id.startsWith("t3_") ? id : `t3_${id}`, url };
    }
    // One picture or one video: uploaded to Reddit, so it keeps loading (a link to our file expires after an hour).
    if (p.media.length === 1) {
      const m = p.media[0];
      const body: Record<string, string> = { ...base, api_type: "json", resubmit: "true", url: (await upload(tok, m)).url };
      if (video) {
        body.kind = m.mime === "image/gif" ? "videogif" : "video";
        body.video_poster_url = (await upload(tok, p.cover!)).url;
      } else body.kind = "image";
      if (p.text.trim()) body.text = p.text;
      await p.sending?.();
      const r = await call<{ json: { errors?: Errors; data?: { websocket_url?: string | null } } }>(`${API}/api/submit`, { method: "POST", headers: auth(tok), body: form(body) }, { what: "Reddit post" });
      refused(r.json?.errors, "Reddit post");
      // Reddit makes the post once the file is processed and says so on a websocket. Nothing may throw after a
      // successful submit except Reddit's own "failed" (no post was made), or a retry would post twice.
      const done = await waitForPost(r.json?.data?.websocket_url ?? null);
      if (done.state === "failed") throw new PostError("Reddit couldn't process this file");
      if (done.state === "ok") {
        const id = postIdOf(done.url);
        if (id) return { id: `t3_${id}`, url: done.url };
      }
      const found = await findRecent(tok, name, sr, body.title).catch(() => null);
      if (found) return found;
      return { id: `reddit:${sr}:${Date.now()}`, url: null, note: "Reddit is still processing the file. The post shows on Reddit once it's done." };
    }
    // No file: a link post when a link is set, otherwise a text post.
    const link = (p.settings.link ?? "").trim();
    const body: Record<string, string> = { ...base, api_type: "json", resubmit: "true", ...(link ? { kind: "link", url: link } : { kind: "self", text: p.text }) };
    if (link && p.text.trim()) body.text = p.text;
    await p.sending?.();
    const r = await call<{ json: { errors?: Errors; data?: { id?: string; name?: string; url?: string } } }>(
      `${API}/api/submit`,
      { method: "POST", headers: auth(tok), body: form(body) },
      { what: "Reddit post" },
    );
    refused(r.json?.errors, "Reddit post");
    const d = r.json?.data;
    if (!d?.name) throw new Error("Reddit post: no post id in the answer");
    // data.url is the comments page for a text post and the linked address for a link post.
    return { id: d.name, url: link ? `https://www.reddit.com/comments/${d.name.replace(/^t3_/, "")}` : (d.url ?? null) };
  },
  followers: async (s) => (await call<Me>(`${API}/api/v1/me`, { headers: auth(s.accessToken) }, { what: "Reddit followers" })).subreddit?.subscribers ?? null,
  postStats: async (s, _accountId, remoteId) => {
    type Info = { data?: { children?: { data?: { score?: number; num_comments?: number } }[] } };
    const r = await call<Info>(`${API}/api/info?${qs({ id: remoteId })}`, { headers: auth(s.accessToken) }, { what: "Reddit post stats" });
    const d = r.data?.children?.[0]?.data;
    if (!d) return {};
    // score is upvotes minus downvotes (fuzzed by Reddit), not a raw like count.
    return { likes: d.score ?? null, comments: d.num_comments ?? null };
  },
  unpublishable: (s, r) => {
    if (!/^t3_\w+$/.test(r.id)) return "Capybaroar didn't keep this post's id";
    return hasEdit(s) ? null : "Reconnect Reddit to delete from here";
  },
  // POST /api/editusertext (scope "edit"): only a text (self) post's body. The title can't change, and a picture went
  // out as a link post, which has no text.
  edit: async (s, _name, r, p) => {
    if (!/^t3_\w+$/.test(r.id)) throw new PostError("Capybaroar didn't keep this post's id");
    if (!hasEdit(s)) throw new PostError("Reconnect Reddit to edit from here");
    if (r.media) throw new PostError("Reddit can only change a text post, not a picture, video or link post");
    if (p.text.length > 40000) throw new PostError("Reddit posts are up to 40,000 characters");
    const res = await call<{ json?: { errors?: Errors } }>(`${API}/api/editusertext`, { method: "POST", headers: auth(s.accessToken), body: form({ api_type: "json", thing_id: r.id, text: p.text }) }, { what: "Reddit edit" });
    refused(res?.json?.errors, "Reddit edit");
  },
  // POST /api/del with the post's fullname (scope "edit"). A post that's already deleted answers 200 too.
  unpublish: async (s, _name, r) => {
    await call(`${API}/api/del`, { method: "POST", headers: auth(s.accessToken), body: form({ id: r.id }) }, { what: "Reddit delete" });
  },
};
