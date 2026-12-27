// YouTube through Post for Me: sign-in, uploads that never go out twice, and what falls back to YouTube Studio.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setPostForMeWait } from "../src/lib/providers/postforme";
import { youtube } from "../src/lib/providers/youtube";
import { AuthError, PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

const WS = "11111111-1111-4111-8111-111111111111";
const s: Secret = { accessToken: "postforme", refreshToken: null, expiresAt: null, extra: { pfm: "spc_1" } };
const vid: MediaFile = { url: "https://private.example.com/v", mime: "video/mp4", size: 3, name: "v", bytes: async () => Buffer.from("abc") };
const post = (settings: Record<string, string> = {}): Publishable => ({ text: "About it", media: [vid], settings: { title: "Hello", tags: "a, b", privacy: "unlisted", ...settings }, key: "target-1" });
const account = (o: object = {}) => ({ id: "spc_1", platform: "youtube", username: "Capy TV", user_id: "UC1", profile_photo_url: "https://i/x", access_token: "", status: "connected", external_id: WS, ...o });

type Sent = { url: URL; method: string; headers: Headers; body: unknown };
async function mock<T>(answers: Record<string, unknown | ((x: Sent) => unknown)>, run: () => Promise<T>) {
  const real = globalThis.fetch;
  const sent: Sent[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const x: Sent = { url: new URL(String(u)), method: init.method ?? "GET", headers: new Headers(init.headers), body: typeof init.body === "string" ? JSON.parse(init.body) : init.body };
    sent.push(x);
    const k = Object.keys(answers).find((a) => a.split(" ")[0] === x.method && `${x.url.host}${x.url.pathname}`.endsWith(a.split(" ")[1]));
    if (!k) throw new Error(`unexpected ${x.method} ${x.url}`);
    const a = answers[k];
    const r = typeof a === "function" ? (a as (x: Sent) => unknown)(x) : a;
    return r instanceof Response ? r : Response.json(r);
  }) as typeof fetch;
  try {
    const out = await run().then((v) => ({ v, e: null as unknown }), (e: unknown) => ({ v: null, e }));
    return { ...out, sent };
  } finally {
    globalThis.fetch = real;
  }
}
before(() => {
  process.env.POSTFORME_API_KEY = "test-key";
  setPostForMeWait(1000, 5); // long enough for a busy machine
});
after(() => {
  delete process.env.POSTFORME_API_KEY;
});

const oauth = youtube.oauth!;
const sign = { state: "s", redirect: "r", verifier: "v" };

test("sign-in opens Post for Me's address and carries the workspace", async () => {
  assert.equal(oauth.configured(), true);
  const { v, sent } = await mock({ "POST api.postforme.dev/v1/social-accounts/auth-url": { url: "https://accounts.google.com/x" } }, async () => oauth.authUrl({ ...sign, input: {}, owner: WS }));
  assert.deepEqual(v, { url: "https://accounts.google.com/x", keep: { pfm: WS } });
  assert.equal(sent[0].headers.get("authorization"), "Bearer test-key");
  assert.deepEqual(sent[0].body, { platform: "youtube", external_id: WS, permissions: ["posts", "feeds"] });
});

test("the return address gives the account, or says what went wrong", () => {
  const q = (x: string) => new URLSearchParams(x);
  assert.equal(oauth.codeFrom!(q("isSuccess=true&accountIds=spc_1")), "spc_1");
  assert.equal(oauth.codeFrom!(q("isSuccess=false&accountIds=")), null);
  assert.match(oauth.problem!(q("isSuccess=false&error=External+Id+already+exists+for+account+a")) ?? "", /another workspace/);
  assert.equal(oauth.problem!(q("isSuccess=true&accountIds=spc_1")), null);
});

test("only an account this workspace signed in is saved, and no Google token is", async () => {
  const get = { "GET api.postforme.dev/v1/social-accounts/spc_1": account({ access_token: "ya29" }) };
  const ok = await mock(get, () => oauth.exchange({ ...sign, code: "spc_1", input: { pfm: WS } }));
  assert.deepEqual(ok.v, [{ accountId: "UC1", name: "Capy TV", username: "Capy TV", avatar: "https://i/x", accessToken: "postforme", refreshToken: null, expiresAt: null, extra: { pfm: "spc_1" } }]);
  const other = await mock(get, () => oauth.exchange({ ...sign, code: "spc_1", input: { pfm: "another-workspace" } }));
  assert.ok(other.e instanceof PostError);
});

const RESULT = { id: "spr_1", social_account_id: "spc_1", success: true, platform_data: { id: "vid123", url: "https://www.youtube.com/watch?v=vid123" } };
const base = {
  "GET api.postforme.dev/v1/social-accounts/spc_1": account(),
  "POST /v1/media/create-upload-url": { upload_url: "https://up.example.com/put", media_url: "https://media.example.com/v.mp4" },
  "PUT up.example.com/put": {},
  "POST /v1/social-posts": { id: "sp_1", status: "processing" },
};

