import { failure, AuthError, NotFound, PostError, form, isVideo, qs, type Account, type MediaFile, type Provider, type Publishable, type Secret } from "./types";

// Tumblr: OAuth 2 + API v2, posts in the Neue Post Format (NPF). One sign-in gives one channel per blog the person
// can post to. Access tokens last about 40 minutes; offline_access gives a refresh token.
const API = "https://api.tumblr.com/v2";
const id = () => process.env.TUMBLR_CLIENT_ID ?? "";
const secret = () => process.env.TUMBLR_CLIENT_SECRET ?? "";
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const CALL_TIMEOUT = 300_000;
/** Uploading a video with the post can take a while. */
const UPLOAD_TIMEOUT = 1_800_000;
const SECOND = 1000;
/** NPF limits: 4,096 characters a text block, 100 links a post, 30 image blocks, one Tumblr video. */
const BLOCK = 4096;
const MAX_LINKS = 100;
const MAX_IMAGES = 30;
// Verify: the 10 MB picture limit is documented for legacy uploads; NPF uploads may allow more.
const MAX_IMAGE_BYTES = 10_485_760;
const STATES = new Set(["published", "draft", "private"]);

const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const BAD_REQUEST = 400;
const FORBIDDEN = 403;
const TOO_LARGE = 413;
const UNPROCESSABLE = 422;
/** Answers that mean the post itself is wrong (or over a daily limit): no retry. */
const REFUSED = new Set([BAD_REQUEST, FORBIDDEN, TOO_LARGE, UNPROCESSABLE]);

type Token = { access_token: string; expires_in: number; refresh_token?: string };
// Verify: uuid isn't in the user/info table, but the API returns it on each blog.
type Blog = { name: string; uuid?: string; title?: string; url?: string; followers?: number };
type Envelope<T> = { meta?: { status?: number; msg?: string }; response?: T; errors?: { title?: string; detail?: string; code?: number }[] };

/** One API call. Tumblr wraps answers in { meta, response, errors }; errors map like call(): AuthError, PostError, NotFound or Error. */
async function api<T>(url: string, init: RequestInit, what: string): Promise<T> {
  const res = await fetch(url, { ...init, signal: init.signal ?? AbortSignal.timeout(CALL_TIMEOUT) });
  const text = await res.text();
  let body: (Envelope<T> & { error?: string; error_description?: string }) | null = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  if (res.ok) return (body?.response ?? body) as T;
  const e = body?.errors?.[0];
  const msg = (e?.detail || e?.title || body?.error_description || body?.error || body?.meta?.msg || `${res.status} ${res.statusText}`).trim();
  if (res.status === UNAUTHORIZED) throw new AuthError(`${what}: ${msg}`);
  if (res.status === NOT_FOUND) throw new NotFound(`${what}: ${msg}`);
  if (REFUSED.has(res.status)) throw new PostError(`${what}: ${msg}`);
  throw failure(res.status, `${what}: ${msg}`);
}

