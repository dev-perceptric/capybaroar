// Hashnode, against a faked GraphQL API: connecting by blog address or to the first blog, the post input, checks,
// editing, removing, followers, and how GraphQL errors and the Pro-plan redirect map. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { hashnode, hostOf, postInput, tagsOf } from "../src/lib/providers/hashnode";
import { AuthError, NotFound, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

const MOVED = 301;
/** An error whose message contains this text. */
const FOLLOWERS = 12;
const has = (text: string) => (e: unknown) => e instanceof Error && e.message.includes(text);

type Seen = { url: string; headers: Record<string, string>; body: { query: string; variables: Record<string, unknown> } };

async function withFetch(answer: (s: Seen, i: number) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), headers: Object.fromEntries(new Headers(init.headers).entries()), body: JSON.parse(String(init.body)) };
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

const secret: Secret = { accessToken: "pat", refreshToken: null, expiresAt: null, extra: { publicationId: "pub1", host: "ana.hashnode.dev" } };
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old" });
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });
const me = { id: "u1", username: "ana", name: "Ana", profilePicture: "https://img/ana.png", followersCount: FOLLOWERS };
const pub = { id: "pub1", title: "Ana's Blog", url: "https://ana.hashnode.dev", favicon: null };
const gqlError = (code: string, message = "nope") => () => Response.json({ errors: [{ message, extensions: { code } }], data: null });

test("Hashnode: blog addresses become a host", () => {
  assert.equal(hostOf("https://Blog.Example.com/"), "blog.example.com");
  assert.equal(hostOf("ana.hashnode.dev"), "ana.hashnode.dev");
});

test("Hashnode: connecting finds the blog by address, with the token as the Authorization header", async () => {
  let accounts: unknown;
  const seen = await withFetch(() => Response.json({ data: { me, publication: pub } }), async () => (accounts = await hashnode.form!.connect({ token: " pat ", host: "https://ana.hashnode.dev/" })));
  assert.equal(seen[0].url, "https://gql.hashnode.com");
  assert.equal(seen[0].headers.authorization, "pat");
  assert.deepEqual(seen[0].body.variables, { host: "ana.hashnode.dev" });
  assert.deepEqual(accounts, [{ accountId: "pub1", name: "Ana's Blog", username: "ana", avatar: "https://img/ana.png", accessToken: "pat", extra: { publicationId: "pub1", host: "ana.hashnode.dev" } }]);
  await withFetch(() => Response.json({ data: { me, publication: null } }), () => assert.rejects(hashnode.form!.connect({ token: "pat", host: "nope.dev" }), has("No Hashnode blog at nope.dev")));
  await withFetch(gqlError("UNAUTHENTICATED"), () => assert.rejects(hashnode.form!.connect({ token: "bad", host: "a.dev" }), (e) => e instanceof PostError && e.message.includes("didn't accept")));
});

test("Hashnode: with no address, connecting takes the first blog", async () => {
  let accounts: { accountId: string }[] = [];
  const seen = await withFetch(() => Response.json({ data: { me: { ...me, publications: { edges: [{ node: pub }] } } } }), async () => (accounts = await hashnode.form!.connect({ token: "pat", host: "" })));
  assert.ok(String(seen[0].body.query).includes("publications(first: 1)"));
  assert.equal(accounts[0].accountId, "pub1");
  await withFetch(() => Response.json({ data: { me: { ...me, publications: { edges: [] } } } }), () => assert.rejects(hashnode.form!.connect({ token: "pat" }), has("no blog yet")));
});

test("Hashnode: a call without a Pro plan is redirected, which reads as a PostError", async () => {
  await withFetch(() => new Response(null, { status: MOVED, headers: { location: "https://hashnode.com/announcements/graphql-api" } }), () => assert.rejects(hashnode.publish(secret, "pub1", post("x", { title: "T" })), (e) => e instanceof PostError && e.message.includes("Pro plan")));
});

