// Farcaster through Neynar, against a faked fetch: the signer sign-in (the app's EIP-712 key request), casts with
// embeds, channels and threads, deletes, and a dropped signer as AuthError. Skipped until @noble/curves and
// @noble/hashes are installed. Run with: npx tsx --test tests/farcaster.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { AuthError, PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

const mod = await import("../src/lib/providers/farcaster").catch(() => null);
const skip = mod ? false : "@noble/curves and @noble/hashes aren't installed";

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

const PK = "4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318";
const KEY = `0x${"ab".repeat(32)}`;
process.env.NEYNAR_API_KEY = "nk";
process.env.FARCASTER_APP_FID = "123";
process.env.FARCASTER_APP_KEY = `0x${PK}`;

const secret: Secret = { accessToken: "signer-1", refreshToken: null, expiresAt: null, extra: { username: "bread" } };
const file = (name: string, mime = "image/png"): MediaFile => ({ url: `https://files.test/${name}?sig=1`, mime, size: 10, name, bytes: async () => Buffer.from("x") });
const post = (text: string, over: Partial<Publishable> = {}): Publishable => ({ text, media: [], settings: {}, ...over });
const HASH = `0x${"1f".repeat(20)}`;
const APP_FID = 123;
const FID = 77;
const DEADLINE = 1700000000;
const BYTES = 1024;
const SHORT = 10;
const IDEM = 16;
const BAD = 400;
const has = (text: string | null, part: string) => assert.ok(text?.includes(part), text ?? "null");

test("the app's key request matches the EIP-712 signature viem makes for the same key", { skip }, () => {
  // Made with viem's signTypedData for this key, fid 123 and deadline 1700000000.
  const sig = mod!.ethSign(mod!.keyRequestDigest(APP_FID, KEY, DEADLINE), PK);
  assert.equal(sig, "0x052972f610383fac092e96aab1ac3b91667d13a4518751fd4e11bea3eb75542e5a3645014ee3a63f3065620450248734bb3a28e58504ce2e12e2adbf17b8fe0a1b");
});

test("sign-in: makes a signer, registers it sponsored with the app's signature, and sends the person to approve it", { skip }, async () => {
  let out: unknown;
  const seen = await withFetch(
    (s) => Response.json(s.url.endsWith("/signer/") ? { signer_uuid: "u1", public_key: KEY, status: "generated" } : { signer_uuid: "u1", public_key: KEY, status: "pending_approval", signer_approval_url: "https://farcaster.xyz/~/connect?t=1" }),
    async () => {
      out = await mod!.farcaster.oauth!.authUrl({ state: "st", redirect: "https://app.test/integrations/social/farcaster", verifier: "", input: {} });
    },
  );
  assert.deepEqual(out, { url: "https://farcaster.xyz/~/connect?t=1", keep: { signer: "u1" } });
  assert.equal(seen[0].method, "POST");
  assert.equal(seen[0].headers["x-api-key"], "nk");
  assert.equal(seen[1].url, "https://api.neynar.com/v2/farcaster/signer/signed_key/");
  const body = JSON.parse(seen[1].body);
  assert.equal(body.signer_uuid, "u1");
  assert.equal(body.app_fid, APP_FID);
  assert.deepEqual(body.sponsor, { sponsored_by_neynar: true });
  assert.equal(body.redirect_url, "https://app.test/integrations/social/farcaster?state=st&code=u1");
  assert.equal(body.signature, mod!.ethSign(mod!.keyRequestDigest(APP_FID, KEY, body.deadline), PK));
});

test("sign-in: an approved signer becomes the channel; a pending or mismatched one doesn't", { skip }, async () => {
  const signer = (status: string) => ({ signer_uuid: "u1", public_key: KEY, status, fid: FID });
  const answer = (status: string) => (s: Seen) => Response.json(s.url.includes("/signer/") ? signer(status) : { users: [{ fid: FID, username: "bread", display_name: "Bread Co", pfp_url: "https://p.test/a.png" }] });
  await withFetch(answer("approved"), async () => {
    const [a] = await mod!.farcaster.oauth!.exchange({ code: "u1", redirect: "", verifier: "", input: { signer: "u1" } });
    assert.deepEqual(a, { accountId: "77", name: "Bread Co", username: "bread", avatar: "https://p.test/a.png", accessToken: "u1", extra: { username: "bread" } });
  });
  await withFetch(answer("pending_approval"), () => assert.rejects(mod!.farcaster.oauth!.exchange({ code: "u1", redirect: "", verifier: "", input: { signer: "u1" } }), PostError));
  await withFetch(answer("approved"), () => assert.rejects(mod!.farcaster.oauth!.exchange({ code: "u2", redirect: "", verifier: "", input: { signer: "u1" } }), (e) => e instanceof PostError && e.message.includes("didn't match")));
});

