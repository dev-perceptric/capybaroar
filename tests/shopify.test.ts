// Shopify articles against a faked Admin GraphQL API: both ways to connect, articleCreate, articleUpdate and
// articleDelete, and errors. Run with: npx tsx --test tests/shopify.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { shopify, shopOf, VERSION } from "../src/lib/providers/shopify";
import { AuthError, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

type Seen = { url: string; method: string; headers: Record<string, string>; body: string };
async function withFetch(answer: (s: Seen, i: number) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()), body: init.body ? String(init.body) : "" };
    seen.push(s);
    return answer(s, seen.length - 1);
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return seen;
}

const secret: Secret = { accessToken: "tok", refreshToken: null, expiresAt: null, extra: { shop: "bakery.myshopify.com", blog: "gid://shopify/Blog/1", store: "Bakery", domain: "https://bakery.com" } };
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });
const pic: MediaFile = { url: "https://cdn.example/p.jpg", mime: "image/jpeg", size: 1000, name: "p.jpg", alt: "A loaf", bytes: async () => Buffer.from("") };
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old" });
const GQL = `https://bakery.myshopify.com/admin/api/${VERSION}/graphql.json`;
const shopInfo = { data: { shop: { name: "Bakery", myshopifyDomain: "bakery.myshopify.com", primaryDomain: { url: "https://bakery.com" } }, blogs: { nodes: [{ id: "gid://shopify/Blog/1", title: "News", handle: "news" }, { id: "gid://shopify/Blog/2", title: "Recipes", handle: "recipes" }] } } };

test("store addresses", () => {
  assert.equal(shopOf("Bakery"), "bakery.myshopify.com");
  assert.equal(shopOf("https://bakery.myshopify.com/admin/blogs"), "bakery.myshopify.com");
  assert.throws(() => shopOf("shop.example.com"), PostError);
});

test("connect with an Admin API token picks the blog by handle", async () => {
  let a: Awaited<ReturnType<NonNullable<typeof shopify.form>["connect"]>> = [];
  const seen = await withFetch(() => Response.json(shopInfo), async () => (a = await shopify.form!.connect({ shop: "bakery", secret: "shpat_x", blog: "recipes" })));
  assert.equal(seen[0].url, GQL);
  assert.equal(seen[0].headers["x-shopify-access-token"], "shpat_x");
  assert.equal(a[0].accountId, "bakery.myshopify.com:2");
  assert.equal(a[0].name, "Bakery: Recipes");
  assert.equal(a[0].refreshToken, null);
  assert.equal(a[0].expiresAt, null);
  await withFetch(() => Response.json(shopInfo), () => assert.rejects(shopify.form!.connect({ shop: "bakery", secret: "shpat_x", blog: "nope" }), /no blog called nope/));
});

test("connect with a Dev Dashboard app buys a day's token and refreshes it", async () => {
  let a: Awaited<ReturnType<NonNullable<typeof shopify.form>["connect"]>> = [];
  const seen = await withFetch((s) => (s.url.endsWith("/access_token") ? Response.json({ access_token: "day", expires_in: 86399 }) : Response.json(shopInfo)), async () => (a = await shopify.form!.connect({ shop: "bakery", client_id: "cid", secret: "csecret" })));
  assert.equal(seen[0].url, "https://bakery.myshopify.com/admin/oauth/access_token");
  assert.equal(seen[0].body, "grant_type=client_credentials&client_id=cid&client_secret=csecret");
  assert.equal(seen[1].headers["x-shopify-access-token"], "day");
  assert.equal(a[0].refreshToken, "csecret");
  assert.ok(a[0].expiresAt!.getTime() > Date.now() + 86000000);
  const s: Secret = { accessToken: "day", refreshToken: "csecret", expiresAt: a[0].expiresAt!, extra: a[0].extra! };
  assert.equal(shopify.refreshable!(s), true);
  assert.equal(shopify.refreshable!(secret), false);
  let next: unknown;
  await withFetch(() => Response.json({ access_token: "day2", expires_in: 86399 }), async () => (next = await shopify.refresh!(s)));
  assert.equal((next as { accessToken: string; refreshToken: string }).accessToken, "day2");
  assert.equal((next as { refreshToken: string }).refreshToken, "csecret");
  await withFetch(() => Response.json({ error: "invalid_client" }, { status: 400 }), () => assert.rejects(shopify.refresh!(s), (e) => e instanceof AuthError));
});

test("publish: articleCreate with title, HTML, tags, author, image; the link on the store's domain", async () => {
  const p = post("Hi\n\nthere", { title: " Rye ", tags: "bread, rye", summary: "Short" }, [pic]);
  assert.equal(shopify.check!(p), null);
  assert.match(shopify.check!(post("x")) ?? "", /title/);
  let out: unknown;
  const seen = await withFetch(() => Response.json({ data: { articleCreate: { article: { id: "gid://shopify/Article/9", handle: "rye", blog: { handle: "news" } }, userErrors: [] } } }), async () => (out = await shopify.publish(secret, "x", p)));
  const v = JSON.parse(seen[0].body).variables.article;
  assert.deepEqual(v, { title: "Rye", body: "<p>Hi</p>\n<p>there</p>", summary: "<p>Short</p>", tags: ["bread", "rye"], author: { name: "Bakery" }, isPublished: true, blogId: "gid://shopify/Blog/1", image: { url: pic.url, altText: "A loaf" } });
  assert.deepEqual(out, { id: "gid://shopify/Article/9", url: "https://bakery.com/blogs/news/rye" });
  await withFetch(() => Response.json({ data: { articleCreate: { article: null, userErrors: [{ field: ["title"], message: "Title can't be blank" }] } } }), () => assert.rejects(shopify.publish(secret, "x", p), (e) => e instanceof PostError && /blank/.test(e.message)));
  await withFetch(() => Response.json({ errors: [{ message: "Throttled", extensions: { code: "THROTTLED" } }] }), () => assert.rejects(shopify.publish(secret, "x", p), (e) => !(e instanceof PostError) && /Throttled/.test((e as Error).message)));
  await withFetch(() => Response.json({ errors: "Invalid API key or access token" }, { status: 401 }), () => assert.rejects(shopify.publish(secret, "x", p), (e) => e instanceof AuthError));
});

test("edit and delete", async () => {
  const seen = await withFetch(() => Response.json({ data: { articleUpdate: { article: { id: "a" }, userErrors: [] } } }), () => shopify.edit!(secret, "x", remote("gid://shopify/Article/9"), post("New", { title: "T", status: "draft", author: "Ann" })));
  const vars = JSON.parse(seen[0].body).variables;
  assert.equal(vars.id, "gid://shopify/Article/9");
  assert.deepEqual(vars.article, { title: "T", body: "<p>New</p>", summary: null, tags: [], author: { name: "Ann" }, isPublished: false });
  await assert.rejects(shopify.edit!(secret, "x", remote("9"), post("a", { title: "T" })), /didn't keep/);
  await withFetch(() => Response.json({ data: { articleDelete: { deletedArticleId: null, userErrors: [{ message: "Article not found" }] } } }), () => shopify.unpublish!(secret, "x", remote("gid://shopify/Article/9")));
  await withFetch(() => Response.json({ data: { articleDelete: { deletedArticleId: null, userErrors: [{ message: "Nope" }] } } }), () => assert.rejects(shopify.unpublish!(secret, "x", remote("gid://shopify/Article/9")), PostError));
});