test("Hashnode: tags get slugs; the input carries title, subtitle, Markdown, original URL and cover", () => {
  assert.deepEqual(tagsOf("Web Dev, C# / .NET, web dev, ---"), [{ slug: "web-dev", name: "Web Dev" }, { slug: "c-net", name: "C# / .NET" }, { slug: "web-dev", name: "web dev" }]);
  assert.deepEqual(postInput(post("# Hi", { title: " T ", subtitle: "Sub", tags: "go", canonical_url: "https://me.dev/a", cover: "https://img/c.png" })), {
    title: "T",
    subtitle: "Sub",
    contentMarkdown: "# Hi",
    tags: [{ slug: "go", name: "go" }],
    originalArticleURL: "https://me.dev/a",
    coverImageOptions: { coverImageURL: "https://img/c.png" },
  });
});

test("Hashnode: checks the title, files, tags and links", () => {
  assert.equal(hashnode.check!(post("x")), "Hashnode posts need a title");
  assert.equal(hashnode.check!(post("x", { title: "T" }, [{ mime: "image/png" } as MediaFile])), "Hashnode takes a cover as a link, in Cover image link");
  assert.equal(hashnode.check!(post("x", { title: "T", tags: "a,b,c,d,e,f" })), "Hashnode takes 5 tags at most");
  assert.equal(hashnode.check!(post("x", { title: "T", cover: "c.png" })), "Cover image link must be an https:// link");
  assert.equal(hashnode.check!(post("x", { title: "T", tags: "a,b" })), null);
});

test("Hashnode: publishPost to the stored blog, then updatePost and removePost by id", async () => {
  let out: unknown;
  const seen = await withFetch((s) => {
    if (s.body.query.includes("publishPost")) return Response.json({ data: { publishPost: { post: { id: "p9", url: "https://ana.hashnode.dev/t" } } } });
    if (s.body.query.includes("updatePost")) return Response.json({ data: { updatePost: { post: { id: "p9" } } } });
    return Response.json({ data: { removePost: { post: { id: "p9" } } } });
  }, async () => {
    out = await hashnode.publish(secret, "pub1", post("Body", { title: "T" }));
    await hashnode.edit!(secret, "pub1", remote("p9"), post("New", { title: "New" }));
    await hashnode.unpublish!(secret, "pub1", remote("p9"));
  });
  assert.deepEqual(out, { id: "p9", url: "https://ana.hashnode.dev/t" });
  assert.deepEqual(seen[0].body.variables, { input: { title: "T", subtitle: null, contentMarkdown: "Body", tags: [], originalArticleURL: null, coverImageOptions: null, publicationId: "pub1" } });
  assert.deepEqual(seen[1].body.variables, { input: { id: "p9", title: "New", subtitle: null, contentMarkdown: "New", tags: [], originalArticleURL: null, coverImageOptions: null } });
  assert.deepEqual(seen[2].body.variables, { input: { id: "p9" } });
});

test("Hashnode: GraphQL error codes map to AuthError, PostError, NotFound or a retry", async () => {
  const run = () => hashnode.publish(secret, "pub1", post("x", { title: "T" }));
  await withFetch(gqlError("UNAUTHENTICATED"), () => assert.rejects(run(), AuthError));
  await withFetch(gqlError("BAD_USER_INPUT", "title too short"), () => assert.rejects(run(), (e) => e instanceof PostError && e.message.includes("title too short")));
  await withFetch(gqlError("NOT_FOUND"), () => assert.rejects(hashnode.unpublish!(secret, "pub1", remote("p9")), NotFound));
  await withFetch(gqlError("INTERNAL_SERVER_ERROR"), () => assert.rejects(run(), (e) => e instanceof Error && !(e instanceof PostError) && !(e instanceof AuthError)));
  await assert.rejects(hashnode.publish({ ...secret, extra: {} }, "pub1", post("x", { title: "T" })), AuthError);
});

test("Hashnode: followers are the account's", async () => {
  let n: number | null = null;
  await withFetch(() => Response.json({ data: { me } }), async () => (n = await hashnode.followers!(secret, "pub1")));
  assert.equal(n, FOLLOWERS);
});