test("check: counts bytes, at most 2 files", { skip }, () => {
  const check = mod!.farcaster.check!;
  assert.equal(check(post("a".repeat(BYTES))), null);
  // "é" is 2 bytes: half the limit and one more is over.
  has(check(post("é".repeat(BYTES / 2 + 1))), "1024 bytes");
  has(check(post("hi", { media: [file("a"), file("b"), file("c")] })), "2 files");
  has(check(post(" ")), "text or media");
});

test("publish: a cast with embeds in a channel, an idempotency key and a link", { skip }, async () => {
  let out: unknown;
  const seen = await withFetch(
    () => Response.json({ success: true, cast: { hash: HASH, author: { fid: FID }, text: "hi" } }),
    async () => {
      out = await mod!.farcaster.publish(secret, "77", post("hi", { media: [file("a.png")], settings: { channel: "https://farcaster.xyz/~/channel/bread" } }));
    },
  );
  assert.deepEqual(out, { id: HASH, url: `https://farcaster.xyz/bread/${HASH.slice(0, SHORT)}` });
  const body = JSON.parse(seen[0].body);
  assert.equal(seen[0].url, "https://api.neynar.com/v2/farcaster/cast/");
  assert.equal(body.signer_uuid, "signer-1");
  assert.deepEqual(body.embeds, [{ url: "https://files.test/a.png?sig=1" }]);
  assert.equal(body.channel_id, "bread");
  assert.equal(body.idem.length, IDEM);
  // Same post, same key: a retry isn't cast twice.
  const again = await withFetch(() => Response.json({ cast: { hash: HASH } }), () => mod!.farcaster.publish(secret, "77", post("hi", { media: [{ ...file("a.png"), url: "https://files.test/a.png?sig=2" }] })));
  assert.equal(JSON.parse(again[0].body).idem, body.idem);
});

test("publish: a thread part answers the cast before it, outside any channel", { skip }, async () => {
  const seen = await withFetch(
    () => Response.json({ cast: { hash: HASH } }),
    () => mod!.farcaster.publish(secret, "77", post("two", { settings: { channel: "bread" }, reply: { parent: HASH, root: HASH } })),
  );
  const body = JSON.parse(seen[0].body);
  assert.equal(body.parent, HASH);
  assert.equal(body.parent_author_fid, FID);
  assert.equal(body.channel_id, undefined);
  await assert.rejects(mod!.farcaster.publish(secret, "77", post("two", { reply: { parent: "lost", root: "lost" } })), PostError);
});

test("a dropped signer means reconnect; other refusals are the post's fault", { skip }, async () => {
  await withFetch(
    () => Response.json({ message: "Signer is not approved" }, { status: BAD }),
    () => assert.rejects(mod!.farcaster.publish(secret, "77", post("hi")), AuthError),
  );
  await withFetch(
    () => Response.json({ message: "Invalid embed" }, { status: BAD }),
    () => assert.rejects(mod!.farcaster.publish(secret, "77", post("hi")), (e) => e instanceof PostError && !(e instanceof AuthError)),
  );
});

test("unpublish deletes the cast by hash", { skip }, async () => {
  const seen = await withFetch(
    () => Response.json({ success: true }),
    () => mod!.farcaster.unpublish!(secret, "77", { id: HASH, url: null, at: null, media: 0, text: "" }),
  );
  assert.equal(seen[0].method, "DELETE");
  assert.deepEqual(JSON.parse(seen[0].body), { signer_uuid: "signer-1", target_hash: HASH });
  assert.equal(mod!.farcaster.unpublishable!(secret, { id: "nope", url: null, at: null, media: 0, text: "" }), "Capybaroar didn't keep this cast's id");
});

test("channel names from a link, a slash or plain", { skip }, () => {
  assert.equal(mod!.channelId("/bread"), "bread");
  assert.equal(mod!.channelId("https://warpcast.com/~/channel/bread"), "bread");
  assert.equal(mod!.channelId(" "), null);
});
