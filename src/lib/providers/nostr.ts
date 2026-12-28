import { createHash } from "node:crypto";
import { schnorr } from "@noble/curves/secp256k1.js";
import { bech32 } from "@scure/base";
import { Refused, PostError, call, isVideo, type Account, type MediaFile, type Provider, type Secret } from "./types";

// Nostr: connected with the person's private key (nsec or hex) and the relays to post to. Notes are kind 1 events
// signed here (BIP-340 Schnorr) and sent to every relay; it's out when one relay accepts it. Files go to a Blossom
// server (signed with the same key), since the app's own media links only last an hour.
export const RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net", "wss://relay.nostr.band"];
// Verify: Primal's Blossom server takes uploads from any key, up to its size limit.
const BLOSSOM = "https://blossom.primal.net";
const WAIT_MS = 10000;
/** Characters of a note: relays cap events by size, not characters; 5000 keeps well clear. */
const LIMIT = 5000;
/** How long a Blossom upload permission lasts, in seconds. */
const UPLOAD_FOR_S = 600;
const MS = 1000;
const MB = 1024 * 1024;
// Verify: Primal's Blossom server limits; 100 MB for video and 20 MB for pictures are guesses.
const MAX_VIDEO = 100 * MB;
const MAX_PICTURE = 20 * MB;
/** Event kinds: a note, a deletion request (NIP-09), a Blossom permission (BUD-01), a profile. */
const NOTE = 1;
const DELETION = 5;
const BLOSSOM_AUTH = 24242;
const PROFILE = 0;
/** Relays asked for the profile when connecting. */
const PROFILE_RELAYS = 3;
/** A private key or event id: 32 bytes as hex. */
const HEX_32 = 64;

export type Event = { id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string };

/** NIP-19 names: an npub, nsec or note is bech32 of the 32 raw bytes. */
export const bech32Encode = (prefix: string, hexBytes: string) => bech32.encode(prefix, bech32.toWords(Buffer.from(hexBytes, "hex")));

/** "nsec1…" → { prefix: "nsec", hex }, or null when it isn't valid bech32. */
export function bech32Decode(s: string): { prefix: string; hex: string } | null {
  try {
    const d = bech32.decode(s.toLowerCase() as `${string}1${string}`);
    return { prefix: d.prefix, hex: Buffer.from(bech32.fromWords(d.words)).toString("hex") };
  } catch {
    return null;
  }
}

/** 32 bytes as lowercase hex: "ab…" 64 long matches, "nsec1…" doesn't. https://regex101.com/?regex=%5E%5B0-9a-f%5D%7B64%7D%24 */
const isHex32 = (v: string) => /^[0-9a-f]{64}$/.test(v);

/** "nsec1…" or 64 hex → the private key as hex. */
export function secretKey(raw: string) {
  const v = (raw ?? "").trim();
  if (isHex32(v.toLowerCase())) return v.toLowerCase();
  const d = bech32Decode(v);
  if (d?.prefix === "nsec" && d.hex.length === HEX_32) return d.hex;
  throw new PostError("Enter your nsec private key");
}

/** Relay addresses from a list split by commas, spaces or lines; only wss:// ones. Empty → the defaults. */
export function relayList(raw: string | undefined) {
  // Commas, spaces and new lines split it: "wss://a, wss://b" → two. https://regex101.com/?regex=%5B%5Cs%2C%5D%2B
  const list = (raw ?? "").split(/[\s,]+/).map((r) => r.trim().replace(/\/$/, "")).filter(Boolean);
  // Only secure websockets: "wss://nos.lol" matches, "https://nos.lol" doesn't. https://regex101.com/?regex=%5Ewss%3A%5C%2F%5C%2F%5B%5E%5Cs%2F%5D%2B
  const bad = list.find((r) => !/^wss:\/\/[^\s/]+/i.test(r));
  if (bad) throw new PostError(`Relays start with wss:// (${bad})`);
  return list.length ? [...new Set(list)] : RELAYS;
}

