// Ghost, against a faked site: the signed token, connecting, publishing (with a feature picture and by email),
// editing with updated_at, deleting, members, and how errors map. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { ghost, ghostNet, postBody, siteOf, token } from "../src/lib/providers/ghost";
import { AuthError, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

// Calls go through the safe fetch in the app; here they go to the faked global fetch.
ghostNet.fetch = (u, init) => globalThis.fetch(u, init);

const [CREATED, NO_CONTENT, UNAUTHORIZED, NOT_FOUND, UNPROCESSABLE] = [201, 204, 401, 404, 422];
/** An error whose message contains this text. */
const has = (text: string) => (e: unknown) => e instanceof Error && e.message.includes(text);

type Seen = { url: string; method: string; headers: Record<string, string>; body: unknown };

async function withFetch(answer: (s: Seen, i: number) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()), body: typeof init.body === "string" ? JSON.parse(init.body) : init.body };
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

const KEY = "65ab12cd:0a1b2c3d4e5f";
const secret: Secret = { accessToken: KEY, refreshToken: null, expiresAt: null, extra: { site: "https://blog.example.com" } };
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old" });
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });
const pic: MediaFile = { url: "https://files/x.png", mime: "image/png", size: "png".length, name: "my photo.png", alt: "A loaf", bytes: async () => Buffer.from("png") };
/** A fixed clock, in ms and in seconds, and the members total the fake site reports. */
const [NOW_MS, NOW_S, MEMBERS] = [1_700_000_000_000, 1_700_000_000, 1234];
const TOKEN_SECONDS = 300;
const ID = "5b7ada404f87d200b5b1f9c8";
const ADMIN = "https://blog.example.com/ghost/api/admin";

test("Ghost: the token is HS256 over the key id and hex secret, for /admin/, for 5 minutes", () => {
  const t = token(KEY, NOW_MS);
  const [h, b, sig] = t.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(h, "base64url").toString()), { alg: "HS256", typ: "JWT", kid: "65ab12cd" });
  assert.deepEqual(JSON.parse(Buffer.from(b, "base64url").toString()), { iat: NOW_S, exp: NOW_S + TOKEN_SECONDS, aud: "/admin/" });
  assert.equal(sig, createHmac("sha256", Buffer.from("0a1b2c3d4e5f", "hex")).update(`${h}.${b}`).digest("base64url"));
  assert.throws(() => token("nocolon"), AuthError);
});

test("Ghost: site addresses are tidied to https, without the admin path", () => {
  assert.equal(siteOf("blog.example.com"), "https://blog.example.com");
  assert.equal(siteOf("https://example.com/blog/ghost/#/settings"), "https://example.com/blog");
  assert.throws(() => siteOf("http://example.com"), has("https"));
});

test("Ghost: connecting checks the key by reading posts and names the channel after the site", async () => {
  await assert.rejects(ghost.form!.connect({ site: "a.com", key: "nope" }), has("id:secret"));
  let accounts: Awaited<ReturnType<NonNullable<typeof ghost.form>["connect"]>> = [];
  const seen = await withFetch(
    (s) => Response.json(s.url.includes("/site/") ? { site: { title: "Bread Blog", icon: "https://blog.example.com/icon.png" } } : { posts: [] }),
    async () => (accounts = await ghost.form!.connect({ site: "https://blog.example.com/ghost/", key: ` ${KEY} ` })),
  );
  assert.equal(seen[0].url, `${ADMIN}/posts/?limit=1&fields=id`);
  // "Ghost " then a JWT's three base64url parts: "Ghost a.b.c" passes, "Bearer a.b" doesn't. https://regex101.com/?regex=%5EGhost%20%5B%5Cw-%5D%2B%5C.%5B%5Cw-%5D%2B%5C.%5B%5Cw-%5D%2B%24&testString=Ghost%20a.b.c
  assert.match(seen[0].headers.authorization, /^Ghost [\w-]+\.[\w-]+\.[\w-]+$/);
  assert.equal(seen[0].headers["accept-version"], "v5.0");
  assert.deepEqual(accounts, [{ accountId: "blog.example.com:65ab12cd", name: "Bread Blog", username: "blog.example.com", avatar: "https://blog.example.com/icon.png", accessToken: KEY, extra: { site: "https://blog.example.com" } }]);
  await withFetch(() => Response.json({ errors: [{ message: "Unknown Admin API Key" }] }, { status: UNAUTHORIZED }), () => assert.rejects(ghost.form!.connect({ site: "a.com", key: KEY }), (e) => e instanceof PostError && e.message.includes("didn't accept")));
  await withFetch(() => new Response("nope", { status: NOT_FOUND }), () => assert.rejects(ghost.form!.connect({ site: "a.com", key: KEY }), has("No Ghost Admin API")));
});

