// Lens (v3 API), against a faked fetch: signing in as the account's manager (the wallet signature viem makes), files
// and metadata on Grove, posts and comments, a post that needs signless, deletes, and account names.
// Skipped until @noble/curves and @noble/hashes are installed. Run with: npx tsx --test tests/lens.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { AuthError, PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

const mod = await import("../src/lib/providers/lens").catch(() => null);
const skip = mod ? false : "@noble/curves and @noble/hashes aren't installed";

const PK = "4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318";
// The address viem gives for this key.
const MANAGER = "0x2c7536E3605D9C16a7a3D7b1898e529396a65c23";
const ACCOUNT = "0xAd2c0BEAdE60fb9f7ec5C87bDE8e4c126145F6E7";
const HASH = "0xabababababababababababababababababababababababababababababababab";
process.env.LENS_APP = "0x8A5Cc31180c37078e1EbA2A23c861Acf351a97cE";
process.env.LENS_MANAGER_KEY = PK;
process.env.LENS_ORIGIN = "https://app.test";

const secret: Secret = { accessToken: "manager", refreshToken: null, expiresAt: null, extra: {} };
const post = (text: string, over: Partial<Publishable> = {}): Publishable => ({ text, media: [], settings: {}, ...over });
const file = (name: string, mime: string, alt: string | null = null): MediaFile => ({ url: `https://files.test/${name}`, mime, size: name.length, name, alt, bytes: async () => Buffer.from(name) });

type Seen = { url: string; headers: Record<string, string>; body: string; query: string; vars: Record<string, unknown> };
/** Answers GraphQL by the operation it holds, Grove uploads with a lens:// uri. */
async function withLens(answers: Record<string, unknown>, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  const base: Record<string, unknown> = {
    challenge: { challenge: { id: "c1", text: "Sign in to Lens" } },
    authenticate: { authenticate: { __typename: "AuthenticationTokens", accessToken: "at" } },
    "post(request: $r) { ... on Post": { post: { id: "99", slug: "abc" } },
    ...answers,
  };
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const body = init.body instanceof Uint8Array ? Buffer.from(init.body).toString() : String(init.body ?? "");
    const parsed = String(u).includes("graphql") ? JSON.parse(body) : { query: "", variables: {} };
    seen.push({ url: String(u), headers: Object.fromEntries(new Headers(init.headers).entries()), body, query: parsed.query, vars: parsed.variables?.r ?? {} });
    if (!String(u).includes("graphql")) return Response.json({ uri: `lens://${seen.length}`, gateway_url: "https://g.test" });
    const key = Object.keys(base).find((k) => parsed.query.includes(k));
    return Response.json(key ? { data: base[key] } : { errors: [{ message: `unfaked: ${parsed.query}` }] });
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return seen;
}

test("the manager wallet: its address and sign-in signature match what viem makes", { skip }, () => {
  assert.equal(mod!.addressOf(PK), MANAGER);
  // viem's signMessage for this key.
  assert.equal(mod!.personalSign("hello lens\nline", PK), "0x4f95697cd3fac72f24a98d210d465912d394ee2f694817fa8637034b05e3ede71c9f4f5952fa64314f429a064536a36c4a1822e855ffaac1255dd55cab52ce3b1b");
});

test("account names: username, @, lens/, a hey.xyz link or an address", { skip }, () => {
  assert.deepEqual(mod!.accountRef("@Stani"), { username: { localName: "stani" } });
  assert.deepEqual(mod!.accountRef("lens/stani"), { username: { localName: "stani" } });
  assert.deepEqual(mod!.accountRef("https://hey.xyz/u/stani/posts"), { username: { localName: "stani" } });
  assert.deepEqual(mod!.accountRef(ACCOUNT), { address: ACCOUNT });
  assert.throws(() => mod!.accountRef("two words"), PostError);
});

test("metadata: text only, or the first file as the post with the rest attached", { skip }, () => {
  const text = mod!.metadata("hi", []) as { $schema: string; lens: Record<string, unknown> };
  assert.equal(text.$schema, "https://json-schemas.lens.dev/posts/text-only/3.0.0.json");
  assert.equal(text.lens.mainContentFocus, "TEXT_ONLY");
  assert.equal(text.lens.content, "hi");
  const img = mod!.metadata("", [{ uri: "lens://1", m: file("a.png", "image/png", "a loaf") }, { uri: "lens://2", m: file("b.mp4", "video/mp4") }]) as { $schema: string; lens: Record<string, unknown> };
  assert.equal(img.$schema, "https://json-schemas.lens.dev/posts/image/3.0.0.json");
  assert.deepEqual(img.lens.image, { item: "lens://1", type: "image/png", altTag: "a loaf" });
  assert.deepEqual(img.lens.attachments, [{ item: "lens://2", type: "video/mp4" }]);
  assert.equal("content" in img.lens, false);
  const vid = mod!.metadata("watch", [{ uri: "lens://3", m: file("c.mp4", "video/mp4") }]) as { lens: Record<string, unknown> };
  assert.equal(vid.lens.mainContentFocus, "VIDEO");
});