export const pubkeyOf = (sk: string) => Buffer.from(schnorr.getPublicKey(Buffer.from(sk, "hex"))).toString("hex");

/** A signed event (NIP-01): its id is the sha256 of the serialized fields. */
export function sign(sk: string, e: { kind: number; tags: string[][]; content: string; created_at?: number }): Event {
  const pubkey = pubkeyOf(sk);
  const created_at = e.created_at ?? Math.floor(Date.now() / MS);
  const id = createHash("sha256").update(JSON.stringify([0, pubkey, created_at, e.kind, e.tags, e.content])).digest("hex");
  const sig = Buffer.from(schnorr.sign(Buffer.from(id, "hex"), Buffer.from(sk, "hex"))).toString("hex");
  return { id, pubkey, created_at, kind: e.kind, tags: e.tags, content: e.content, sig };
}

type Answer = { relay: string; ok: boolean; message: string };

/** Sends an event to one relay and waits for its OK (NIP-20), or gives up after WAIT_MS. Never throws. */
function sendTo(relay: string, ev: Event): Promise<Answer> {
  return new Promise((resolve) => {
    let ws: WebSocket;
    const done = (ok: boolean, message: string) => {
      clearTimeout(timer);
      try {
        ws?.close();
      } catch {
        // already closed
      }
      resolve({ relay, ok, message });
    };
    const timer = setTimeout(() => done(false, "no answer"), WAIT_MS);
    try {
      ws = new WebSocket(relay);
    } catch (e) {
      done(false, e instanceof Error ? e.message : "can't connect");
      return;
    }
    ws.onopen = () => ws.send(JSON.stringify(["EVENT", ev]));
    ws.onerror = () => done(false, "can't connect");
    ws.onmessage = (m) => {
      try {
        const msg = JSON.parse(String(m.data));
        if (msg[0] === "OK" && msg[1] === ev.id) done(Boolean(msg[2]), String(msg[3] ?? ""));
      } catch {
        // not ours
      }
    };
  });
}

/** Sends to every relay at once. Out when one accepts; otherwise a relay's reason (a PostError when one refused it). */
async function broadcast(relays: string[], ev: Event, what: string) {
  const answers = await Promise.all(relays.map((r) => sendTo(r, ev)));
  if (answers.some((a) => a.ok)) return answers;
  // NIP-20: "duplicate:" means the relay already has it, which counts as sent.
  if (answers.some((a) => a.message.startsWith("duplicate:"))) return answers;
  const refused = answers.find((a) => a.message && a.message !== "no answer" && a.message !== "can't connect");
  if (refused) throw new PostError(`${what}: ${refused.relay} said ${refused.message}`);
  throw new (answers.every((a) => a.message === "can't connect") ? Refused : Error)(`${what}: no relay answered`);
}

/** The newest profile (kind 0) one relay holds for this key, or null. Never throws. */
function profile(relay: string, pubkey: string): Promise<{ name?: string; display_name?: string; picture?: string } | null> {
  return new Promise((resolve) => {
    let ws: WebSocket;
    const done = (v: Record<string, string> | null) => {
      clearTimeout(timer);
      try {
        ws?.close();
      } catch {
        // already closed
      }
      resolve(v);
    };
    const timer = setTimeout(() => done(null), WAIT_MS);
    try {
      ws = new WebSocket(relay);
    } catch {
      done(null);
      return;
    }
    ws.onopen = () => ws.send(JSON.stringify(["REQ", "p", { kinds: [PROFILE], authors: [pubkey], limit: 1 }]));
    ws.onerror = () => done(null);
    ws.onmessage = (m) => {
      try {
        const msg = JSON.parse(String(m.data));
        if (msg[0] === "EVENT") done(JSON.parse(msg[2].content));
        else if (msg[0] === "EOSE") done(null);
      } catch {
        done(null);
      }
    };
  });
}

