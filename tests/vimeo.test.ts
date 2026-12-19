// Vimeo against a faked fetch: sign-in, a tus upload with title, description and privacy, the empty video taken away
// when the upload fails, edit, delete and followers. Run with: npx tsx --test tests/vimeo.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { vimeo, vimeoProblem } from "../src/lib/providers/vimeo";
import { AuthError, NotFound, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

const OK = 200;
const CREATED = 201;
const NO_CONTENT = 204;
const BAD = 400;
const UNAUTHORIZED = 401;
const GONE = 404;
const DOWN = 500;
const FOLLOWERS = 12;
const LONG_TITLE = 129;
const FILE = "video-bytes";
const SMALL = 30;
const LARGE = 300;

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
const ok = (body: unknown, status = OK) => new Response(status === NO_CONTENT ? null : JSON.stringify(body), { status });
const fail = (status: number) => () => new Response(JSON.stringify({ error: "nope", developer_message: "dev", error_code: 1 }), { status });

const secret: Secret = { accessToken: "tok", refreshToken: null, expiresAt: null, extra: {} };
const video = (): MediaFile => ({ url: "https://x/v.mp4", mime: "video/mp4", size: FILE.length, name: "v.mp4", bytes: async () => Buffer.from(FILE) });
const post = (text: string, settings: Record<string, string> = { title: "Launch" }, media: MediaFile[] = [video()]): Publishable => ({ text, media, settings });
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 1, text: "old" });
const created = { uri: "/videos/555", link: "https://vimeo.com/555", upload: { upload_link: "https://upload.vimeo.com/tus/abc" } };

test("sign-in: the code is exchanged with the app's key; the token's user is the channel", async () => {
  process.env.VIMEO_CLIENT_ID = "cid";
  process.env.VIMEO_CLIENT_SECRET = "csec";
  let accounts: Awaited<ReturnType<NonNullable<typeof vimeo.oauth>["exchange"]>> = [];
  const seen = await withFetch(
    () => ok({ access_token: "at", token_type: "bearer", scope: "public", user: { uri: "/users/42", name: "Jo", link: "https://vimeo.com/jo", pictures: { sizes: [{ width: SMALL, link: "s" }, { width: LARGE, link: "big" }] } } }),
    async () => {
      accounts = await vimeo.oauth!.exchange({ code: "c", redirect: "https://app/cb", verifier: "v", input: {} });
    },
  );
  assert.equal(seen[0].url, "https://api.vimeo.com/oauth/access_token");
  assert.equal(seen[0].headers.authorization, `Basic ${Buffer.from("cid:csec").toString("base64")}`);
  assert.deepEqual(JSON.parse(String(seen[0].body)), { grant_type: "authorization_code", code: "c", redirect_uri: "https://app/cb" });
  assert.deepEqual(
    accounts.map((a) => [a.accountId, a.name, a.username, a.avatar, a.expiresAt]),
    [["42", "Jo", "jo", "big", null]],
  );
  const url = new URL(String(vimeo.oauth!.authUrl({ state: "st", redirect: "https://app/cb", verifier: "v", input: {} })));
  assert.equal(url.searchParams.get("scope"), "public private upload edit delete");
});

test("checks: one video and a title", () => {
  assert.equal(vimeoProblem(post("x", {}, [])), "Vimeo needs one video");
  assert.equal(vimeoProblem(post("x", {})), "Vimeo videos need a title");
  assert.equal(vimeoProblem(post("x", { title: "t".repeat(LONG_TITLE) })), "Vimeo titles are up to 128 characters");
  assert.equal(vimeoProblem(post("x")), null);
});

test("publish: makes the video with its details, then sends the file with tus", async () => {
  let out = { id: "", url: null as string | null | undefined };
  const seen = await withFetch(
    (s) => (s.method === "PATCH" ? new Response(null, { status: NO_CONTENT, headers: { "Upload-Offset": String(FILE.length) } }) : ok(created, CREATED)),
    async () => {
      out = await vimeo.publish(secret, "42", post("About it", { title: "Launch", privacy: "unlisted" }));
    },
  );
  assert.equal(seen[0].url, "https://api.vimeo.com/me/videos");
  assert.equal(seen[0].headers.accept, "application/vnd.vimeo.*+json;version=3.4");
  assert.deepEqual(JSON.parse(String(seen[0].body)), { upload: { approach: "tus", size: String(FILE.length) }, name: "Launch", description: "About it", privacy: { view: "unlisted" } });
  assert.equal(seen[1].url, created.upload.upload_link);
  assert.equal(seen[1].headers["tus-resumable"], "1.0.0");
  assert.equal(seen[1].headers["upload-offset"], "0");
  assert.equal(seen[1].headers["content-type"], "application/offset+octet-stream");
  assert.deepEqual(out, { id: "555", url: "https://vimeo.com/555" });
});

test("publish: a failed upload takes the empty video away and can be retried", async () => {
  const seen = await withFetch(
    (s) => ({ PATCH: () => new Response("boom", { status: DOWN }), DELETE: () => ok(null, NO_CONTENT) })[s.method]?.() ?? ok(created, CREATED),
    () => assert.rejects(vimeo.publish(secret, "42", post("x")), (e) => !(e instanceof PostError) && !(e instanceof AuthError)),
  );
  assert.deepEqual(
    seen.map((s) => s.method),
    ["POST", "PATCH", "DELETE"],
  );
  assert.equal(seen[2].url, "https://api.vimeo.com/videos/555");
  await withFetch(fail(UNAUTHORIZED), () => assert.rejects(vimeo.publish(secret, "42", post("x")), AuthError));
});

test("edit patches title, description and privacy; errors map", async () => {
  const seen = await withFetch(
    () => ok({ uri: "/videos/555" }),
    () => vimeo.edit!(secret, "42", remote("555"), post("New", { title: "New title", privacy: "nobody" })),
  );
  assert.equal(seen[0].method, "PATCH");
  assert.equal(seen[0].url, "https://api.vimeo.com/videos/555");
  assert.deepEqual(JSON.parse(String(seen[0].body)), { name: "New title", description: "New", privacy: { view: "nobody" } });
  await withFetch(fail(UNAUTHORIZED), () => assert.rejects(vimeo.edit!(secret, "42", remote("555"), post("x")), AuthError));
  await withFetch(fail(BAD), () => assert.rejects(vimeo.edit!(secret, "42", remote("555"), post("x")), PostError));
  await assert.rejects(vimeo.edit!(secret, "42", remote("555"), post("x", {})), PostError);
});

test("unpublish deletes the video, a gone one is NotFound; followers read the total", async () => {
  const seen = await withFetch(
    () => ok(null, NO_CONTENT),
    () => vimeo.unpublish!(secret, "42", remote("555")),
  );
  assert.equal(seen[0].method, "DELETE");
  await withFetch(fail(GONE), () => assert.rejects(vimeo.unpublish!(secret, "42", remote("555")), NotFound));
  await withFetch(
    () => ok({ metadata: { connections: { followers: { total: FOLLOWERS } } } }),
    async () => assert.equal(await vimeo.followers!(secret, "42"), FOLLOWERS),
  );
});
