import { createHmac } from "node:crypto";
import { BlockedAddress, safeFetch } from "../api/fetchSafe";
import { toHtml } from "./wordpress";
import { certain, failure, AuthError, NotFound, PostError, type Account, type MediaFile, type Provider, type Publishable, type Secret } from "./types";

// Ghost sites through the Admin API (ghost/api/admin) with an Admin API key from a custom integration (Settings,
// Integrations, Add custom integration). The key is "id:secret"; every call carries a 5 minute token signed with the
// secret (HS256). The site is the person's, so every call goes through safeFetch: public internet only, checked on the
// IP it connects to.

/** How calls reach the site. Tests point it at a fake fetch; the app never changes it. */
export const ghostNet: { fetch: (url: string, init: RequestInit & { timeoutMs?: number }) => Promise<Response> } = { fetch: safeFetch };

const STATUSES = new Set(["published", "draft"]);
const TIMEOUT_MS = 60000;
/** Ghost takes tokens that live 5 minutes at most. */
const TOKEN_SECONDS = 300;
const EXCERPT_MAX = 300;
const ALT_MAX = 191;
const TAGS_MAX = 20;
const NO_CONTENT = 204;
const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const REFUSED = new Set([400, 403, 413, 415, 422]);
/** Who gets the post by email: Ghost's email_segment filter. */
const SEGMENTS = new Set(["all", "status:-free"]);

/** "site.ghost.io", "https://example.com/ghost/#/settings" → "https://example.com". Only HTTPS. */
export function siteOf(raw: string): string {
  const v = (raw ?? "").trim();
  let u: URL;
  try {
    // Adds https:// when no scheme was typed: "http://a.com" keeps its own, "a.com" gets one.
    u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
  } catch {
    throw new PostError("Enter your Ghost site's address, like example.ghost.io");
  }
  if (u.protocol !== "https:") throw new PostError("Use your site's https:// address");
  // Drops Ghost's admin path and trailing slashes: "/blog/ghost/#/x" → "/blog", "/blog/" → "/blog"; "/ghosts" stays.
  return `${u.origin}${u.pathname.replace(/\/ghost(\/.*)?$/, "").replace(/\/+$/, "")}`;
}

const MS_PER_S = 1000;
const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

/** The short-lived token for one call: HS256 over the key id and the hex secret, for the "/admin/" audience. */
export function token(key: string, now = Date.now()): string {
  const [id, secret] = key.split(":");
  // The secret is hex: "6f1a9c" passes, "xyz" doesn't.
  if (!id || !secret || !/^[0-9a-f]+$/i.test(secret)) throw new AuthError("Ghost Admin API key isn't valid; reconnect the channel");
  const iat = Math.floor(now / MS_PER_S);
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT", kid: id }));
  const body = b64url(JSON.stringify({ iat, exp: iat + TOKEN_SECONDS, aud: "/admin/" }));
  const sig = createHmac("sha256", Buffer.from(secret, "hex")).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}

/** One Admin API call. Turns Ghost's errors into AuthError (reconnect), PostError (no retry), NotFound or Error. */
async function ghostCall<T>(site: string, key: string, path: string, init: { method?: string; json?: unknown; body?: FormData } = {}, what = "Ghost"): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Ghost ${token(key)}`, "Accept-Version": "v5.0", Accept: "application/json" };
  let body: string | FormData | undefined = init.body;
  if (init.json !== undefined) {
    body = JSON.stringify(init.json);
    headers["Content-Type"] = "application/json";
  }
  let res: Response;
  try {
    res = await ghostNet.fetch(`${site}/ghost/api/admin${path}`, { method: init.method ?? "GET", headers, body, timeoutMs: TIMEOUT_MS });
  } catch (e) {
    if (e instanceof BlockedAddress) throw new PostError(`${what}: ${e.message}`);
    throw e;
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (res.ok) {
    if (data === null && res.status !== NO_CONTENT) throw new PostError(`${what}: the site didn't answer like Ghost. Check the address.`);
    return data as T;
  }
  const e = (data as { errors?: { message?: string; context?: string | null }[] } | null)?.errors?.[0];
  const msg = [e?.message, e?.context].filter(Boolean).join(" ") || `${res.status}`;
  if (res.status === UNAUTHORIZED) throw new AuthError(`${what}: ${msg}`);
  if (res.status === NOT_FOUND) throw new NotFound(`${what}: ${msg}`);
  if (REFUSED.has(res.status)) throw new PostError(`${what}: ${msg}`);
  throw failure(res.status, `${what}: ${msg}`);
}

