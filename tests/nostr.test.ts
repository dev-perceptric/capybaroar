// Nostr, against faked relays (WebSocket) and a faked Blossom server (fetch): keys and relay lists, signed notes
// (checked with BIP-340 verify), files with imeta tags, NIP-10 threads, deletion events, and what counts as sent.
// Skipped until @noble/curves and @scure/base are installed. Run with: npx tsx --test tests/nostr.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

const mod = await import("../src/lib/providers/nostr").catch(() => null);
const curves = await import("@noble/curves/secp256k1.js").catch(() => null);
const skip = mod && curves ? false : "@noble/curves and @scure/base aren't installed";

const SK = "4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318";
const NOTE = 1;
const DELETION = 5;
const BLOSSOM_AUTH = 24242;
const ID_LENGTH = 64;
const secret = (relays: string[]): Secret => ({ accessToken: SK, refreshToken: null, expiresAt: null, extra: { relays } });
const post = (text: string, over: Partial<Publishable> = {}): Publishable => ({ text, media: [], settings: {}, ...over });
const file = (name: string, alt: string | null = null): MediaFile => ({ url: `https://files.test/${name}`, mime: "image/png", size: name.length, name, alt, bytes: async () => Buffer.from(name) });
const verify = (e: { id: string; sig: string; pubkey: string }) => curves!.schnorr.verify(Buffer.from(e.sig, "hex"), Buffer.from(e.id, "hex"), Buffer.from(e.pubkey, "hex"));

type Sent = { relay: string; msg: unknown[] };
/** Fake relays: each answers the EVENT it gets with what `reply` says (or refuses to connect when it says "down"). */
async function withRelays(reply: (relay: string) => [boolean, string] | "down", run: () => Promise<unknown>) {
  const real = globalThis.WebSocket;
  const sent: Sent[] = [];
  class Fake {
    onopen: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onmessage: ((m: { data: string }) => void) | null = null;
    constructor(readonly url: string) {
      setTimeout(() => (reply(url) === "down" ? this.onerror?.() : this.onopen?.()));
    }
    send(raw: string) {
      const msg = JSON.parse(raw);
      sent.push({ relay: this.url, msg });
      const r = reply(this.url);
      if (msg[0] === "EVENT" && r !== "down") setTimeout(() => this.onmessage?.({ data: JSON.stringify(["OK", msg[1].id, r[0], r[1]]) }));
    }
    close() {}
  }
  globalThis.WebSocket = Fake as unknown as typeof WebSocket;
  try {
    await run();
  } finally {
    globalThis.WebSocket = real;
  }
  return sent;
}

type Seen = { url: string; method: string; headers: Record<string, string> };
async function withFetch(answer: (s: Seen) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()) };
    seen.push(s);
    return answer(s);
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return seen;
}

test("keys: nsec or hex; anything else is refused", { skip }, () => {
  const nsec = mod!.bech32Encode("nsec", SK);
  assert.ok(nsec.startsWith("nsec1"));
  assert.equal(mod!.secretKey(nsec), SK);
  assert.equal(mod!.secretKey(SK.toUpperCase()), SK);
  assert.throws(() => mod!.secretKey(mod!.bech32Encode("npub", SK)), PostError);
  assert.throws(() => mod!.secretKey("hunter2"), PostError);
});

test("relays: split on commas and spaces, wss only, defaults when empty", { skip }, () => {
  assert.deepEqual(mod!.relayList("wss://a.test/, wss://b.test\nwss://a.test"), ["wss://a.test", "wss://b.test"]);
  assert.deepEqual(mod!.relayList(""), mod!.RELAYS);
  assert.throws(() => mod!.relayList("https://a.test"), PostError);
});

test("connect: the key's pubkey, npub and the profile a relay holds", { skip }, async () => {
  const real = globalThis.WebSocket;
  class Fake {
    onopen: (() => void) | null = null;
    onmessage: ((m: { data: string }) => void) | null = null;
    onerror: (() => void) | null = null;
    constructor() {
      setTimeout(() => this.onopen?.());
    }
    send() {
      setTimeout(() => this.onmessage?.({ data: JSON.stringify(["EVENT", "p", { content: JSON.stringify({ display_name: "Bread Co", picture: "https://p.test/a.png" }) }]) }));
    }
    close() {}
  }
  globalThis.WebSocket = Fake as unknown as typeof WebSocket;
  try {
    const [a] = await mod!.nostr.form!.connect({ key: mod!.bech32Encode("nsec", SK), relays: "wss://a.test" });
    const pubkey = mod!.pubkeyOf(SK);
    assert.deepEqual(a, { accountId: pubkey, name: "Bread Co", username: mod!.bech32Encode("npub", pubkey), avatar: "https://p.test/a.png", accessToken: SK, extra: { relays: ["wss://a.test"] } });
  } finally {
    globalThis.WebSocket = real;
  }
});