const token = (body: Record<string, string>, what: string) =>
  api<Token>(`${API}/oauth2/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form({ ...body, client_id: id(), client_secret: secret() }) }, what);

const expiry = (t: Token) => new Date(Date.now() + t.expires_in * SECOND);

/** The blog to call: its uuid (it stays when the blog is renamed), else its name. */
const blogOf = (s: Secret, accountId: string) => encodeURIComponent(accountId || String(s.extra.blog ?? ""));

type Formatting = { start: number; end: number; type: "link"; url: string };
type TextBlock = { type: "text"; text: string; subtype?: "heading1"; formatting?: Formatting[] };
type Block = TextBlock | { type: string; [k: string]: unknown };

// A web address up to the first space, without trailing punctuation.
// Matches "https://a.com/x" in "see https://a.com/x." (the dot is left out); rejects "a.com" (no scheme).
// https://regex101.com/?regex=https%3F%3A%5C%2F%5C%2F%5B%5E%5Cs%3C%3E%22%5D*%5B%5E%5Cs%3C%3E%22.%2C%3B%3A!%3F)%5C%5D'%5D&testString=see%20https%3A%2F%2Fa.com%2Fx.
const URL_IN_TEXT = /https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]']/g;

/** A cut is only worth it in the second half of a piece. */
const HALF = 0.5;

const points = (s: string) => Array.from(s).length;

/** Links in a text block as NPF link ranges. Verify: NPF counts positions in code points, as it counts length. */
function links(text: string): Formatting[] {
  return Array.from(text.matchAll(URL_IN_TEXT), (m) => {
    const start = points(text.slice(0, m.index));
    return { start, end: start + points(m[0]), type: "link" as const, url: m[0] };
  });
}

// White space at the start. Matches "  \nnext" (the "  \n"); rejects "next".
// https://regex101.com/?regex=%5E%5Cs%2B&testString=%20%20next
const LEADING_SPACE = /^\s+/;

/** Pieces of at most `max` code points, cut at a line break or a space in the second half when there is one. */
function pieces(text: string, max: number): string[] {
  const chars = Array.from(text);
  if (chars.length <= max) return text ? [text] : [];
  const head = chars.slice(0, max).join("");
  const cut = Math.max(head.lastIndexOf("\n"), head.lastIndexOf(" "));
  const n = cut > head.length * HALF ? points(head.slice(0, cut)) : max;
  return [chars.slice(0, n).join("").trim(), ...pieces(chars.slice(n).join("").replace(LEADING_SPACE, ""), max)].filter(Boolean);
}

// Two or more line breaks: a new paragraph. Matches "\n\n" in "a\n\nb"; rejects "a\nb".
// https://regex101.com/?regex=%5Cn%7B2%2C%7D&testString=a%0A%0Ab
const PARAGRAPH_BREAK = /\n{2,}/;

/** The post's text as NPF text blocks: one per paragraph (blank lines between), links marked. */
export function textBlocks(text: string): TextBlock[] {
  return text
    .trim()
    .split(PARAGRAPH_BREAK)
    .flatMap((p) => pieces(p.trim(), BLOCK))
    .map((t) => {
      const f = links(t);
      return { type: "text" as const, text: t, ...(f.length ? { formatting: f } : {}) };
    });
}

/** Only the first 100 links in the post stay links (NPF's limit); the rest stay plain text. */
function capLinks(blocks: TextBlock[]): TextBlock[] {
  let left = MAX_LINKS;
  return blocks.map((b) => {
    if (!b.formatting) return b;
    const formatting = b.formatting.slice(0, Math.max(left, 0));
    left -= b.formatting.length;
    return formatting.length ? { ...b, formatting } : { type: b.type, text: b.text };
  });
}

// Hash signs at the start of a tag. Matches "##bread" (the "##"); rejects "bread".
// https://regex101.com/?regex=%5E%23%2B&testString=%23%23bread
const LEADING_HASH = /^#+/;

/** "#bread, baking" → "bread,baking": Tumblr takes tags as one comma-separated string. */
export const tagsOf = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((t) => t.trim().replace(LEADING_HASH, ""))
    .filter(Boolean)
    .join(",");

const headOf = (p: Pick<Publishable, "settings">): TextBlock[] => {
  const title = (p.settings.title ?? "").trim();
  return title ? [{ type: "text", subtype: "heading1", text: Array.from(title).slice(0, BLOCK).join("") }] : [];
};

const stateOf = (p: Pick<Publishable, "settings">) => (STATES.has(p.settings.state) ? p.settings.state : "published");

const partOf = (i: number) => `file${i}`;

/** The media blocks for files sent with the post: each names the multipart part holding the file. */
export function mediaBlocks(media: MediaFile[]): Block[] {
  return media.map((m, i) =>
    isVideo(m)
      ? { type: "video", media: { type: m.mime, identifier: partOf(i) } }
      : { type: "image", media: [{ type: m.mime, identifier: partOf(i) }], ...(m.alt?.trim() ? { alt_text: m.alt.trim().slice(0, BLOCK) } : {}) },
  );
}

/** The NPF body for a new post: the title as a heading, the files, then the text. */
export function postBody(p: Publishable) {
  const tags = tagsOf(p.settings.tags);
  return { content: [...headOf(p), ...mediaBlocks(p.media), ...capLinks(textBlocks(p.text))], state: stateOf(p), ...(tags ? { tags } : {}) };
}

export function tumblrProblem(p: Pick<Publishable, "text" | "media">): string | null {
  if (!p.text.trim() && !p.media.length) return "Tumblr posts need text or a file";
  if (p.media.some((m) => !m.mime.startsWith("image/") && !isVideo(m))) return "Tumblr takes pictures and videos";
  if (p.media.filter(isVideo).length > 1) return "Tumblr takes one video a post";
  if (p.media.filter((m) => !isVideo(m)).length > MAX_IMAGES) return "Tumblr takes up to 30 pictures a post";
  if (p.media.some((m) => !isVideo(m) && m.size > MAX_IMAGE_BYTES)) return "Tumblr pictures are up to 10 MB";
  return null;
}

/** The multipart body: the NPF post in the part named "json", then each file in the part its block names. */
async function multipart(p: Publishable): Promise<FormData> {
  const files = await Promise.all(p.media.map(async (m) => new Blob([new Uint8Array(await m.bytes())], { type: m.mime })));
  const body = new FormData();
  body.append("json", JSON.stringify(postBody(p)));
  files.forEach((f, i) => body.append(partOf(i), f, p.media[i].name || partOf(i)));
  return body;
}

// Digits only: a Tumblr post id. Matches "7123456789"; rejects "abc".
// https://regex101.com/?regex=%5E%5Cd%2B%24&testString=7123456789
const POST_ID = /^\d+$/;

export const tumblr: Provider = {
  network: "tumblr",
  oauth: {
    configured: () => Boolean(id() && secret()),
    authUrl: ({ state, redirect }) => `https://www.tumblr.com/oauth2/authorize?${qs({ client_id: id(), response_type: "code", scope: "basic write offline_access", state, redirect_uri: redirect })}`,
    exchange: async ({ code, redirect }): Promise<Account[]> => {
      const t = await token({ grant_type: "authorization_code", code, redirect_uri: redirect }, "Tumblr sign-in");
      const me = await api<{ user: { name: string; blogs?: Blog[] } }>(`${API}/user/info`, { headers: auth(t.access_token) }, "Tumblr profile");
      // Verify: whether refreshing one blog's channel ends the refresh token the others got from the same sign-in.
      return (me.user.blogs ?? []).map((b) => ({
        accountId: b.uuid ?? `${b.name}.tumblr.com`,
        name: b.title?.trim() || b.name,
        username: b.name,
        avatar: `${API}/blog/${encodeURIComponent(b.name)}.tumblr.com/avatar/128`,
        accessToken: t.access_token,
        refreshToken: t.refresh_token ?? null,
        expiresAt: expiry(t),
        extra: { blog: b.name, user: me.user.name },
      }));
    },
  },
  refresh: async (s) => {
    if (!s.refreshToken) throw new AuthError("Tumblr sign-in expired");
    try {
      const t = await token({ grant_type: "refresh_token", refresh_token: s.refreshToken }, "Tumblr refresh");
      return { accessToken: t.access_token, refreshToken: t.refresh_token ?? s.refreshToken, expiresAt: expiry(t) };
    } catch (e) {
      if (e instanceof PostError) throw new AuthError(e.message);
      throw e;
    }
  },
  check: tumblrProblem,
  // POST /v2/blog/{blog}/posts as multipart, so files go up with the post.
  publish: async (s, accountId, p) => {
    const problem = tumblrProblem(p);
    if (problem) throw new PostError(problem);
    const body = await multipart(p);
    await p.sending?.();
    const r = await api<{ id: string | number; id_string?: string }>(
      `${API}/blog/${blogOf(s, accountId)}/posts`,
      { method: "POST", headers: auth(s.accessToken), body, signal: AbortSignal.timeout(UPLOAD_TIMEOUT) },
      "Tumblr post",
    );
    const postId = r.id_string ?? String(r.id);
    const blog = String(s.extra.blog ?? "");
    return { id: postId, url: blog ? `https://www.tumblr.com/${blog}/${postId}` : null };
  },
  // PUT /v2/blog/{blog}/posts/{id} replaces the whole post: the files already on it are read back and kept.
  edit: async (s, accountId, r, p) => {
    if (!POST_ID.test(r.id)) throw new PostError("Capybaroar didn't keep this post's id");
    if (!p.text.trim() && !r.media) throw new PostError("Tumblr posts need text or a file");
    const url = `${API}/blog/${blogOf(s, accountId)}/posts/${r.id}`;
    const now = await api<{ content?: Block[]; publish_on?: string }>(`${url}?post_format=npf`, { headers: auth(s.accessToken) }, "Tumblr post");
    const kept = (now.content ?? []).filter((b) => b.type !== "text");
    const json = { content: [...headOf(p), ...kept, ...capLinks(textBlocks(p.text))], state: stateOf(p), tags: tagsOf(p.settings.tags), ...(now.publish_on ? { publish_on: now.publish_on } : {}) };
    await api(url, { method: "PUT", headers: { ...auth(s.accessToken), "Content-Type": "application/json" }, body: JSON.stringify(json) }, "Tumblr edit");
  },
  unpublish: async (s, accountId, r) => {
    await api(`${API}/blog/${blogOf(s, accountId)}/post/delete`, { method: "POST", headers: { ...auth(s.accessToken), "Content-Type": "application/x-www-form-urlencoded" }, body: form({ id: r.id }) }, "Tumblr delete");
  },
  followers: async (s, accountId) => (await api<{ total_users?: number }>(`${API}/blog/${blogOf(s, accountId)}/followers?limit=1`, { headers: auth(s.accessToken) }, "Tumblr followers")).total_users ?? null,
};
