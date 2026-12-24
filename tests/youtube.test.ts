// YouTube's extras: tag and caption rules, thumbnails, playlists and captions after an upload, and a new thumbnail on
// a published video. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { captionCues, captionsProblem, tagsLength, tagsProblem } from "../src/lib/youtubeRules";
import { playlists, thumbnail, videoResource, youtube } from "../src/lib/providers/youtube";
import { AuthError, PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

const secret: Secret = { accessToken: "tok", refreshToken: null, expiresAt: null, extra: {} };
const file = (mime: string, bytes: Buffer = Buffer.alloc(10)): MediaFile => ({ url: "https://cdn.example.com/a", mime, size: bytes.length, name: "a", bytes: async () => bytes });
const vid = file("video/mp4");
const SRT = "1\n00:00:01,000 --> 00:00:02,500\nHello\n\n2\n00:00:03,000 --> 00:00:04,000\nWorld\n";
const post = (settings: Record<string, string>, cover: MediaFile | null = null): Publishable => ({ text: "d", media: [vid], settings: { title: "T", ...settings }, cover });

type Sent = { url: URL; method: string; init: RequestInit };
async function withFetch(answer: (s: Sent) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const sent: Sent[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: new URL(String(u)), method: init.method ?? "GET", init };
    sent.push(s);
    return answer(s);
  }) as typeof fetch;
  try {
    return { out: await run(), sent };
  } finally {
    globalThis.fetch = real;
  }
}
/** YouTube with one playlist, answering an upload and everything after it. */
const upload = (extra: (s: Sent) => Response | null = () => null) => (s: Sent) =>
  extra(s) ??
  (s.url.pathname.endsWith("/playlists")
    ? Response.json({ items: [{ id: "PLabcdefghijk", snippet: { title: "Recipes" } }] })
    : s.method === "PUT"
      ? Response.json({ id: "v1" })
      : s.url.pathname.endsWith("/videos")
        ? new Response(null, { status: 200, headers: { location: "https://upload.example.com/s" } })
        : Response.json({}));
const to = (sent: Sent[], end: string) => sent.filter((s) => s.url.pathname.endsWith(end));

test("tags are counted the way YouTube counts them", () => {
  assert.equal(tagsLength(""), 0);
  assert.equal(tagsLength("a, b"), 3);
  assert.equal(tagsLength("sour dough"), 12);
  assert.equal(tagsLength(" sour dough ,, rye "), 16);
  const five = Array(5).fill("x".repeat(99));
  assert.equal(tagsLength(five.join(",")), 499);
  assert.equal(tagsProblem(five.join(",")), null);
  assert.match(tagsProblem([...five, "y"].join(",")) ?? "", /500/);
  assert.match(tagsProblem("x".repeat(101)) ?? "", /100/);
});

test("captions need times, and a language to post them in", () => {
  assert.equal(captionCues(SRT), 2);
  assert.equal(captionCues("WEBVTT\n\n00:01.000 --> 00:02.000 align:start\nHi"), 1);
  assert.equal(captionCues("1\r\n00:00:01,000 --> 00:00:02,500\r\nHello\r\n"), 1);
  assert.match(captionsProblem("just words") ?? "", /SRT or VTT/);
  assert.match(captionsProblem(SRT + "x".repeat(100_000)) ?? "", /100,000/);
  assert.match(youtube.check!(post({ captions: SRT })) ?? "", /language/);
  assert.equal(youtube.check!(post({ captions: SRT, language: "en" })), null);
});

test("a post is stopped before it goes out when its tags or thumbnail can't work", () => {
  assert.match(youtube.check!(post({ tags: Array(6).fill("x".repeat(99)).join(",") })) ?? "", /500/);
  assert.match(youtube.check!(post({}, vid)) ?? "", /picture/);
  assert.equal(youtube.check!(post({}, file("image/webp"))), null);
});

test("language, license and embedding go in the video; left out, YouTube's own defaults stand", () => {
  const r = videoResource(post({ language: "fr", license: "creativeCommon", embed: "no" }));
  assert.equal((r.snippet as Record<string, unknown>).defaultAudioLanguage, "fr");
  assert.deepEqual([(r.status as Record<string, unknown>).license, (r.status as Record<string, unknown>).embeddable], ["creativeCommon", false]);
  const plain = videoResource(post({}));
  assert.ok(!("defaultAudioLanguage" in plain.snippet) && !("license" in plain.status) && !("embeddable" in plain.status));
});

