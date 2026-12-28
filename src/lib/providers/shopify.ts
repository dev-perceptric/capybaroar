import { toHtml } from "./wordpress";
import { Refused, AuthError, PostError, call, form, type Account, type Provider, type Publishable, type Secret } from "./types";

// Shopify blog articles through the Admin GraphQL API. Two ways in, both made by the store's owner:
// - an app from the Dev Dashboard (Shopify's way since 2026): its client ID and secret buy a token that lasts a day
//   (client credentials grant), kept fresh by `refresh`; the secret is kept as the refresh token.
// - an Admin API access token (shpat_...) from a custom app made in the admin before 2026, which doesn't expire.
// Either needs the write_content scope (articles and blogs).

// Verify: the current stable Admin API version when this ships (they're quarterly, each supported a year).
export const VERSION = "2026-10";
const SECOND_MS = 1000;
const DAY_MS = 86_399 * SECOND_MS;
// Verify: Shopify keeps up to 250 tags on an article.
const TAGS_MAX = 250;
// userErrors for an article that's already gone: "Article not found", "does not exist"; not "Title can't be blank".
const GONE = /not (be )?found|does not exist/i;

/** "my-store", "my-store.myshopify.com", "https://my-store.myshopify.com/admin" → "my-store.myshopify.com". */
export function shopOf(raw: string): string {
  const v = (raw ?? "").trim().toLowerCase().replace("https://", "").replace("http://", "").split("/")[0];
  const name = v.endsWith(".myshopify.com") ? v.slice(0, -".myshopify.com".length) : v;
  // A store's own name: letters, numbers and dashes ("my-store"), not a custom domain ("shop.example.com").
  if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) throw new PostError("Enter the store's myshopify.com address, like my-store.myshopify.com");
  return `${name}.myshopify.com`;
}

type Gql<T> = { data?: T; errors?: { message: string; extensions?: { code?: string } }[] | string };
type UserError = { field?: string[] | null; message: string };
type Article = { id: string; handle: string; blog?: { handle: string } | null };

/** One GraphQL call. Errors at the top (no access, throttled) and userErrors (the article is wrong) become errors. */
export async function gql<T>(shop: string, token: string, query: string, variables: Record<string, unknown> = {}, what = "Shopify"): Promise<T> {
  const r = await call<Gql<T>>(`https://${shop}/admin/api/${VERSION}/graphql.json`, { method: "POST", headers: { "X-Shopify-Access-Token": token, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) }, { what });
  if (r.errors?.length) {
    const errs = typeof r.errors === "string" ? [{ message: r.errors }] : r.errors;
    const msg = errs.map((e) => e.message).join("; ");
    if (errs.some((e) => e.extensions?.code === "THROTTLED")) throw new Refused(`${what}: ${msg}`);
    if (errs.some((e) => e.extensions?.code === "ACCESS_DENIED")) throw new PostError(`${what}: give the app the write_content scope`);
    throw new PostError(`${what}: ${msg}`);
  }
  if (!r.data) throw new Error(`${what}: no answer`);
  return r.data;
}

function userErrors(what: string, errs: UserError[] | undefined) {
  if (errs?.length) throw new PostError(`${what}: ${errs.map((e) => e.message).join("; ")}`);
}