test("publish: a signed kind 1 note to every relay; out when one accepts", { skip }, async () => {
  let out: { id: string; url?: string | null } | undefined;
  const sent = await withRelays(
    (r) => (r === "wss://good.test" ? [true, ""] : "down"),
    async () => {
      out = await mod!.nostr.publish(secret(["wss://good.test", "wss://down.test"]), mod!.pubkeyOf(SK), post("hello ✨"));
    },
  );
  const ev = sent[0].msg[1] as { id: string; kind: number; content: string; sig: string; pubkey: string; tags: string[][] };
  assert.equal(ev.kind, NOTE);
  assert.equal(ev.content, "hello ✨");
  assert.ok(verify(ev));
  assert.equal(out!.id, ev.id);
  assert.equal(out!.url, `https://njump.me/${mod!.bech32Encode("note", ev.id)}`);
});

test("publish: files go to Blossom with a signed permission, then into the text with imeta tags", { skip }, async () => {
  const sha = createHash("sha256").update("a.png").digest("hex");
  let ev: { content: string; tags: string[][] } | undefined;
  const seen = await withFetch(
    () => Response.json({ url: `https://blossom.test/${sha}.png`, sha256: sha }),
    () =>
      withRelays(
        () => [true, ""],
        async () => {
          await mod!.nostr.publish(secret(["wss://a.test"]), mod!.pubkeyOf(SK), post("look", { media: [file("a.png", "a loaf")] }));
        },
      ).then((s) => (ev = s[0].msg[1] as typeof ev)),
  );
  assert.equal(seen[0].method, "PUT");
  assert.equal(seen[0].url, "https://blossom.primal.net/upload");
  const auth = JSON.parse(Buffer.from(seen[0].headers.authorization.slice("Nostr ".length), "base64").toString());
  assert.equal(auth.kind, BLOSSOM_AUTH);
  assert.deepEqual(auth.tags.filter((t: string[]) => t[0] !== "expiration"), [["t", "upload"], ["x", sha]]);
  assert.ok(verify(auth));
  assert.equal(ev!.content, `look\n\nhttps://blossom.test/${sha}.png`);
  assert.deepEqual(ev!.tags, [["imeta", `url https://blossom.test/${sha}.png`, "m image/png", `x ${sha}`, "alt a loaf"]]);
});

test("publish: thread parts carry NIP-10 root and reply tags", { skip }, async () => {
  const root = "a".repeat(ID_LENGTH);
  const parent = "b".repeat(ID_LENGTH);
  const pubkey = mod!.pubkeyOf(SK);
  const sent = await withRelays(() => [true, ""], () => mod!.nostr.publish(secret(["wss://a.test"]), pubkey, post("3/3", { reply: { root, parent } })));
  assert.deepEqual((sent[0].msg[1] as { tags: string[][] }).tags, [["e", root, "", "root", pubkey], ["e", parent, "", "reply", pubkey]]);
  const second = await withRelays(() => [true, ""], () => mod!.nostr.publish(secret(["wss://a.test"]), pubkey, post("2/2", { reply: { root, parent: root } })));
  assert.deepEqual((second[0].msg[1] as { tags: string[][] }).tags, [["e", root, "", "root", pubkey]]);
});

test("publish: refused everywhere is the post's fault; no relay reachable is retried; a duplicate counts as sent", { skip }, async () => {
  await withRelays(() => [false, "blocked: not allowed"], () => assert.rejects(mod!.nostr.publish(secret(["wss://a.test"]), "pk", post("hi")), PostError));
  await withRelays(() => "down", () => assert.rejects(mod!.nostr.publish(secret(["wss://a.test"]), "pk", post("hi")), (e) => !(e instanceof PostError)));
  await withRelays(() => [false, "duplicate: have it"], () => mod!.nostr.publish(secret(["wss://a.test"]), "pk", post("hi")));
});

test("unpublish: a kind 5 deletion request naming the note", { skip }, async () => {
  const id = "c".repeat(ID_LENGTH);
  const sent = await withRelays(() => [true, ""], () => mod!.nostr.unpublish!(secret(["wss://a.test"]), "pk", { id, url: null, at: null, media: 0, text: "" }));
  const ev = sent[0].msg[1] as { kind: number; tags: string[][]; id: string; sig: string; pubkey: string };
  assert.equal(ev.kind, DELETION);
  assert.deepEqual(ev.tags, [["e", id], ["k", "1"]]);
  assert.ok(verify(ev));
  assert.equal(mod!.nostr.unpublishable!(secret([]), { id: "nope", url: null, at: null, media: 0, text: "" }), "Capybaroar didn't keep this note's id");
});
