// DEV (dev.to), against a faked Forem API: connecting, the article body, checks, editing, unpublishing as a draft,
// and how errors map. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { articleBody, devto, tagsOf } from "../src/lib/providers/devto";
import { AuthError, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

const [CREATED, UNAUTHORIZED, UNPROCESSABLE] = [201, 401, 422];
/** An error whose message contains this text. */
const [USER, ARTICLE] = ["7", "99"];
const has = (text: string) => (e: unknown) => e instanceof Error && e.message.includes(text);

type Seen = { url: string; method: string; headers: Record<string, string>; body: unknown };

async function withFetch(answer: (s: Seen, i: number) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()), body: init.body ? JSON.parse(String(init.body)) : null };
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

const secret: Secret = { accessToken: "key", refreshToken: null, expiresAt: null, extra: {} };
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old" });
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });

test("DEV: connecting reads the account with the api-key header", async () => {
  let accounts: unknown;
  const seen = await withFetch(() => Response.json({ id: Number(USER), username: "ana", name: "Ana", profile_image: "https://img/a.png" }), async () => (accounts = await devto.form!.connect({ key: " k1 " })));
  assert.equal(seen[0].url, "https://dev.to/api/users/me");
  assert.equal(seen[0].headers["api-key"], "k1");
  assert.equal(seen[0].headers.accept, "application/vnd.forem.api-v1+json");
  assert.deepEqual(accounts, [{ accountId: USER, name: "Ana", username: "ana", avatar: "https://img/a.png", accessToken: "k1", extra: {} }]);
  await withFetch(() => Response.json({ error: "unauthorized", status: 401 }, { status: UNAUTHORIZED }), () => assert.rejects(devto.form!.connect({ key: "bad" }), (e) => e instanceof PostError && e.message.includes("didn't accept")));
  await assert.rejects(devto.form!.connect({ key: "" }), has("Enter"));
});

test("DEV: tags are lowercase letters and digits; the article carries every setting", () => {
  assert.deepEqual(tagsOf("Web Dev, c++, , webdev, JS"), ["webdev", "c", "js"]);
  assert.deepEqual(articleBody(post("# Hi", { title: " T ", status: "draft", tags: "React, Node", description: "d", canonical_url: "https://me.dev/a", series: "S", cover: "https://img/c.png" })), {
    article: { title: "T", body_markdown: "# Hi", published: false, tags: "react,node", description: "d", canonical_url: "https://me.dev/a", series: "S", main_image: "https://img/c.png" },
  });
  assert.equal(articleBody(post("x", { title: "T" })).article.published, true);
});

test("DEV: checks the title, files, tags and links", () => {
  const pic = { mime: "image/png" } as MediaFile;
  assert.equal(devto.check!(post("x")), "DEV posts need a title");
  assert.equal(devto.check!(post("x", { title: "T" }, [pic])), "DEV takes a cover as a link, in Cover image link");
  assert.equal(devto.check!(post("x", { title: "T", tags: "a,b,c,d,e" })), "DEV takes 4 tags at most");
  assert.equal(devto.check!(post("x", { title: "T", cover: "img.png" })), "Cover image link must be an https:// link");
  assert.equal(devto.check!(post("x", { title: "T", canonical_url: "http://a.com" })), "Original URL must be an https:// link");
  assert.equal(devto.check!(post("x", { title: "T", tags: "a,b,c,d" })), null);
});

test("DEV: publishing POSTs the article and keeps its id and link", async () => {
  let out: unknown;
  const seen = await withFetch(() => Response.json({ id: Number(ARTICLE), url: "https://dev.to/ana/t-1" }, { status: CREATED }), async () => (out = await devto.publish(secret, "7", post("Body", { title: "T" }))));
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].url, "https://dev.to/api/articles");
  assert.equal((seen[0].body as { article: { published: boolean } }).article.published, true);
  assert.deepEqual(out, { id: ARTICLE, url: "https://dev.to/ana/t-1" });
  await withFetch(() => Response.json({ error: "Title can't be blank", status: 422 }, { status: UNPROCESSABLE }), () => assert.rejects(devto.publish(secret, "7", post("x", { title: "T" })), (e) => e instanceof PostError && e.message.includes("blank")));
});

test("DEV: editing PUTs the whole article; unpublishing turns it into a draft, with a note", async () => {
  let note: unknown;
  const seen = await withFetch(() => Response.json({ id: Number(ARTICLE) }), async () => {
    await devto.edit!(secret, "7", remote(ARTICLE), post("New", { title: "New", tags: "go" }));
    note = await devto.unpublish!(secret, "7", remote(ARTICLE));
  });
  assert.equal(seen[0].method, "PUT");
  assert.equal(seen[0].url, `https://dev.to/api/articles/${ARTICLE}`);
  assert.deepEqual(seen[0].body, { article: { title: "New", body_markdown: "New", published: true, tags: "go", description: "", canonical_url: null, series: null, main_image: null } });
  assert.deepEqual(seen[1].body, { article: { published: false } });
  assert.ok(String((note as { note: string }).note).includes("unpublished draft"));
  await assert.rejects(devto.edit!(secret, "7", remote("abc"), post("x", { title: "T" })), has("didn't keep"));
  await withFetch(() => Response.json({ error: "unauthorized" }, { status: UNAUTHORIZED }), () => assert.rejects(devto.edit!(secret, "7", remote(ARTICLE), post("x", { title: "T" })), AuthError));
});
