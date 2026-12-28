import { toHtml } from "./wordpress";
import { AuthError, NotFound, PostError, call, type Account, type Provider, type Publishable, type Secret } from "./types";

// beehiiv newsletter posts through the API v2 with an API key (Settings, API) and the publication's id. Creating
// and changing posts by API is only on beehiiv's paid plans that include the Send API; a publication without it is
// refused with a 403, shown as PLAN_NOTE. Posts are made asynchronously: the id comes back at once, the post a
// little later, so the address is read once and left out when it isn't ready.

const API = "https://api.beehiiv.com/v2";
// Verify: the plans that include post creation by API (the docs say "Pro and Enterprise").
export const PLAN_NOTE = "beehiiv only lets apps create posts on plans that include the Send API. Check your beehiiv plan.";

/** Where the post goes: "both" (web and email), "web" (on the site only) or "email" (sent only). */
const AUDIENCES = new Set(["both", "web", "email"]);

// What beehiiv says when the plan has no post API: a 403 body ({"status":403,"statusText":"Forbidden",...}) or words
// like "only available on Enterprise"; not "Title can't be blank".
const PLAN_REFUSAL = /403|forbidden|plan|enterprise|not available|send api/i;

async function bh<T>(key: string, path: string, init: { method?: string; json?: unknown } = {}, what = "beehiiv"): Promise<T> {
  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, Accept: "application/json", ...(init.json !== undefined ? { "Content-Type": "application/json" } : {}) };
  try {
    return await call<T>(`${API}${path}`, { method: init.method ?? "GET", headers, body: init.json !== undefined ? JSON.stringify(init.json) : undefined }, { what });
  } catch (e) {
    if (e instanceof PostError && PLAN_REFUSAL.test(e.message)) throw new PostError(`${what}: ${PLAN_NOTE}`);
    throw e;
  }
}

/** "pub_00000000-..." from the id or a dashboard link that holds it. */
export function publicationOf(raw: string): string {
  // The prefixed id: "pub_1a2b3c4d-1a2b-1a2b-1a2b-1a2b3c4d5e6f"; not "my-newsletter".
  const hit = /pub_[0-9a-f-]{36}/i.exec(raw ?? "");
  if (!hit) throw new PostError("Enter the publication id, like pub_1a2b3c4d-... (Settings, API)");
  return hit[0].toLowerCase();
}

const listOf = (v: string | undefined) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const pub = (s: Secret) => String(s.extra.publication ?? "");

/** The body for Create Post: title, the text as HTML, and where it goes. A draft stays in beehiiv to send by hand. */
export function postBody(p: Pick<Publishable, "text" | "settings" | "media">) {
  const audience = AUDIENCES.has(p.settings.audience) ? p.settings.audience : "both";
  const m = p.media[0];
  return {
    title: (p.settings.title ?? "").trim(),
    ...((p.settings.subtitle ?? "").trim() ? { subtitle: p.settings.subtitle.trim() } : {}),
    body_content: toHtml(p.text),
    status: p.settings.status === "draft" ? "draft" : "confirmed",
    ...(listOf(p.settings.tags).length ? { content_tags: listOf(p.settings.tags) } : {}),
    ...(m ? { thumbnail_image_url: m.url } : {}),
    // Free subscribers, as when recipients is left out; a channel that's left out gets nothing.
    recipients: {
      ...(audience !== "email" ? { web: { tier_ids: ["free"] } } : {}),
      ...(audience !== "web" ? { email: { tier_ids: ["free"] } } : {}),
    },
  };
}

export const beehiiv: Provider = {
  network: "beehiiv",
  form: {
    configured: () => true,
    fields: [
      { key: "key", label: "API key", placeholder: "Settings, API, Create new API key", secret: true },
      { key: "publication", label: "Publication id", placeholder: "pub_... (Settings, API)" },
    ],
    connect: async (values): Promise<Account[]> => {
      const key = (values.key ?? "").trim();
      if (!key) throw new PostError("Enter a beehiiv API key");
      const id = publicationOf(values.publication);
      const r = await bh<{ data: { id: string; name: string } }>(key, `/publications/${id}`, {}, "beehiiv sign-in").catch((e) => {
        if (e instanceof AuthError) throw new PostError("beehiiv didn't accept that API key");
        if (e instanceof NotFound) throw new PostError("This key can't see that publication");
        throw e;
      });
      return [{ accountId: r.data.id, name: r.data.name, accessToken: key, extra: { publication: r.data.id } }];
    },
  },
  check: (p) => {
    if (!(p.settings.title ?? "").trim()) return "beehiiv posts need a title";
    if (p.media.some((m) => !m.mime.startsWith("image/"))) return "beehiiv takes one picture, as the post's thumbnail";
    if (p.media.length > 1) return "beehiiv takes one picture, as the post's thumbnail";
    if (!p.text.trim()) return "beehiiv posts need text";
    return null;
  },
  // Create Post with status "confirmed" sends it now (or keeps it as a draft). The address is read once: the post may
  // still be being made (202), and it's out either way, so nothing after the create throws.
  publish: async (s, _accountId, p) => {
    const json = postBody(p);
    await p.sending?.();
    const r = await bh<{ data: { id: string } }>(s.accessToken, `/publications/${pub(s)}/posts`, { method: "POST", json }, "beehiiv post");
    const id = r.data.id;
    try {
      const got = await bh<{ data?: { web_url?: string | null } }>(s.accessToken, `/publications/${pub(s)}/posts/${id}`, {}, "beehiiv post");
      return { id, url: got?.data?.web_url || null };
    } catch {
      return { id, url: null };
    }
  },
  // Update Post (PATCH): title, subtitle, text and tags. An email that went out isn't sent again; the web page changes.
  edit: async (s, _accountId, r, p) => {
    if (!(p.settings.title ?? "").trim()) throw new PostError("beehiiv posts need a title");
    if (!p.text.trim()) throw new PostError("beehiiv posts need text");
    await bh(s.accessToken, `/publications/${pub(s)}/posts/${encodeURIComponent(r.id)}`, { method: "PATCH", json: { title: p.settings.title.trim(), subtitle: (p.settings.subtitle ?? "").trim(), body_content: toHtml(p.text), content_tags: listOf(p.settings.tags) } }, "beehiiv edit");
  },
  // Delete Post archives a post that went out (a draft is deleted). Emails already sent stay sent.
  unpublish: async (s, _accountId, r) => {
    await bh(s.accessToken, `/publications/${pub(s)}/posts/${encodeURIComponent(r.id)}`, { method: "DELETE" }, "beehiiv delete");
    return { note: "beehiiv archived the post. Emails already sent stay in inboxes." };
  },
  followers: async (s) => {
    const r = await bh<{ data: { stats?: { active_subscriptions?: number } } }>(s.accessToken, `/publications/${pub(s)}?expand[]=stat_active_subscriptions`, {}, "beehiiv");
    return r.data.stats?.active_subscriptions ?? null;
  },
};