test("a thumbnail YouTube won't take becomes a JPEG under 2 MB; a small JPEG goes as it is", async () => {
  const small = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#888888" } }).jpeg().toBuffer();
  assert.equal((await thumbnail(file("image/jpeg", small))).bytes, small);
  const noise = await sharp({ create: { width: 2400, height: 1350, channels: 3, background: "#888888", noise: { type: "gaussian", mean: 128, sigma: 60 } } }).png().toBuffer();
  assert.ok(noise.length > 2 * 1024 * 1024);
  const made = await thumbnail(file("image/png", noise));
  assert.equal(made.mime, "image/jpeg");
  assert.ok(made.bytes.length <= 2 * 1024 * 1024, `${made.bytes.length}`);
  assert.equal((await sharp(made.bytes).metadata()).width, 1920);
  assert.equal((await thumbnail(file("image/webp", await sharp(small).webp().toBuffer()))).mime, "image/jpeg");
});

test("after the upload: the playlist (by name or id) and the captions", async () => {
  const { out, sent } = await withFetch(upload(), () => youtube.publish(secret, "UC1", post({ playlist: " recipes ", captions: SRT, language: "en" })));
  assert.equal((out as { note: string | null }).note, null);
  assert.deepEqual(JSON.parse(String(to(sent, "/playlistItems")[0].init.body)), { snippet: { playlistId: "PLabcdefghijk", resourceId: { kind: "youtube#video", videoId: "v1" } } });
  const [cap] = to(sent, "/captions");
  assert.equal(cap.url.pathname, "/upload/youtube/v3/captions");
  assert.equal(cap.url.searchParams.get("uploadType"), "multipart");
  const edge = /boundary=(\S+)/.exec(new Headers(cap.init.headers).get("content-type")!)![1];
  const parts = String(cap.init.body).split(`--${edge}`);
  assert.equal(parts.length, 4);
  assert.deepEqual(JSON.parse(parts[1].split("\r\n\r\n")[1]), { snippet: { videoId: "v1", language: "en", name: "", isDraft: false } });
  assert.ok(parts[2].includes(SRT));
  const byId = await withFetch(upload(), () => youtube.publish(secret, "UC1", post({ playlist: "PLzzzzzzzzzzz" })));
  assert.equal(to(byId.sent, "/playlists").length, 0);
});

test("the video is live: a playlist or captions that fail are noted, never thrown, and don't stop each other", async () => {
  const fails = (s: Sent) => (s.url.pathname.endsWith("/captions") ? Response.json({ error: { message: "bad track" } }, { status: 400 }) : null);
  const { out } = await withFetch(upload(fails), () => youtube.publish(secret, "UC1", post({ playlist: "Gone", captions: SRT, language: "en" })));
  const r = out as { id: string; note: string };
  assert.equal(r.id, "v1");
  assert.match(r.note, /Not added to the playlist: .*"Gone"/);
  assert.match(r.note, /Captions not added/);
});

test("playlists are read page by page", async () => {
  const { out } = await withFetch(
    (s) => Response.json(s.url.searchParams.get("pageToken") ? { items: [{ id: "p2", snippet: { title: "Two" } }] } : { items: [{ id: "p1", snippet: { title: "One" } }], nextPageToken: "n" }),
    () => playlists("tok"),
  );
  assert.deepEqual(out, [{ id: "p1", title: "One" }, { id: "p2", title: "Two" }]);
});

test("a new thumbnail alone never rewrites the video; one YouTube refuses changes nothing", async () => {
  const cover = file("image/jpeg");
  const was = { title: "T", privacy: "private" };
  const r = { id: "v1", url: null, at: null, media: 1, text: "d", settings: was };
  const p = { text: "d", media: [], settings: { ...was, cover: "m1" }, cover };
  const { sent } = await withFetch(() => Response.json({}), () => youtube.edit!(secret, "UC1", r, p));
  assert.deepEqual(sent.map((s) => s.url.pathname), ["/upload/youtube/v3/thumbnails/set"]);
  const tried: string[] = [];
  await assert.rejects(
    withFetch((s) => (tried.push(s.method), Response.json({ error: { message: "no" } }, { status: 403 })), () => youtube.edit!(secret, "UC1", r, { ...p, text: "new" })),
    (e: unknown) => e instanceof Error && (e instanceof PostError || e instanceof AuthError || e.message.length > 0),
  );
  assert.ok(!tried.includes("PUT"));
});
