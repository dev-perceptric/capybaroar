// VK community walls against a faked VK API: connect, wall.post with uploaded photos, error codes, wall.edit keeping
// the pictures, wall.delete and members. Run with: npx tsx --test tests/vk.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { vk, communityOf, NEEDS_USER_KEY, VERSION } from "../src/lib/providers/vk";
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

const secret: Secret = { accessToken: "key", refreshToken: null, expiresAt: null, extra: {} };
const post = (text: string, media: MediaFile[] = []): Publishable => ({ text, media, settings: {} });
const pic = (n: string): MediaFile => ({ url: `https://cdn.example/${n}.jpg`, mime: "image/jpeg", size: 1000, name: `${n}.jpg`, bytes: async () => Buffer.from(n) });
const remote = (id: string, media = 0): Remote => ({ id, url: null, at: new Date(), media, text: "old" });
const method = (s: Seen) => s.url.replace("https://api.vk.com/method/", "");
const params = (s: Seen) => Object.fromEntries(new URLSearchParams(s.body));

test("community addresses", () => {
  assert.equal(communityOf("https://vk.com/club123"), "123");
  assert.equal(communityOf("public45/"), "45");
  assert.equal(communityOf("-67"), "67");
  assert.equal(communityOf("vk.com/my.bakery?w=wall"), "my.bakery");
  assert.equal(communityOf("@mybakery"), "mybakery");
  assert.throws(() => communityOf("my bakery"), PostError);
});

test("connect reads the community; a bad key says so", async () => {
  let a: Awaited<ReturnType<NonNullable<typeof vk.form>["connect"]>> = [];
  const seen = await withFetch(() => Response.json({ response: { groups: [{ id: 123, name: "Bakery", screen_name: "bakery", photo_200: "https://x/p.jpg" }], profiles: [] } }), async () => (a = await vk.form!.connect({ community: "vk.com/bakery", token: "key" })));
  assert.equal(method(seen[0]), "groups.getById");
  assert.deepEqual(params(seen[0]), { group_id: "bakery", fields: "members_count", access_token: "key", v: VERSION });
  assert.deepEqual(a, [{ accountId: "123", name: "Bakery", username: "bakery", avatar: "https://x/p.jpg", accessToken: "key", extra: {} }]);
  await withFetch(() => Response.json({ error: { error_code: 5, error_msg: "User authorization failed" } }), () => assert.rejects(vk.form!.connect({ community: "bakery", token: "bad" }), /didn't accept/));
});

let seenCount = 1;
test("publish: photos uploaded in order, then wall.post as the community", async () => {
  let out: unknown;
  const seen = await withFetch((s) => {
    if (s.url.startsWith("https://pu.vk.com")) return Response.json({ server: 1, photo: "[{}]", hash: "h" });
    const m = method(s);
    if (m === "photos.getWallUploadServer") return Response.json({ response: { upload_url: "https://pu.vk.com/up" } });
    if (m === "photos.saveWallPhoto") return Response.json({ response: [{ id: seenCount++, owner_id: -123 }] });
    return Response.json({ response: { post_id: 77 } });
  }, async () => (out = await vk.publish(secret, "123", post("Fresh bread", [pic("a"), pic("b")]))));
  assert.deepEqual(seen.map((s) => (s.url.includes("pu.vk.com") ? "upload" : method(s))), ["photos.getWallUploadServer", "upload", "photos.saveWallPhoto", "photos.getWallUploadServer", "upload", "photos.saveWallPhoto", "wall.post"]);
  assert.deepEqual(params(seen[6]), { owner_id: "-123", from_group: "1", message: "Fresh bread", attachments: "photo-123_1,photo-123_2", access_token: "key", v: VERSION });
  assert.deepEqual(out, { id: "77", url: "https://vk.com/wall-123_77" });
});

test("error codes: community key, flood, auth, refusal; check", async () => {
  const fail = (code: number) => () => Response.json({ error: { error_code: code, error_msg: "nope" } });
  await withFetch(fail(27), () => assert.rejects(vk.publish(secret, "123", post("x", [pic("a")])), (e) => e instanceof PostError && e.message.includes(NEEDS_USER_KEY)));
  await withFetch(fail(9), () => assert.rejects(vk.publish(secret, "123", post("x")), (e) => !(e instanceof PostError) && !(e instanceof AuthError)));
  await withFetch(fail(5), () => assert.rejects(vk.publish(secret, "123", post("x")), (e) => e instanceof AuthError));
  await withFetch(fail(214), () => assert.rejects(vk.publish(secret, "123", post("x")), (e) => e instanceof PostError));
  assert.match(vk.check!(post("", [{ ...pic("v"), mime: "video/mp4" }])) ?? "", /videos/);
  assert.match(vk.check!(post("")) ?? "", /text or pictures/);
  assert.equal(vk.check!(post("hi")), null);
});

test("edit keeps the pictures; delete; members", async () => {
  const seen = await withFetch((s) => (method(s) === "wall.getById" ? Response.json({ response: { items: [{ attachments: [{ type: "photo", photo: { id: 5, owner_id: -123, access_key: "k" } }, { type: "link", link: { url: "https://bakery.com" } }] }] } }) : Response.json({ response: { post_id: 77 } })), () => vk.edit!(secret, "123", remote("77", 1), post("New")));
  assert.deepEqual(params(seen[0]), { posts: "-123_77", access_token: "key", v: VERSION });
  assert.deepEqual(params(seen[1]), { owner_id: "-123", post_id: "77", message: "New", attachments: "photo-123_5_k,https://bakery.com", access_token: "key", v: VERSION });
  const plain = await withFetch(() => Response.json({ response: { post_id: 77 } }), () => vk.edit!(secret, "123", remote("77"), post("New")));
  assert.equal(method(plain[0]), "wall.edit");
  await assert.rejects(vk.edit!(secret, "123", remote("x"), post("a")), /didn't keep/);
  const del = await withFetch(() => Response.json({ response: 1 }), () => vk.unpublish!(secret, "123", remote("77")));
  assert.deepEqual([method(del[0]), params(del[0]).post_id, params(del[0]).owner_id], ["wall.delete", "77", "-123"]);
  let n: unknown;
  await withFetch(() => Response.json({ response: [{ id: 123, name: "B", members_count: 900 }] }), async () => (n = await vk.followers!(secret, "123")));
  assert.equal(n, 900);
});