test("Ghost: a post needs a title, one picture at most, and a short excerpt", () => {
  assert.equal(ghost.check!(post("x")), "Ghost posts need a title");
  assert.equal(ghost.check!(post("x", { title: "T" }, [pic, pic])), "Ghost takes one picture, as the feature image");
  assert.equal(ghost.check!(post("x", { title: "T" }, [{ ...pic, mime: "video/mp4" }])), "Ghost takes pictures as the feature image only");
  assert.equal(ghost.check!(post("x", { title: "T", excerpt: "a".repeat(301) })), "Ghost excerpts are 300 characters at most");
  assert.equal(ghost.check!(post("x", { title: "T" }, [pic])), null);
});

test("Ghost: the post is HTML paragraphs with title, status, tags and excerpt", () => {
  assert.deepEqual(postBody(post("One\n\nTwo <b>", { title: " T ", status: "draft", tags: "bread, rye", excerpt: " short " })), {
    title: "T",
    html: "<p>One</p>\n<p>Two &lt;b&gt;</p>",
    status: "draft",
    tags: ["bread", "rye"],
    custom_excerpt: "short",
  });
  assert.equal(postBody(post("x", { status: "weird" })).status, "published");
});

test("Ghost: publishing uploads the picture, then posts with it as the feature image", async () => {
  let out: unknown;
  const seen = await withFetch(
    (s) => (s.url.includes("/images/upload/") ? Response.json({ images: [{ url: "https://blog.example.com/content/images/p.png" }] }) : Response.json({ posts: [{ id: ID, url: "https://blog.example.com/t/", updated_at: "x" }] }, { status: CREATED })),
    async () => (out = await ghost.publish(secret, "a", post("Hello", { title: "T" }, [pic]))),
  );
  assert.equal(seen[0].url, `${ADMIN}/images/upload/`);
  const fd = seen[0].body as FormData;
  assert.equal(fd.get("purpose"), "image");
  assert.equal((fd.get("file") as File).name, "my-photo.png");
  assert.equal(seen[1].url, `${ADMIN}/posts/?source=html`);
  assert.deepEqual(seen[1].body, { posts: [{ title: "T", html: "<p>Hello</p>", status: "published", tags: [], custom_excerpt: null, feature_image: "https://blog.example.com/content/images/p.png", feature_image_alt: "A loaf" }] });
  assert.deepEqual(out, { id: ID, url: "https://blog.example.com/t/", note: null });
});