/** A day's token from the Dev Dashboard app's client ID and secret. */
async function grant(shop: string, clientId: string, secret: string) {
  // Verify: the token endpoint and form body, from Shopify's client credentials example.
  const r = await call<{ access_token: string; expires_in?: number }>(`https://${shop}/admin/oauth/access_token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: form({ grant_type: "client_credentials", client_id: clientId, client_secret: secret }) }, { what: "Shopify sign-in" });
  return { accessToken: r.access_token, expiresAt: new Date(Date.now() + (r.expires_in ? r.expires_in * SECOND_MS : DAY_MS)) };
}

const listOf = (v: string | undefined) => (v ?? "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, TAGS_MAX);
const shopIn = (s: Secret) => String(s.extra.shop ?? "");

/** The article's fields as Shopify takes them on create and update. */
export function articleInput(p: Pick<Publishable, "text" | "settings">, fallbackAuthor: string) {
  return {
    title: (p.settings.title ?? "").trim(),
    body: toHtml(p.text),
    summary: (p.settings.summary ?? "").trim() ? toHtml(p.settings.summary) : null,
    tags: listOf(p.settings.tags),
    author: { name: (p.settings.author ?? "").trim() || fallbackAuthor },
    isPublished: p.settings.status !== "draft",
  };
}

const SHOP = `query { shop { name myshopifyDomain primaryDomain { url } } blogs(first: 50) { nodes { id title handle } } }`;
const CREATE = `mutation($article: ArticleCreateInput!) { articleCreate(article: $article) { article { id handle blog { handle } } userErrors { field message } } }`;
const UPDATE = `mutation($id: ID!, $article: ArticleUpdateInput!) { articleUpdate(id: $id, article: $article) { article { id } userErrors { field message } } }`;
const DELETE = `mutation($id: ID!) { articleDelete(id: $id) { deletedArticleId userErrors { field message } } }`;

export const shopify: Provider = {
  network: "shopify",
  form: {
    configured: () => true,
    fields: [
      { key: "shop", label: "Store address", placeholder: "my-store.myshopify.com" },
      { key: "client_id", label: "Client ID", placeholder: "Dev Dashboard app, Settings (leave empty for an shpat_ token)", optional: true },
      { key: "secret", label: "Client secret or Admin API access token", placeholder: "Needs the write_content scope", secret: true },
      { key: "blog", label: "Blog", placeholder: "news (leave empty for the first blog)", optional: true },
    ],
    connect: async (values): Promise<Account[]> => {
      const shop = shopOf(values.shop);
      const clientId = (values.client_id ?? "").trim();
      const secret = (values.secret ?? "").trim();
      if (!secret) throw new PostError(clientId ? "Enter the app's client secret" : "Enter the Admin API access token, or the app's client ID and secret");
      const signIn = clientId
        ? await grant(shop, clientId, secret).catch((e) => {
            if (e instanceof AuthError || e instanceof PostError) throw new PostError("Shopify didn't accept that client ID and secret. Install the app on this store first.");
            throw e;
          })
        : { accessToken: secret, expiresAt: null };
      const info = await gql<{ shop: { name: string; myshopifyDomain: string; primaryDomain?: { url: string } }; blogs: { nodes: { id: string; title: string; handle: string }[] } }>(shop, signIn.accessToken, SHOP, {}, "Shopify store").catch((e) => {
        if (e instanceof AuthError) throw new PostError("Shopify didn't accept that access token");
        throw e;
      });
      const want = (values.blog ?? "").trim().toLowerCase();
      const blogs = info.blogs.nodes;
      const blog = want ? blogs.find((b) => b.handle.toLowerCase() === want || b.title.toLowerCase() === want) : blogs[0];
      if (!blog) throw new PostError(want ? `This store has no blog called ${values.blog.trim()}` : "Make a blog in Shopify first (Online Store, Blog posts, Manage blogs)");
      return [
        {
          accountId: `${shop}:${blog.id.split("/").pop()}`,
          name: `${info.shop.name}: ${blog.title}`,
          username: shop,
          accessToken: signIn.accessToken,
          refreshToken: clientId ? secret : null,
          expiresAt: signIn.expiresAt,
          extra: { shop, blog: blog.id, store: info.shop.name, domain: info.shop.primaryDomain?.url ?? `https://${shop}`, clientId: clientId || null },
        },
      ];
    },
  },
  refreshable: (s) => Boolean(s.refreshToken && s.extra.clientId),
  refresh: async (s) => {
    const r = await grant(shopIn(s), String(s.extra.clientId), s.refreshToken ?? "").catch((e) => {
      if (e instanceof PostError) throw new AuthError(e.message);
      throw e;
    });
    return { ...r, refreshToken: s.refreshToken };
  },
  check: (p) => {
    if (!(p.settings.title ?? "").trim()) return "Shopify articles need a title";
    if (p.media.some((m) => !m.mime.startsWith("image/"))) return "Shopify takes one picture, as the article's image";
    if (p.media.length > 1) return "Shopify takes one picture, as the article's image";
    if (!p.text.trim()) return "Shopify articles need text";
    return null;
  },
  // articleCreate on the channel's blog; Shopify fetches the picture from its url.
  publish: async (s, _accountId, p) => {
    const m = p.media[0];
    const article = { ...articleInput(p, String(s.extra.store ?? "Admin")), blogId: String(s.extra.blog), ...(m ? { image: { url: m.url, altText: m.alt?.trim() || null } } : {}) };
    await p.sending?.();
    const r = await gql<{ articleCreate: { article: Article | null; userErrors: UserError[] } }>(shopIn(s), s.accessToken, CREATE, { article }, "Shopify article");
    userErrors("Shopify article", r.articleCreate.userErrors);
    const a = r.articleCreate.article;
    if (!a) throw new Error("Shopify article: no article came back");
    const url = article.isPublished && a.blog?.handle ? `${String(s.extra.domain).replace(/\/+$/, "")}/blogs/${a.blog.handle}/${a.handle}` : null;
    return { id: a.id, url };
  },
  // articleUpdate: title, text, summary, tags, author and whether it's published. The picture and handle stay.
  edit: async (s, _accountId, r, p) => {
    if (!(p.settings.title ?? "").trim()) throw new PostError("Shopify articles need a title");
    if (!r.id.startsWith("gid://shopify/Article/")) throw new PostError("Capybaroar didn't keep this article's id");
    const res = await gql<{ articleUpdate: { userErrors: UserError[] } }>(shopIn(s), s.accessToken, UPDATE, { id: r.id, article: articleInput(p, String(s.extra.store ?? "Admin")) }, "Shopify edit");
    userErrors("Shopify edit", res.articleUpdate.userErrors);
  },
  unpublish: async (s, _accountId, r) => {
    const res = await gql<{ articleDelete: { userErrors: UserError[] } }>(shopIn(s), s.accessToken, DELETE, { id: r.id }, "Shopify delete");
    // Already gone counts as deleted.
    const errs = res.articleDelete.userErrors.filter((e) => !GONE.test(e.message));
    userErrors("Shopify delete", errs);
  },
};