const creds = (s: Secret) => ({ site: String(s.extra.site ?? ""), key: s.accessToken });

const listOf = (v: string | undefined) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, TAGS_MAX);

async function upload(site: string, key: string, m: MediaFile): Promise<string> {
  // Keeps letters, digits, dots and dashes: "my photo.jpg" → "my-photo.jpg".
  const name = m.name.replace(/[^\w.-]+/g, "-") || "picture.jpg";
  const fd = new FormData();
  fd.append("file", new Blob([new Uint8Array(await m.bytes())], { type: m.mime }), name);
  fd.append("purpose", "image");
  fd.append("ref", name);
  const r = await ghostCall<{ images: { url: string }[] }>(site, key, "/images/upload/", { method: "POST", body: fd }, "Ghost upload");
  if (!r.images?.[0]?.url) throw new Error("Ghost upload: no address came back");
  return r.images[0].url;
}

/** The post for /posts/?source=html: title, the text as paragraphs, status, tags, excerpt and the feature picture. */
export function postBody(p: Pick<Publishable, "text" | "settings">, feature?: { url: string; alt?: string | null }) {
  return {
    title: (p.settings.title ?? "").trim(),
    html: toHtml(p.text),
    status: STATUSES.has(p.settings.status) ? p.settings.status : "published",
    tags: listOf(p.settings.tags),
    custom_excerpt: (p.settings.excerpt ?? "").trim() || null,
    ...(feature ? { feature_image: feature.url, ...(feature.alt?.trim() ? { feature_image_alt: feature.alt.trim().slice(0, ALT_MAX) } : {}) } : {}),
  };
}

type GhostPost = { id: string; url?: string; updated_at: string; status?: string };

/** The first active newsletter's slug, or null when the site has none. */
async function newsletter(site: string, key: string): Promise<string | null> {
  const r = await ghostCall<{ newsletters?: { slug: string }[] }>(site, key, `/newsletters/?${new URLSearchParams({ filter: "status:active", limit: "all" })}`, {}, "Ghost newsletters");
  return r.newsletters?.[0]?.slug ?? null;
}

const titleNeeded = "Ghost posts need a title";