test("a video goes up with its settings and comes back with its address", async () => {
  let asks = 0;
  const { v, sent } = await mock({ ...base, "GET /v1/social-posts": { data: [] }, "GET /v1/social-post-results": () => ({ data: ++asks > 2 ? [RESULT] : [] }) }, () => youtube.publish(s, "UC1", post()));
  assert.deepEqual(v, { id: "vid123", url: "https://www.youtube.com/watch?v=vid123", note: null });
  const body = sent.find((x) => x.method === "POST" && x.url.pathname === "/v1/social-posts")!.body as { external_id: string; media: unknown; platform_configurations: { youtube: Record<string, unknown> } };
  assert.equal(body.external_id, "cb-target-1");
  assert.deepEqual(body.media, [{ url: "https://media.example.com/v.mp4" }]);
  assert.equal(body.platform_configurations.youtube.title, "Hello");
  assert.equal(body.platform_configurations.youtube.privacy_status, "unlisted");
  assert.deepEqual(body.platform_configurations.youtube.tags, ["a", "b"]);
  assert.equal(sent.find((x) => x.method === "PUT")!.headers.get("authorization"), null, "our key stays with Post for Me's API");
});

test("a retry picks up the upload that is already there", async () => {
  for (const status of ["processing", "processed"]) {
    const { v, sent } = await mock({ ...base, "GET /v1/social-posts": { data: [{ id: "sp_1", status }] }, "GET /v1/social-post-results": { data: [RESULT] } }, () => youtube.publish(s, "UC1", post()));
    assert.equal(v?.id, "vid123");
    assert.equal(sent.some((x) => x.method !== "GET"), false, "nothing is sent again");
  }
});

test("an upload that takes too long is tried again later, and a refused one stops", async () => {
  const slow = await mock({ ...base, "GET /v1/social-posts": { data: [] }, "GET /v1/social-post-results": { data: [] } }, () => youtube.publish(s, "UC1", post()));
  assert.ok(slow.e instanceof Error && !(slow.e instanceof PostError) && !(slow.e instanceof AuthError));
  const bad = (error: unknown) => mock({ ...base, "GET /v1/social-posts": { data: [] }, "GET /v1/social-post-results": { data: [{ ...RESULT, success: false, error }] } }, () => youtube.publish(s, "UC1", post()));
  assert.ok((await bad({ message: "Title is too rude" })).e instanceof PostError);
  assert.ok((await bad("invalid_grant")).e instanceof AuthError);
});

test("a failed upload is sent again when the person retries", async () => {
  let asks = 0;
  const { v, sent } = await mock({ ...base, "GET /v1/social-posts": { data: [{ id: "sp_0", status: "processed" }] }, "GET /v1/social-post-results": () => ({ data: [++asks === 1 ? { ...RESULT, success: false } : RESULT] }) }, () => youtube.publish(s, "UC1", post()));
  assert.equal(v?.id, "vid123");
  assert.equal(sent.filter((x) => x.method === "POST" && x.url.pathname === "/v1/social-posts").length, 1);
});

test("a lost sign-in asks to reconnect, and a refused key of ours doesn't", async () => {
  const gone = await mock({ "GET /v1/social-accounts/spc_1": account({ status: "disconnected" }) }, () => youtube.publish(s, "UC1", post()));
  assert.ok(gone.e instanceof AuthError);
  const key = await mock({ "GET /v1/social-accounts/spc_1": () => Response.json({ message: "bad key" }, { status: 401 }) }, () => youtube.publish(s, "UC1", post()));
  assert.ok(key.e instanceof Error && !(key.e instanceof AuthError));
});

test("results come from Post for Me", async () => {
  const { v } = await mock({ "GET /v1/social-account-feeds/spc_1": { data: [{ platform_post_id: "vid123", metrics: { views: 9, likes: 2, comments: 1, dislikes: 0 } }] } }, () => youtube.postStats!(s, "UC1", "vid123"));
  assert.deepEqual(v, { views: 9, likes: 2, comments: 1 });
});

test("comments use the account's own token when there is one, and say so when there isn't", async () => {
  const none = await mock({ "GET /v1/social-accounts/spc_1": account() }, () => youtube.inbox!.fetch(s, "UC1", { cursor: null, since: new Date(0) }));
  assert.ok(none.e instanceof PostError);
  assert.match(String(none.e), /YouTube Studio/);
  const some = await mock({ "GET /v1/social-accounts/spc_1": account({ access_token: "ya29", access_token_expires_at: new Date(Date.now() + 600000).toISOString() }), "GET www.googleapis.com/youtube/v3/commentThreads": { items: [] } }, () => youtube.inbox!.fetch(s, "UC1", { cursor: null, since: new Date(0) }));
  assert.deepEqual(some.v, { items: [], cursor: null });
  assert.equal(some.sent[1].headers.get("authorization"), "Bearer ya29");
});

test("disconnecting removes the account from Post for Me", async () => {
  const { sent } = await mock({ "DELETE /v1/social-accounts/spc_1": {} }, () => youtube.revoke!(s));
  assert.equal(sent.length, 1);
});

test("asking not to notify subscribers is said before it's scheduled", () => {
  assert.match(youtube.check!(post({ notify: "no" })) ?? "", /subscribers/);
  assert.equal(youtube.check!(post()), null);
});
