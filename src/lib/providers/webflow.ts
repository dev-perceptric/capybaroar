import { toHtml } from "./wordpress";
import { AuthError, NotFound, PostError, call, type Account, type Provider, type Publishable, type Secret } from "./types";

// Webflow CMS through the Data API v2 with a Site API token (Site settings, Apps & integrations, API access). A site
// token reaches one site; posts become items of its blog collection, created live so they're on the site at once.
// The collection's field slugs differ from site to site, so connect finds them and keeps them in `extra`.

const API = "https://api.webflow.com/v2";
const SLUG_MAX = 80;
// Verify: Webflow imports images up to 4 MB from a url.
const IMAGE_MAX = 4 * 1024 * 1024;
// Field slugs that name the post's text ("post-body"), picture ("main-image", before a "thumbnail") and summary ("post-summary").
const BODY_SLUG = /body|content|post/;
const IMAGE_SLUG = /main|feature|cover|hero/;
const SUMMARY_SLUG = /summary|excerpt|description|intro/;
// Collection names that look like a blog: "Blog Posts", "articles", "News"; not "Team".
const BLOG_NAME = /blog|post|article|news/i;
// Webflow's error for a slug in use: "Unique value is already in database: 'slug'".
const SLUG_TAKEN = /slug|unique|already/i;

type Field = { slug: string; type: string; displayName?: string; isRequired?: boolean };
type Collection = { id: string; displayName?: string; singularName?: string; slug?: string; fields?: Field[] };
type Item = { id: string; isDraft?: boolean; fieldData?: { slug?: string } };
type Site = { id: string; displayName?: string; shortName?: string; customDomains?: { url?: string }[] };

const wf = <T>(token: string, path: string, init: { method?: string; json?: unknown } = {}, what = "Webflow") =>
  call<T>(`${API}${path}`, { method: init.method ?? "GET", headers: { Authorization: `Bearer ${token}`, Accept: "application/json", ...(init.json !== undefined ? { "Content-Type": "application/json" } : {}) }, body: init.json !== undefined ? JSON.stringify(init.json) : undefined }, { what });

/** "My first post!" → "my-first-post". Webflow slugs are lowercase letters, numbers and dashes. */
export function slugOf(title: string): string {
  // Accents dropped ("é" → "e"), then every run of other characters becomes one dash: "a, b" → "a-b".
  const s = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX)
    // Dashes at either end: "-a-b-" → "a-b".
    .replace(/^-+|-+$/g, "");
  return s || "post";
}

/**
 * The fields a post fills in this collection: the first rich text field for the text (one named body or content
 * first), an image field for the picture and a plain text field for the summary. Null when there's no rich text.
 */
export function fieldsOf(fields: Field[]): { body: string; image: string | null; summary: string | null; missing: string[] } | null {
  const pick = (type: string, prefer: RegExp) => fields.find((f) => f.type === type && prefer.test(f.slug)) ?? fields.find((f) => f.type === type) ?? null;
  const body = pick("RichText", BODY_SLUG);
  if (!body) return null;
  const image = pick("Image", IMAGE_SLUG);
  const summary = fields.find((f) => f.type === "PlainText" && SUMMARY_SLUG.test(f.slug)) ?? null;
  const filled = new Set(["name", "slug", body.slug, image?.slug, summary?.slug]);
  const missing = fields.filter((f) => f.isRequired && !filled.has(f.slug)).map((f) => f.displayName || f.slug);
  return { body: body.slug, image: image?.slug ?? null, summary: summary?.slug ?? null, missing };
}

/** The collection people named (its name, slug or id), or the one that looks like a blog. */
export function pickCollection(list: Collection[], named: string): Collection | null {
  const n = named.trim().toLowerCase();
  if (n) return list.find((c) => [c.id, c.slug, c.displayName, c.singularName].some((v) => v?.toLowerCase() === n)) ?? null;
  return list.find((c) => BLOG_NAME.test(`${c.slug} ${c.displayName}`)) ?? (list.length === 1 ? list[0] : null);
}

const ex = (s: Secret) => ({ collection: String(s.extra.collection ?? ""), body: String(s.extra.body ?? ""), image: s.extra.image ? String(s.extra.image) : null, summary: s.extra.summary ? String(s.extra.summary) : null, base: s.extra.base ? String(s.extra.base) : null });

/** The item's fields from the post: name, the text as HTML, the summary when the collection has one. */
function fieldData(s: Secret, p: Pick<Publishable, "text" | "settings">) {
  const e = ex(s);
  return { name: (p.settings.title ?? "").trim(), [e.body]: toHtml(p.text), ...(e.summary ? { [e.summary]: (p.settings.summary ?? "").trim() } : {}) };
}

const draft = (p: Pick<Publishable, "settings">) => p.settings.status === "draft";