export const ghost: Provider = {
  network: "ghost",
  form: {
    configured: () => true,
    fields: [
      { key: "site", label: "API URL", placeholder: "example.ghost.io" },
      { key: "key", label: "Admin API key", placeholder: "Settings, Integrations, Add custom integration", secret: true },
    ],
    connect: async (values): Promise<Account[]> => {
      const site = siteOf(values.site);
      // Spaces are dropped, then the key must be "hexid:hexsecret": "65ab:9f00" passes, "abc" doesn't.
      const key = (values.key ?? "").replace(/\s+/g, "");
      if (!/^[0-9a-f]+:[0-9a-f]+$/i.test(key)) throw new PostError("Enter the Admin API key: it looks like id:secret");
      // The site endpoint answers anyone; reading posts proves the key works.
      await ghostCall(site, key, "/posts/?limit=1&fields=id", {}, "Ghost sign-in").catch((e) => {
        if (e instanceof AuthError) throw new PostError("Ghost didn't accept that Admin API key");
        if (e instanceof NotFound) throw new PostError("No Ghost Admin API at this address. Use the API URL shown with the key.");
        throw e;
      });
      const info = await ghostCall<{ site?: { title?: string; icon?: string | null; logo?: string | null; url?: string } }>(site, key, "/site/", {}, "Ghost").catch(() => ({}) as { site?: undefined });
      // The path without its trailing slash: "/blog/" → "/blog".
      const host = new URL(site).host + new URL(site).pathname.replace(/\/$/, "");
      return [{ accountId: `${host}:${key.split(":")[0]}`, name: info.site?.title?.trim() || host, username: host, avatar: info.site?.icon || info.site?.logo || null, accessToken: key, extra: { site } }];
    },
  },
  check: (p) => {
    if (!(p.settings.title ?? "").trim()) return titleNeeded;
    if (p.media.some((m) => !m.mime.startsWith("image/"))) return "Ghost takes pictures as the feature image only";
    if (p.media.length > 1) return "Ghost takes one picture, as the feature image";
    if ((p.settings.excerpt ?? "").trim().length > EXCERPT_MAX) return "Ghost excerpts are 300 characters at most";
    return null;
  },
  publish: async (s, _accountId, p) => {
    const { site, key } = creds(s);
    const m = p.media[0];
    const feature = m ? { url: await upload(site, key, m), alt: m.alt } : undefined;
    const body = postBody(p, feature);
    const segment = SEGMENTS.has(p.settings.email) ? p.settings.email : null;
    const slug = body.status === "published" && segment ? await newsletter(site, key) : null;
    if (!slug) {
      await p.sending?.();
      const r = await ghostCall<{ posts: GhostPost[] }>(site, key, "/posts/?source=html", { method: "POST", json: { posts: [body] } }, "Ghost post");
      const note = body.status === "published" && segment ? "Not emailed: this Ghost site has no active newsletter" : null;
      return { id: r.posts[0].id, url: r.posts[0].url ?? null, note };
    }
    // Ghost documents sending as the edit that publishes the post, so it's saved as a draft first. If publishing fails
    // the draft is removed, so a retry doesn't leave a second one.
    // Verify: whether POST /posts/?newsletter= also sends, which would save a call.
    const draft = (await ghostCall<{ posts: GhostPost[] }>(site, key, "/posts/?source=html", { method: "POST", json: { posts: [{ ...body, status: "draft" }] } }, "Ghost post")).posts[0];
    try {
      await p.sending?.();
      const q = new URLSearchParams({ source: "html", newsletter: slug, email_segment: segment! });
      const r = await ghostCall<{ posts: GhostPost[] }>(site, key, `/posts/${draft.id}/?${q}`, { method: "PUT", json: { posts: [{ status: "published", updated_at: draft.updated_at }] } }, "Ghost publish");
      return { id: r.posts[0].id, url: r.posts[0].url ?? null };
    } catch (e) {
      // With no clear answer it may be out and emailed: leave it.
      if (certain(e)) await ghostCall(site, key, `/posts/${draft.id}/`, { method: "DELETE" }, "Ghost delete").catch(() => undefined);
      throw e;
    }
  },
  // PUT /posts/{id}/ with the latest updated_at (Ghost refuses stale ones): title, text, status, tags and excerpt.
  // The feature picture stays, and an edit never sends the newsletter again.
  edit: async (s, _accountId, r, p) => {
    if (!(p.settings.title ?? "").trim()) throw new PostError(titleNeeded);
    // Ghost ids are 24 hex characters: "5b7ada404f87d200b5b1f9c8" passes, "42" doesn't.
    if (!/^[0-9a-f]{24}$/i.test(r.id)) throw new PostError("Capybaroar didn't keep this post's id");
    const { site, key } = creds(s);
    const now = (await ghostCall<{ posts: GhostPost[] }>(site, key, `/posts/${r.id}/?fields=id,updated_at`, {}, "Ghost post")).posts[0];
    await ghostCall(site, key, `/posts/${r.id}/?source=html`, { method: "PUT", json: { posts: [{ ...postBody(p), updated_at: now.updated_at }] } }, "Ghost edit");
  },
  // Deletes the post for good: Ghost has no trash.
  unpublish: async (s, _accountId, r) => {
    const { site, key } = creds(s);
    await ghostCall(site, key, `/posts/${encodeURIComponent(r.id)}/`, { method: "DELETE" }, "Ghost delete");
  },
  // Members, free and paid.
  followers: async (s) => {
    const { site, key } = creds(s);
    const r = await ghostCall<{ meta?: { pagination?: { total?: number } } }>(site, key, "/members/?limit=1&fields=id", {}, "Ghost members");
    return r.meta?.pagination?.total ?? null;
  },
};
