// Tumblr against a faked fetch: sign-in gives one channel per blog, posts go up as NPF multipart, an edit keeps the
// files already on the post, and errors map to AuthError, PostError or NotFound. Run with: npx tsx --test tests/tumblr.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { tumblr, textBlocks, tagsOf, tumblrProblem } from "../src/lib/providers/tumblr";
import { AuthError, NotFound, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

const OK = 200;
const CREATED = 201;
const BAD = 400;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const GONE = 404;
const DOWN = 503;
const TTL = 2520;
const SIZE = 1000;
const TOO_BIG = 20_000_000;
const WORDS = 1000;
const BLOCK = 4096;
const TWO = 2;
const LINK_START = 5;
const LINK_END = 20;
const POST_ID = 7123;
const FOLLOWERS = 42;
// The daily limit message. Matches "Tumblr post: daily posting limit"; rejects "Tumblr post: nope".
// https://regex101.com/?regex=daily%20posting%20limit&testString=Tumblr%20post%3A%20daily%20posting%20limit
const DAILY = /daily posting limit/;

type Seen = { url: string; method: string; headers: Record<string, string>; body: RequestInit["body"] };
async function withFetch(answer: (s: Seen, i: number) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()), body: init.body };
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
const ok = (response: unknown, status = OK) => new Response(JSON.stringify({ meta: { status, msg: "OK" }, response }), { status });
const fail = (status: number, detail = "nope") => () => new Response(JSON.stringify({ meta: { status, msg: "Error" }, response: [], errors: [{ title: "Error", detail }] }), { status });

const secret: Secret = { accessToken: "tok", refreshToken: "ref", expiresAt: null, extra: { blog: "capy" } };
const file = (mime: string, over: Partial<MediaFile> = {}): MediaFile => ({ url: "https://x/f", mime, size: SIZE, name: "f", alt: null, bytes: async () => Buffer.from("data"), ...over });
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });
const remote = (id: string, over: Partial<Remote> = {}): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old", ...over });

test("sign-in: the code is exchanged, then one channel per blog", async () => {
  process.env.TUMBLR_CLIENT_ID = "cid";
  process.env.TUMBLR_CLIENT_SECRET = "csec";
  let accounts: Awaited<ReturnType<NonNullable<typeof tumblr.oauth>["exchange"]>> = [];
  const seen = await withFetch(
    (s) =>
      s.url.endsWith("/oauth2/token")
        ? new Response(JSON.stringify({ access_token: "at", expires_in: TTL, refresh_token: "rt", token_type: "bearer" }))
        : ok({ user: { name: "jo", blogs: [{ name: "capy", uuid: "t:abc", title: "Capy" }, { name: "side", title: "" }] } }),
    async () => {
      accounts = await tumblr.oauth!.exchange({ code: "c", redirect: "https://app/cb", verifier: "v", input: {} });
    },
  );
  const sent = new URLSearchParams(String(seen[0].body));
  assert.equal(sent.get("grant_type"), "authorization_code");
  assert.equal(sent.get("client_secret"), "csec");
  assert.equal(sent.get("redirect_uri"), "https://app/cb");
  assert.equal(seen[1].headers.authorization, "Bearer at");
  assert.deepEqual(
    accounts.map((a) => [a.accountId, a.name, a.username, a.refreshToken]),
    [
      ["t:abc", "Capy", "capy", "rt"],
      ["side.tumblr.com", "side", "side", "rt"],
    ],
  );
  assert.ok(accounts[0].expiresAt! > new Date());
  const url = new URL(String(tumblr.oauth!.authUrl({ state: "st", redirect: "https://app/cb", verifier: "v", input: {} })));
  assert.equal(url.searchParams.get("scope"), "basic write offline_access");
});

test("refresh: a refused refresh token means reconnect", async () => {
  await withFetch(fail(BAD, "invalid_grant"), () => assert.rejects(tumblr.refresh!(secret), AuthError));
  await withFetch(
    () => new Response(JSON.stringify({ access_token: "new", expires_in: TTL })),
    async () => {
      const r = await tumblr.refresh!(secret);
      assert.equal(r.accessToken, "new");
      assert.equal(r.refreshToken, "ref");
    },
  );
});

test("text becomes one block per paragraph, with links marked in code points", () => {
  const b = textBlocks("Hi 🦫 https://a.com/x.\n\nSecond\nline");
  assert.equal(b.length, TWO);
  assert.deepEqual(b[0].formatting, [{ start: LINK_START, end: LINK_END, type: "link", url: "https://a.com/x" }]);
  assert.equal(b[1].text, "Second\nline");
  const long = textBlocks(`${"word ".repeat(WORDS)}`);
  assert.ok(long.length === TWO && long.every((x) => Array.from(x.text).length <= BLOCK));
  assert.equal(tagsOf("#bread, baking,, "), "bread,baking");
});