export const webflow: Provider = {
  network: "webflow",
  form: {
    configured: () => true,
    fields: [
      { key: "token", label: "Site API token", placeholder: "Site settings, Apps & integrations, API access", secret: true },
      { key: "collection", label: "Blog collection", placeholder: "Blog Posts (leave empty to find it)", optional: true },
    ],
    connect: async (values): Promise<Account[]> => {
      const token = (values.token ?? "").trim();
      if (!token) throw new PostError("Enter a Site API token");
      const who = await wf<{ authorization?: { authorizedTo?: { siteIds?: string[] } } }>(token, "/token/introspect", {}, "Webflow sign-in").catch((e) => {
        if (e instanceof AuthError || e instanceof PostError) throw new PostError("Webflow didn't accept that token");
        throw e;
      });
      const siteId = who.authorization?.authorizedTo?.siteIds?.[0];
      if (!siteId) throw new PostError("Use a Site API token, made in the site's settings");
      const site = await wf<Site>(token, `/sites/${siteId}`, {}, "Webflow site");
      const { collections } = await wf<{ collections: Collection[] }>(token, `/sites/${siteId}/collections`, {}, "Webflow collections").catch((e) => {
        if (e instanceof PostError) throw new PostError("Let the token read and write the CMS (CMS: read and write)");
        throw e;
      });
      const picked = pickCollection(collections ?? [], values.collection ?? "");
      if (!picked) throw new PostError(values.collection?.trim() ? `This site has no collection called ${values.collection.trim()}` : "Enter the name of the blog collection");
      const full = await wf<Collection>(token, `/collections/${picked.id}`, {}, "Webflow collection");
      const f = fieldsOf(full.fields ?? []);
      if (!f) throw new PostError(`${picked.displayName ?? "This collection"} has no rich text field for the post`);
      if (f.missing.length) throw new PostError(`${picked.displayName ?? "This collection"} needs fields Capybaroar can't fill: ${f.missing.join(", ")}. Make them optional in Webflow.`);
      const domain = site.customDomains?.[0]?.url || (site.shortName ? `${site.shortName}.webflow.io` : null);
      // Verify: a collection's template page lives at /<collection slug>/<item slug> unless the site changed it.
      const base = domain && full.slug ? `${new URL(domain.includes("://") ? domain : `https://${domain}`).origin}/${full.slug}` : null;
      return [
        {
          accountId: `${siteId}:${picked.id}`,
          name: `${site.displayName || domain || "Webflow"}${picked.displayName ? `: ${picked.displayName}` : ""}`,
          username: domain,
          accessToken: token,
          extra: { site: siteId, collection: picked.id, body: f.body, image: f.image, summary: f.summary, base },
        },
      ];
    },
  },
  check: (p) => {
    if (!(p.settings.title ?? "").trim()) return "Webflow posts need a title";
    if (p.media.some((m) => !m.mime.startsWith("image/"))) return "Webflow takes one picture, as the post's image";
    if (p.media.length > 1) return "Webflow takes one picture, as the post's image";
    if (p.media.some((m) => m.size > IMAGE_MAX)) return "Webflow pictures must be under 4 MB";
    if (!p.text.trim()) return "Webflow posts need text";
    return null;
  },
  // Create Live Item (POST /collections/{id}/items/live), or a staged draft for Status: Draft. A slug that's taken
  // gets a short ending and one more try.
  publish: async (s, _accountId, p) => {
    const e = ex(s);
    if (!e.collection || !e.body) throw new AuthError("Reconnect Webflow to pick the blog collection");
    const m = p.media[0];
    if (m && !e.image) throw new PostError("This Webflow collection has no image field. Post without a picture, or add one in Webflow.");
    const data = { ...fieldData(s, p), ...(m && e.image ? { [e.image]: { url: m.url, ...(m.alt?.trim() ? { alt: m.alt.trim() } : {}) } } : {}) };
    const path = `/collections/${e.collection}/items${draft(p) ? "" : "/live"}`;
    const slug = (p.settings.slug ?? "").trim() || slugOf(p.settings.title ?? "");
    const create = (sl: string) => wf<Item>(s.accessToken, path, { method: "POST", json: { isArchived: false, isDraft: draft(p), fieldData: { ...data, slug: sl } } }, "Webflow post");
    await p.sending?.();
    let item: Item;
    try {
      item = await create(slug);
    } catch (err) {
      if (!(err instanceof PostError) || !SLUG_TAKEN.test(err.message)) throw err;
      item = await create(`${slug.slice(0, SLUG_MAX - 6)}-${Math.random().toString(36).slice(2, 7)}`);
    }
    const url = !draft(p) && e.base && item.fieldData?.slug ? `${e.base}/${item.fieldData.slug}` : null;
    return { id: item.id, url };
  },
  // Update Live Item (PATCH /collections/{id}/items/{item}/live): name, text and summary. The slug and picture stay.
  edit: async (s, _accountId, r, p) => {
    if (!(p.settings.title ?? "").trim()) throw new PostError("Webflow posts need a title");
    if (!p.text.trim()) throw new PostError("Webflow posts need text");
    const e = ex(s);
    await wf(s.accessToken, `/collections/${e.collection}/items/${encodeURIComponent(r.id)}${draft(p) ? "" : "/live"}`, { method: "PATCH", json: { fieldData: fieldData(s, p) } }, "Webflow edit");
  },
  // Takes the item off the live site (DELETE .../live), then deletes it from the CMS.
  unpublish: async (s, _accountId, r) => {
    const e = ex(s);
    const item = `/collections/${e.collection}/items/${encodeURIComponent(r.id)}`;
    await wf(s.accessToken, `${item}/live`, { method: "DELETE" }, "Webflow unpublish").catch((err) => {
      // A draft was never live.
      if (!(err instanceof NotFound) && !(err instanceof PostError)) throw err;
    });
    await wf(s.accessToken, item, { method: "DELETE" }, "Webflow delete");
  },
};