/** Uploads a file to Blossom (BUD-02) with a kind 24242 permission signed by the account. Same bytes, same link. */
async function upload(sk: string, m: MediaFile) {
  const bytes = await m.bytes();
  const sha = createHash("sha256").update(bytes).digest("hex");
  const auth = sign(sk, { kind: BLOSSOM_AUTH, content: `Upload ${m.name}`, tags: [["t", "upload"], ["x", sha], ["expiration", String(Math.floor(Date.now() / MS) + UPLOAD_FOR_S)]] });
  const r = await call<{ url: string }>(
    `${BLOSSOM}/upload`,
    { method: "PUT", headers: { Authorization: `Nostr ${Buffer.from(JSON.stringify(auth)).toString("base64")}`, "Content-Type": m.mime }, body: new Uint8Array(bytes) },
    { what: "Nostr upload" },
  );
  return { url: r.url, sha, m };
}

const relaysOf = (s: Secret) => (Array.isArray(s.extra.relays) && s.extra.relays.length ? (s.extra.relays as string[]) : RELAYS);
const isId = isHex32;

export const nostr: Provider = {
  network: "nostr",
  form: {
    configured: () => true,
    fields: [
      { key: "key", label: "Private key", placeholder: "nsec1…", secret: true },
      { key: "relays", label: "Relays", placeholder: "wss://relay.damus.io, wss://nos.lol", optional: true },
    ],
    connect: async (v): Promise<Account[]> => {
      const sk = secretKey(v.key);
      const relays = relayList(v.relays);
      const pubkey = pubkeyOf(sk);
      const npub = bech32Encode("npub", pubkey);
      const found = await Promise.all(relays.slice(0, PROFILE_RELAYS).map((r) => profile(r, pubkey)));
      const p = found.find(Boolean) ?? null;
      return [{ accountId: pubkey, name: p?.display_name || p?.name || `${npub.slice(0, "npub1".length + 8)}…`, username: npub, avatar: p?.picture ?? null, accessToken: sk, extra: { relays } }];
    },
  },
  refreshable: () => false,
  check: (p) => {
    if ([...p.text].length > LIMIT) return `Nostr notes are up to ${LIMIT} characters here`;
    if (!p.text.trim() && !p.media.length) return "Nostr notes need text or media";
    if (p.media.some((m) => m.size > (isVideo(m) ? MAX_VIDEO : MAX_PICTURE))) return "This file is too big for Nostr";
    return null;
  },
  publish: async (s, pubkey, p) => {
    const files = await Promise.all(p.media.map((m) => upload(s.accessToken, m)));
    // NIP-92: links go in the text, with an imeta tag each so clients know the type and alt text.
    const content = [p.text.trim(), ...files.map((f) => f.url)].filter(Boolean).join("\n\n");
    const tags: string[][] = files.map((f) => ["imeta", `url ${f.url}`, `m ${f.m.mime}`, `x ${f.sha}`, ...(f.m.alt ? [`alt ${f.m.alt}`] : [])]);
    if (p.reply) {
      if (!isId(p.reply.parent) || !isId(p.reply.root)) throw new PostError("This thread's first note wasn't kept, so the rest can't follow it");
      // NIP-10 marked e tags: the thread's root, then the note this answers.
      tags.push(["e", p.reply.root, "", "root", pubkey]);
      if (p.reply.parent !== p.reply.root) tags.push(["e", p.reply.parent, "", "reply", pubkey]);
    }
    const ev = sign(s.accessToken, { kind: NOTE, tags, content });
    await p.sending?.();
    await broadcast(relaysOf(s), ev, "Nostr note");
    return { id: ev.id, url: `https://njump.me/${bech32Encode("note", ev.id)}` };
  },
  unpublishable: (_s, r) => (isId(r.id) ? null : "Capybaroar didn't keep this note's id"),
  // NIP-09: a kind 5 deletion request. Relays that honor it drop the note; some may keep a copy.
  unpublish: async (s, _pubkey, r) => {
    const ev = sign(s.accessToken, { kind: DELETION, tags: [["e", r.id], ["k", String(NOTE)]], content: "" });
    await broadcast(relaysOf(s), ev, "Nostr delete");
  },
};
