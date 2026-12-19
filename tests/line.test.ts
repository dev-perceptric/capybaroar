// LINE against a faked Messaging API (global fetch): connecting with a channel access token, the rules for a
// broadcast, the broadcast request, LINE's answers (409 already sent, 429 monthly limit, 401) and followers.
// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { line, lineProblem, lineMessages, retryKey, insightDate } from "../src/lib/providers/line";
import { AuthError, PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

const MB = 1024 * 1024;
const secret: Secret = { accessToken: "tok", refreshToken: null, expiresAt: null, extra: {} };
const pic = (name: string, size = 1000, mime = "image/jpeg"): MediaFile => ({ url: `https://cdn.test/${name}?sig=1`, mime, size, name, bytes: async () => Buffer.alloc(0) });
const video = (name: string, size = 1000, mime = "video/mp4"): MediaFile => ({ url: `https://cdn.test/${name}`, mime, size, name, bytes: async () => Buffer.alloc(0) });
const post = (text: string, media: MediaFile[] = [], over: Partial<Publishable> = {}): Publishable => ({ text, media, settings: {}, ...over });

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
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => () => new Response(JSON.stringify(body), { status, headers });

test("connect: the token is checked with the bot's info, which names the account", async () => {
  let accounts: Awaited<ReturnType<NonNullable<typeof line.form>["connect"]>> = [];
  const seen = await withFetch(json({ userId: "Ub1", basicId: "@abc123", displayName: "Capy Cafe", pictureUrl: "https://profile.line-scdn.net/p" }), async () => {
    accounts = await line.form!.connect({ token: "  tok-1  " });
  });
  assert.equal(seen[0].url, "https://api.line.me/v2/bot/info");
  assert.equal(seen[0].headers.authorization, "Bearer tok-1");
  assert.deepEqual(
    { id: accounts[0].accountId, name: accounts[0].name, username: accounts[0].username, avatar: accounts[0].avatar, token: accounts[0].accessToken },
    { id: "Ub1", name: "Capy Cafe", username: "@abc123", avatar: "https://profile.line-scdn.net/p", token: "tok-1" },
  );
});

test("connect: a bad token is a plain message, an empty one isn't sent", async () => {
  await withFetch(json({ message: "Authentication failed" }, 401), () => assert.rejects(line.form!.connect({ token: "bad" }), (e) => e instanceof PostError && /didn't accept/.test(e.message)));
  const none = await withFetch(json({}), () => assert.rejects(line.form!.connect({ token: " " }), PostError));
  assert.equal(none.length, 0);
});

test("rules: text, how many messages, picture and video types and sizes, video covers", () => {
  assert.equal(lineProblem(post("hi")), null);
  assert.equal(lineProblem(post("hi", [pic("a.jpg"), pic("b.png", 1000, "image/png"), pic("c.jpg"), pic("d.jpg")])), null);
  assert.match(lineProblem(post("x".repeat(5001)))!, /5000/);
  assert.match(lineProblem(post(" "))!, /need text or media/);
  assert.match(lineProblem(post("hi", [pic("a"), pic("b"), pic("c"), pic("d"), pic("e")]))!, /4 files with text/);
  assert.equal(lineProblem(post("", [pic("a"), pic("b"), pic("c"), pic("d"), pic("e")])), null);
  assert.match(lineProblem(post("", [pic("a.gif", 10, "image/gif")]))!, /JPEG or PNG/);
  assert.match(lineProblem(post("", [pic("a.jpg", 2 * MB)]))!, /1 MB or less/);
  assert.match(lineProblem(post("", [pic("a.jpg", 11 * MB)]))!, /10 MB/);
  assert.match(lineProblem(post("", [video("v.mp4")]))!, /cover/);
  assert.match(lineProblem(post("", [video("v.mov", 10, "video/quicktime")], { cover: pic("c.jpg") }))!, /MP4/);
  assert.match(lineProblem(post("", [video("v.mp4", 201 * MB)], { cover: pic("c.jpg") }))!, /200 MB/);
  assert.match(lineProblem(post("", [video("v.mp4")], { cover: pic("c.jpg", 2 * MB) }))!, /cover must be 1 MB/);
  assert.equal(lineProblem(post("", [video("v.mp4")], { cover: pic("c.jpg") })), null);
  assert.equal(line.check!(post("hi")), null);
});

test("messages: the text first, then pictures (their own preview) and videos (the cover as preview)", () => {
  assert.deepEqual(lineMessages(post("Hello", [pic("a.jpg"), video("v.mp4")], { cover: pic("c.jpg") })), [
    { type: "text", text: "Hello" },
    { type: "image", originalContentUrl: "https://cdn.test/a.jpg?sig=1", previewImageUrl: "https://cdn.test/a.jpg?sig=1" },
    { type: "video", originalContentUrl: "https://cdn.test/v.mp4", previewImageUrl: "https://cdn.test/c.jpg?sig=1" },
  ]);
  assert.throws(() => lineMessages(post("", [{ ...pic("a.jpg"), url: "http://cdn.test/a.jpg" }])), (e) => e instanceof PostError && /https/.test(e.message));
});

test("broadcast: the request, a retry key that holds across tries, and the request id as the post's id", async () => {
  let out: Awaited<ReturnType<typeof line.publish>> | null = null;
  const seen = await withFetch(json({}, 200, { "x-line-request-id": "req-1" }), async () => {
    out = await line.publish(secret, "Ub1", post("Hello", [pic("a.jpg")], { settings: { notify: "off" } }));
  });
  assert.equal(seen[0].url, "https://api.line.me/v2/bot/message/broadcast");
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].headers.authorization, "Bearer tok");
  assert.match(seen[0].headers["x-line-retry-key"], /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  const body = JSON.parse(seen[0].body);
  assert.equal(body.notificationDisabled, true);
  assert.equal(body.messages.length, 2);
  assert.deepEqual(out, { id: "req-1", url: null });
  // A retry links the same file afresh (a new signature): the key stays the same.
  const again = post("Hello", [{ ...pic("a.jpg"), url: "https://cdn.test/a.jpg?sig=2" }], { settings: { notify: "off" } });
  assert.equal(retryKey("Ub1", again), seen[0].headers["x-line-retry-key"]);
  assert.notEqual(retryKey("Ub1", post("Hello!")), retryKey("Ub1", post("Hello")));
  assert.notEqual(retryKey("Ub2", post("Hello")), retryKey("Ub1", post("Hello")));
});

test("broadcast: already accepted (409) counts as sent; LINE's refusals map to reconnect, fix or retry", async () => {
  let out: Awaited<ReturnType<typeof line.publish>> | null = null;
  await withFetch(json({ message: "The retry key is already accepted" }, 409, { "x-line-accepted-request-id": "req-0" }), async () => {
    out = await line.publish(secret, "Ub1", post("Hello"));
  });
  assert.equal(out!.id, "req-0");
  assert.match(out!.note ?? "", /already sent/);
  await withFetch(json({ message: "Authentication failed" }, 401), () => assert.rejects(line.publish(secret, "Ub1", post("Hello")), AuthError));
  await withFetch(json({ message: "You have reached your monthly limit." }, 429), () => assert.rejects(line.publish(secret, "Ub1", post("Hello")), (e) => e instanceof PostError && /messages for the month/.test(e.message)));
  await withFetch(json({ message: "Too many requests" }, 429), () => assert.rejects(line.publish(secret, "Ub1", post("Hello")), (e) => !(e instanceof PostError) && !(e instanceof AuthError)));
  await withFetch(json({ message: "The request body has 1 error(s)", details: [{ message: "must be https", property: "messages[1].originalContentUrl" }] }, 400), () =>
    assert.rejects(line.publish(secret, "Ub1", post("Hello")), (e) => e instanceof PostError && /messages\[1\]\.originalContentUrl must be https/.test(e.message)),
  );
  const none = await withFetch(json({}), () => assert.rejects(line.publish(secret, "Ub1", post(" ")), PostError));
  assert.equal(none.length, 0);
});

test("no delete or edit: LINE can't take a broadcast back", () => {
  assert.equal(line.unpublish, undefined);
  assert.equal(line.edit, undefined);
  assert.equal(line.refreshable!(secret), false);
});

test("followers: yesterday's count in Japan, less blocks; not ready or not offered is null", async () => {
  let n: number | null = null;
  const seen = await withFetch(json({ status: "ready", followers: 1200, targetedReaches: 900, blocks: 200 }), async () => {
    n = await line.followers!(secret, "Ub1");
  });
  assert.match(seen[0].url, /^https:\/\/api\.line\.me\/v2\/bot\/insight\/followers\?date=\d{8}$/);
  assert.equal(n, 1000);
  await withFetch(json({ status: "unready", followers: null, targetedReaches: null, blocks: null }), async () => {
    n = await line.followers!(secret, "Ub1");
  });
  assert.equal(n, null);
  await withFetch(json({ message: "Not available" }, 403), async () => {
    n = await line.followers!(secret, "Ub1");
  });
  assert.equal(n, null);
  await withFetch(json({ message: "Authentication failed" }, 401), () => assert.rejects(line.followers!(secret, "Ub1"), AuthError));
  // 2026-12-19 03:00 UTC is 12:00 in Japan: yesterday there is the 18th. 16:00 UTC is already the 20th in Japan.
  assert.equal(insightDate(new Date("2026-12-19T03:00:00Z")), "20261218");
  assert.equal(insightDate(new Date("2026-12-19T16:00:00Z")), "20261219");
});
