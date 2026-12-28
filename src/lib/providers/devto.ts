import { AuthError, PostError, call, type Account, type Provider, type Publishable, type Secret } from "./types";

// DEV (dev.to) through the Forem API v1 with the person's API key (Settings, Extensions, DEV Community API Keys),
// sent in the api-key header. The text goes out as Markdown. DEV has no upload in its API, so the cover is a link.

const API = "https://dev.to/api";
const ACCEPT = "application/vnd.forem.api-v1+json";
/** DEV allows 4 tags a post. */
export const TAGS_MAX = 4;
const STATUSES = new Set(["publish", "draft"]);

const headers = (key: string) => ({ "api-key": key, Accept: ACCEPT, "Content-Type": "application/json" });

/**
 * Tags as DEV takes them: lowercase letters and digits only, at most 4.
 * The pattern drops everything else: "Web Dev" → "webdev", "c++" → "c". https://regex101.com/?regex=%5B%5Ea-z0-9%5D&flags=g&testString=web%20dev%0Ac%2B%2B
 */
export const tagsOf = (v: string | undefined) => [...new Set((v ?? "").split(",").map((t) => t.toLowerCase().replace(/[^a-z0-9]/g, "")).filter(Boolean))];

/** A link DEV can show. Accepts "https://a.com/x.png"; rejects "a.com/x.png" and "ftp://a.com". */
const isLink = (v: string) => {
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
};

/** The article for /api/articles: title, Markdown body, published, and the settings people filled in. */
export function articleBody(p: Pick<Publishable, "text" | "settings">) {
  const s = p.settings;
  const opt = (k: string) => (s[k] ?? "").trim();
  return {
    article: {
      title: opt("title"),
      body_markdown: p.text,
      published: (STATUSES.has(s.status) ? s.status : "publish") === "publish",
      tags: tagsOf(s.tags).join(","),
      description: opt("description"),
      canonical_url: opt("canonical_url") || null,
      series: opt("series") || null,
      main_image: opt("cover") || null,
    },
  };
}

const LINKS = [["cover", "Cover image link"], ["canonical_url", "Original URL"]] as const;

function problem(p: Pick<Publishable, "settings" | "media">): string | null {
  const s = p.settings;
  if (!(s.title ?? "").trim()) return "DEV posts need a title";
  if (p.media.length) return "DEV takes a cover as a link, in Cover image link";
  if (tagsOf(s.tags).length > TAGS_MAX) return "DEV takes 4 tags at most";
  const bad = LINKS.find(([k]) => (s[k] ?? "").trim() && !isLink(s[k].trim()));
  return bad ? `${bad[1]} must be an https:// link` : null;
}

/** The article's numeric id, as publish returned it. */
function idOf(r: { id: string }): string {
  // Digits only: "123" passes; "abc" and "" don't. https://regex101.com/?regex=%5E%5Cd%2B%24&testString=123
  if (!/^\d+$/.test(r.id)) throw new PostError("Capybaroar didn't keep this post's id");
  return r.id;
}

type Me = { id: number; username: string; name?: string; profile_image?: string };

export const devto: Provider = {
  network: "devto",
  form: {
    configured: () => true,
    fields: [{ key: "key", label: "API key", placeholder: "Settings, Extensions, DEV Community API Keys", secret: true }],
    connect: async (values): Promise<Account[]> => {
      const key = (values.key ?? "").trim();
      if (!key) throw new PostError("Enter your DEV API key");
      const me = await call<Me>(`${API}/users/me`, { headers: headers(key) }, { what: "DEV sign-in" }).catch((e) => {
        if (e instanceof AuthError) throw new PostError("DEV didn't accept that API key");
        throw e;
      });
      return [{ accountId: String(me.id), name: me.name?.trim() || me.username, username: me.username, avatar: me.profile_image ?? null, accessToken: key, extra: {} }];
    },
  },
  check: (p) => problem(p),
  publish: async (s: Secret, _accountId, p) => {
    const why = problem(p);
    if (why) throw new PostError(why);
    await p.sending?.();
    const r = await call<{ id: number; url?: string }>(`${API}/articles`, { method: "POST", headers: headers(s.accessToken), body: JSON.stringify(articleBody(p)) }, { what: "DEV post" });
    return { id: String(r.id), url: r.url ?? null };
  },
  // PUT /api/articles/{id}: every field again, so emptied ones are cleared. Publishing a draft or turning a post
  // back into a draft both go through here.
  edit: async (s, _accountId, r, p) => {
    const why = problem({ ...p, media: [] });
    if (why) throw new PostError(why);
    await call(`${API}/articles/${idOf(r)}`, { method: "PUT", headers: headers(s.accessToken), body: JSON.stringify(articleBody(p)) }, { what: "DEV edit" });
  },
  // DEV's API has no delete for authors (its unpublish endpoint is for admins and moderators), so the post becomes a draft.
  unpublish: async (s, _accountId, r) => {
    await call(`${API}/articles/${idOf(r)}`, { method: "PUT", headers: headers(s.accessToken), body: JSON.stringify({ article: { published: false } }) }, { what: "DEV unpublish" });
    return { note: "DEV can't delete posts through its API: it's now an unpublished draft on DEV, which you can delete there" };
  },
};