test("checks: pictures and one video only", () => {
  assert.equal(tumblrProblem(post("")), "Tumblr posts need text or a file");
  assert.equal(tumblrProblem(post("x", {}, [file("video/mp4"), file("video/mp4")])), "Tumblr takes one video a post");
  assert.equal(tumblrProblem(post("x", {}, [file("application/pdf")])), "Tumblr takes pictures and videos");
  assert.equal(tumblrProblem(post("x", {}, [file("image/png", { size: TOO_BIG })])), "Tumblr pictures are up to 10 MB");
  assert.equal(tumblrProblem(post("x", {}, [file("image/png"), file("video/mp4")])), null);
});

test("publish: NPF in the json part, each file in the part its block names", async () => {
  let out = { id: "", url: null as string | null | undefined };
  const seen = await withFetch(
    () => ok({ id: POST_ID, id_string: String(POST_ID) }, CREATED),
    async () => {
      out = await tumblr.publish(secret, "t:abc", post("Hello", { title: "Big news", tags: "#a, b", state: "draft" }, [file("image/png", { alt: "a capybara" }), file("video/mp4")]));
    },
  );
  assert.equal(seen[0].url, "https://api.tumblr.com/v2/blog/t%3Aabc/posts");
  assert.equal(seen[0].method, "POST");
  const body = seen[0].body as FormData;
  const npf = JSON.parse(String(body.get("json")));
  assert.equal(npf.state, "draft");
  assert.equal(npf.tags, "a,b");
  assert.deepEqual(
    npf.content.map((b: { type: string }) => b.type),
    ["text", "image", "video", "text"],
  );
  assert.equal(npf.content[0].subtype, "heading1");
  assert.equal(npf.content[1].alt_text, "a capybara");
  assert.equal(npf.content[1].media[0].identifier, "file0");
  assert.equal(npf.content[2].media.identifier, "file1");
  assert.ok(body.get("file0") instanceof Blob && body.get("file1") instanceof Blob);
  assert.deepEqual(out, { id: "7123", url: "https://www.tumblr.com/capy/7123" });
});

test("publish: errors map to reconnect, no retry, and retry", async () => {
  await withFetch(fail(UNAUTHORIZED), () => assert.rejects(tumblr.publish(secret, "t:abc", post("x")), AuthError));
  await withFetch(fail(FORBIDDEN, "daily posting limit"), () => assert.rejects(tumblr.publish(secret, "t:abc", post("x")), (e) => e instanceof PostError && DAILY.test(e.message)));
  await withFetch(fail(DOWN), () => assert.rejects(tumblr.publish(secret, "t:abc", post("x")), (e) => !(e instanceof PostError) && !(e instanceof AuthError)));
});

test("edit: reads the post, keeps its files, and puts the new text, title, tags and schedule", async () => {
  const seen = await withFetch(
    (s, i) => (i === 0 ? ok({ content: [{ type: "text", text: "old" }, { type: "image", media: [{ url: "https://64.media.tumblr.com/a.png" }] }], publish_on: "2030-01-01T00:00:00Z" }) : ok({ id: "7123" })),
    () => tumblr.edit!(secret, "t:abc", remote("7123", { media: 1 }), post("New text", { title: "T", tags: "x" })),
  );
  assert.equal(seen[0].url, "https://api.tumblr.com/v2/blog/t%3Aabc/posts/7123?post_format=npf");
  assert.equal(seen[1].method, "PUT");
  const sent = JSON.parse(String(seen[1].body));
  assert.deepEqual(
    sent.content.map((b: { type: string; text?: string }) => b.text ?? b.type),
    ["T", "image", "New text"],
  );
  assert.equal(sent.state, "published");
  assert.equal(sent.tags, "x");
  assert.equal(sent.publish_on, "2030-01-01T00:00:00Z");
  await withFetch(fail(UNAUTHORIZED), () => assert.rejects(tumblr.edit!(secret, "t:abc", remote("7123"), post("x")), AuthError));
  await withFetch(fail(BAD), () => assert.rejects(tumblr.edit!(secret, "t:abc", remote("7123"), post("x")), PostError));
  await assert.rejects(tumblr.edit!(secret, "t:abc", remote("abc"), post("x")), PostError);
});

test("unpublish posts the id to post/delete; a gone post is NotFound; followers read total_users", async () => {
  const seen = await withFetch(
    () => ok([]),
    () => tumblr.unpublish!(secret, "t:abc", remote("7123")),
  );
  assert.equal(seen[0].url, "https://api.tumblr.com/v2/blog/t%3Aabc/post/delete");
  assert.equal(new URLSearchParams(String(seen[0].body)).get("id"), "7123");
  await withFetch(fail(GONE), () => assert.rejects(tumblr.unpublish!(secret, "t:abc", remote("7123")), NotFound));
  await withFetch(
    () => ok({ total_users: FOLLOWERS, users: [] }),
    async () => assert.equal(await tumblr.followers!(secret, "t:abc"), FOLLOWERS),
  );
});
