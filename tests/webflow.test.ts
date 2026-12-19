// Webflow CMS against a faked Data API: connect finds the blog collection and its fields, publish creates a live item,
// edit and delete. Run with: npx tsx --test tests/webflow.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { webflow, fieldsOf, pickCollection, slugOf } from "../src/lib/providers/webflow";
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

const secret: Secret = { accessToken: "tok", refreshToken: null, expiresAt: null, extra: { site: "s1", collection: "c1", body: "post-body", image: "main-image", summary: "post-summary", base: "https://example.com/blog" } };
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });
const pic: MediaFile = { url: "https://cdn.example/p.jpg", mime: "image/jpeg", size: 1000, name: "p.jpg", alt: "A loaf", bytes: async () => Buffer.from("") };
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old" });

test("slugs, fields and the blog collection", () => {
  assert.equal(slugOf("Crème brûlée, at home!"), "creme-brulee-at-home");
  assert.equal(slugOf("!!!"), "post");
  const f = fieldsOf([
    { slug: "name", type: "PlainText", isRequired: true },
    { slug: "slug", type: "PlainText", isRequired: true },
    { slug: "post-body", type: "RichText" },
    { slug: "thumbnail", type: "Image" },
    { slug: "main-image", type: "Image" },
    { slug: "post-summary", type: "PlainText" },
    { slug: "author", type: "Reference", displayName: "Author", isRequired: true },
  ]);
  assert.deepEqual(f, { body: "post-body", image: "main-image", summary: "post-summary", missing: ["Author"] });
  assert.equal(fieldsOf([{ slug: "name", type: "PlainText" }]), null);
  const list = [{ id: "a", displayName: "Team", slug: "team" }, { id: "b", displayName: "Blog Posts", slug: "post" }];
  assert.equal(pickCollection(list, "")?.id, "b");
  assert.equal(pickCollection(list, "team")?.id, "a");
  assert.equal(pickCollection(list, "nope"), null);
});

test("connect: reads the token's site, picks the blog and keeps its field slugs", async () => {
  let accounts: Awaited<ReturnType<NonNullable<typeof webflow.form>["connect"]>> = [];
  const seen = await withFetch((s) => {
    if (s.url.endsWith("/token/introspect")) return Response.json({ authorization: { authorizedTo: { siteIds: ["s1"] } } });
    if (s.url.endsWith("/sites/s1")) return Response.json({ id: "s1", displayName: "Bakery", shortName: "bakery", customDomains: [{ url: "www.bakery.com" }] });
    if (s.url.endsWith("/sites/s1/collections")) return Response.json({ collections: [{ id: "c1", displayName: "Blog Posts", slug: "post" }] });
    return Response.json({ id: "c1", slug: "post", fields: [{ slug: "name", type: "PlainText", isRequired: true }, { slug: "slug", type: "PlainText", isRequired: true }, { slug: "post-body", type: "RichText" }] });
  }, async () => (accounts = await webflow.form!.connect({ token: " tok ", collection: "" })));
  assert.equal(seen[0].headers.authorization, "Bearer tok");
  assert.deepEqual(accounts[0], { accountId: "s1:c1", name: "Bakery: Blog Posts", username: "www.bakery.com", accessToken: "tok", extra: { site: "s1", collection: "c1", body: "post-body", image: null, summary: null, base: "https://www.bakery.com/post" } });
  await withFetch(() => Response.json({}, { status: 401 }), () => assert.rejects(webflow.form!.connect({ token: "bad" }), /didn't accept that token/));
});

test("publish: a live item with the text as HTML, the picture, and a second slug when the first is taken", async () => {
  const p = post("Hello\n\nworld", { title: "Rye bread", summary: "Short" }, [pic]);
  assert.equal(webflow.check!(p), null);
  assert.match(webflow.check!(post("x")) ?? "", /title/);
  let out: unknown;
  const seen = await withFetch((_s, i) => (i === 0 ? Response.json({ message: "Validation Error: Unique value is already in database: 'slug'" }, { status: 400 }) : Response.json({ id: "it1", fieldData: { slug: "rye-bread-abcde" } }, { status: 202 })), async () => (out = await webflow.publish(secret, "s1:c1", p)));
  assert.equal(seen[0].url, "https://api.webflow.com/v2/collections/c1/items/live");
  const body = JSON.parse(seen[0].body);
  assert.deepEqual(body, { isArchived: false, isDraft: false, fieldData: { name: "Rye bread", "post-body": "<p>Hello</p>\n<p>world</p>", "post-summary": "Short", "main-image": { url: pic.url, alt: "A loaf" }, slug: "rye-bread" } });
  assert.match(JSON.parse(seen[1].body).fieldData.slug, /^rye-bread-[a-z0-9]+$/);
  assert.deepEqual(out, { id: "it1", url: "https://example.com/blog/rye-bread-abcde" });
  const draft = await withFetch(() => Response.json({ id: "it2", fieldData: { slug: "x" } }), () => webflow.publish(secret, "s1:c1", post("x", { title: "X", status: "draft" })));
  assert.equal(draft[0].url, "https://api.webflow.com/v2/collections/c1/items");
});

test("edit, delete and errors", async () => {
  const seen = await withFetch(() => Response.json({}), () => webflow.edit!(secret, "s1:c1", remote("it1"), post("New", { title: "T", summary: "" })));
  assert.equal(seen[0].method, "PATCH");
  assert.equal(seen[0].url, "https://api.webflow.com/v2/collections/c1/items/it1/live");
  assert.deepEqual(JSON.parse(seen[0].body), { fieldData: { name: "T", "post-body": "<p>New</p>", "post-summary": "" } });
  await withFetch(() => Response.json({}, { status: 401 }), () => assert.rejects(webflow.edit!(secret, "s1:c1", remote("it1"), post("a", { title: "T" })), (e) => e instanceof AuthError));
  await withFetch(() => Response.json({}, { status: 400 }), () => assert.rejects(webflow.edit!(secret, "s1:c1", remote("it1"), post("a", { title: "T" })), (e) => e instanceof PostError));
  // A draft was never live: the 404 on unpublishing is fine, the item is still deleted.
  const del = await withFetch((_s, i) => (i === 0 ? Response.json({}, { status: 404 }) : new Response(null, { status: 204 })), () => webflow.unpublish!(secret, "s1:c1", remote("it1")));
  assert.deepEqual(del.map((s) => `${s.method} ${s.url}`), ["DELETE https://api.webflow.com/v2/collections/c1/items/it1/live", "DELETE https://api.webflow.com/v2/collections/c1/items/it1"]);
});