test("connect: finds the account, signs in as its manager and needs signless", { skip }, async () => {
  const account = { account: { address: ACCOUNT, username: { localName: "stani" }, metadata: { name: "Stani", picture: "https://p.test/a.png" } } };
  let out: unknown;
  const seen = await withLens({ "account(request": account, "query { me": { me: { isSignless: true } } }, async () => {
    out = await mod!.lens.form!.connect({ account: "stani" });
  });
  assert.deepEqual(out, [{ accountId: ACCOUNT, name: "Stani", username: "stani", avatar: "https://p.test/a.png", accessToken: "manager", extra: { username: "stani" } }]);
  const challenge = seen.find((s) => s.query.includes("challenge"))!;
  assert.deepEqual(challenge.vars, { accountManager: { app: process.env.LENS_APP, account: ACCOUNT, manager: MANAGER } });
  assert.equal(challenge.headers.origin, "https://app.test");
  const auth = seen.find((s) => s.query.includes("authenticate"))!;
  assert.deepEqual(auth.vars, { id: "c1", signature: mod!.personalSign("Sign in to Lens", PK) });
  assert.equal(seen.find((s) => s.query.includes("query { me"))!.headers.authorization, "Bearer at");
  await withLens({ "account(request": account, "query { me": { me: { isSignless: false } } }, () => assert.rejects(mod!.lens.form!.connect({ account: "stani" }), PostError));
});

test("connect: a wallet that isn't the account's manager is told the address to add", { skip }, async () => {
  const account = { account: { address: ACCOUNT } };
  await withLens({ "account(request": account, authenticate: { authenticate: { __typename: "ForbiddenError", reason: "not a manager" } } }, () =>
    assert.rejects(mod!.lens.form!.connect({ account: "stani" }), (e) => e instanceof AuthError && e.message.includes(MANAGER)),
  );
});

test("publish: files and metadata to Grove, the post as the manager, then its link once indexed", { skip }, async () => {
  let out: unknown;
  const seen = await withLens({ "mutation ($r: CreatePostRequest!)": { post: { __typename: "PostResponse", hash: HASH } } }, async () => {
    out = await mod!.lens.publish(secret, ACCOUNT, post("hello", { media: [file("a.png", "image/png")] }));
  });
  assert.deepEqual(out, { id: "99", url: "https://hey.xyz/posts/abc" });
  const groves = seen.filter((s) => s.url.startsWith("https://api.grove.storage/"));
  assert.deepEqual(groves.map((g) => g.headers["content-type"]), ["image/png", "application/json"]);
  assert.equal(groves[0].url, "https://api.grove.storage/?chain_id=232");
  const meta = JSON.parse(groves.at(-1)!.body);
  assert.equal(meta.lens.image.item, "lens://3");
  assert.equal(meta.lens.content, "hello");
  const create = seen.find((s) => s.query.includes("CreatePostRequest"))!;
  assert.deepEqual(create.vars, { contentUri: "lens://4" });
  assert.equal(create.headers.authorization, "Bearer at");
  assert.deepEqual(seen.at(-1)!.vars, { txHash: HASH });
});

test("publish: a thread part comments on the post before it; without signless it fails plainly", { skip }, async () => {
  const seen = await withLens({ "mutation ($r: CreatePostRequest!)": { post: { __typename: "PostResponse", hash: HASH } } }, () =>
    mod!.lens.publish(secret, ACCOUNT, post("2/2", { reply: { parent: "98", root: "98" } })),
  );
  assert.deepEqual(seen.find((s) => s.query.includes("CreatePostRequest"))!.vars, { contentUri: "lens://3", commentOn: { post: "98" } });
  await withLens({ "mutation ($r: CreatePostRequest!)": { post: { __typename: "SponsoredTransactionRequest", reason: "Signless disabled" } } }, () =>
    assert.rejects(mod!.lens.publish(secret, ACCOUNT, post("hi")), (e) => e instanceof PostError && e.message.includes("signless")),
  );
});

test("unpublish: deletes by post id, looking it up first when only the transaction was kept", { skip }, async () => {
  const seen = await withLens({ deletePost: { deletePost: { __typename: "DeletePostResponse", hash: HASH } } }, () =>
    mod!.lens.unpublish!(secret, ACCOUNT, { id: `tx:${HASH}`, url: null, at: null, media: 0, text: "" }),
  );
  assert.deepEqual(seen.find((s) => s.query.includes("deletePost"))!.vars, { post: "99" });
  await withLens({ deletePost: { deletePost: { __typename: "TransactionWillFail", reason: "Not the author" } } }, () =>
    assert.rejects(mod!.lens.unpublish!(secret, ACCOUNT, { id: "99", url: null, at: null, media: 0, text: "" }), PostError),
  );
});

test("followers from the account's graph stats", { skip }, async () => {
  const FOLLOWERS = 143371;
  let n: number | null = null;
  await withLens({ accountStats: { accountStats: { graphFollowStats: { followers: FOLLOWERS } } } }, async () => {
    n = await mod!.lens.followers!(secret, ACCOUNT);
  });
  assert.equal(n, FOLLOWERS);
});