test("Ghost: sending by email saves a draft, then publishes it with the newsletter", async () => {
  let out: unknown;
  const seen = await withFetch((s) => {
    if (s.url.includes("/newsletters/")) return Response.json({ newsletters: [{ slug: "weekly" }] });
    if (s.method === "POST") return Response.json({ posts: [{ id: ID, updated_at: "2026-01-01T00:00:00.000Z" }] });
    return Response.json({ posts: [{ id: ID, url: "https://blog.example.com/t/", updated_at: "y" }] });
  }, async () => (out = await ghost.publish(secret, "a", post("Hi", { title: "T", email: "status:-free" }))));
  assert.equal(seen[0].url, `${ADMIN}/newsletters/?filter=status%3Aactive&limit=all`);
  assert.equal((seen[1].body as { posts: { status: string }[] }).posts[0].status, "draft");
  assert.equal(seen[2].method, "PUT");
  assert.equal(seen[2].url, `${ADMIN}/posts/${ID}/?source=html&newsletter=weekly&email_segment=status%3A-free`);
  assert.deepEqual(seen[2].body, { posts: [{ status: "published", updated_at: "2026-01-01T00:00:00.000Z" }] });
  assert.deepEqual(out, { id: ID, url: "https://blog.example.com/t/" });
});

test("Ghost: when publishing the draft fails, the draft is removed and the error stays", async () => {
  const seen = await withFetch((s) => {
    if (s.url.includes("/newsletters/")) return Response.json({ newsletters: [{ slug: "weekly" }] });
    if (s.method === "POST") return Response.json({ posts: [{ id: ID, updated_at: "u" }] });
    if (s.method === "PUT") return Response.json({ errors: [{ message: "Validation error" }] }, { status: UNPROCESSABLE });
    return new Response(null, { status: NO_CONTENT });
  }, () => assert.rejects(ghost.publish(secret, "a", post("Hi", { title: "T", email: "all" })), PostError));
  assert.equal(seen[3].method, "DELETE");
  assert.equal(seen[3].url, `${ADMIN}/posts/${ID}/`);
});

test("Ghost: with no active newsletter the post still goes out, with a note", async () => {
  let out: { note?: string | null } = {};
  await withFetch((s) => (s.url.includes("/newsletters/") ? Response.json({ newsletters: [] }) : Response.json({ posts: [{ id: ID, updated_at: "u" }] })), async () => (out = await ghost.publish(secret, "a", post("Hi", { title: "T", email: "all" }))));
  assert.ok(String(out.note ?? "").includes("no active newsletter"));
});

test("Ghost: editing reads updated_at, then PUTs the post; a draft never emails", async () => {
  const seen = await withFetch((s) => Response.json({ posts: [{ id: ID, updated_at: s.method === "GET" ? "2026-02-02T00:00:00.000Z" : "z" }] }), () => ghost.edit!(secret, "a", remote(ID), post("New", { title: "New title", tags: "rye" })));
  assert.equal(seen[0].url, `${ADMIN}/posts/${ID}/?fields=id,updated_at`);
  assert.equal(seen[1].url, `${ADMIN}/posts/${ID}/?source=html`);
  assert.deepEqual(seen[1].body, { posts: [{ title: "New title", html: "<p>New</p>", status: "published", tags: ["rye"], custom_excerpt: null, updated_at: "2026-02-02T00:00:00.000Z" }] });
  await assert.rejects(ghost.edit!(secret, "a", remote(ID), post("x")), has("need a title"));
  await assert.rejects(ghost.edit!(secret, "a", remote("42"), post("x", { title: "T" })), has("didn't keep"));
  await withFetch(() => Response.json({ errors: [{ message: "Invalid token" }] }, { status: UNAUTHORIZED }), () => assert.rejects(ghost.edit!(secret, "a", remote(ID), post("x", { title: "T" })), AuthError));
});

test("Ghost: unpublish deletes the post, and followers are the members total", async () => {
  const seen = await withFetch((s) => (s.method === "DELETE" ? new Response(null, { status: NO_CONTENT }) : Response.json({ members: [], meta: { pagination: { total: MEMBERS } } })), async () => {
    await ghost.unpublish!(secret, "a", remote(ID));
    assert.equal(await ghost.followers!(secret, "a"), MEMBERS);
  });
  assert.equal(seen[0].method, "DELETE");
  assert.equal(seen[0].url, `${ADMIN}/posts/${ID}/`);
  assert.equal(seen[1].url, `${ADMIN}/members/?limit=1&fields=id`);
});
