import { createHash } from "node:crypto";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { AuthError, PostError, call, type Account, type Provider, type Secret } from "./types";

// Farcaster: through Neynar (docs.neynar.com), with one Capybaroar Neynar key and Neynar-managed signers.
// Connecting is a sign-in: Capybaroar asks Neynar for a signer, signs the key request as its own Farcaster app account
// (FARCASTER_APP_FID, whose custody key is FARCASTER_APP_KEY) and sends the person to the approval link. They approve
// in the Farcaster app, which sends them back here with the signer id; Neynar pays the onchain fee
// (sponsored_by_neynar, charged to us in credits). The signer id is the channel's token: it only works with our key.
const API = "https://api.neynar.com/v2/farcaster";
const apiKey = () => process.env.NEYNAR_API_KEY ?? "";
const appFid = () => Number(process.env.FARCASTER_APP_FID ?? 0);
// A leading "0x" is dropped: "0xab12" → "ab12".
const appKey = () => (process.env.FARCASTER_APP_KEY ?? "").replace(/^0x/, "");

// Verify: casts are up to 1024 bytes (10,000 for Farcaster Pro accounts), with up to 2 embeds.
const BYTES = 1024;
const EMBEDS = 2;
/** How long the person has to approve the signer, in seconds (the docs suggest a day). */
const APPROVE_FOR_S = 86400;
/** Characters of a short idempotency key (Neynar suggests 16). */
const IDEM_LENGTH = 16;
/** Optimism, where Farcaster's key registry lives. */
const CHAIN_ID = BigInt(10);
/** Ethereum adds 27 to the recovery byte (v). */
const V_OFFSET = 27;
/** A cast link's short hash: "0x" and 8 hex. */
const SHORT_HASH = 10;

const headers = () => ({ "x-api-key": apiKey(), "Content-Type": "application/json" });

type Signer = { signer_uuid: string; public_key: string; status: "generated" | "pending_approval" | "approved" | "revoked"; fid?: number; signer_approval_url?: string };
type User = { fid: number; username: string; display_name?: string; pfp_url?: string; follower_count?: number };

/** Neynar answers a signer that was revoked or never approved with a 400/403; that needs a reconnect, not a retry. */
async function neynar<T>(url: string, init: RequestInit, what: string): Promise<T> {
  try {
    return await call<T>(url, { ...init, headers: headers() }, { what });
  } catch (e) {
    // Any mention of the signer: "Signer is not approved" matches, "Invalid embed" doesn't.
    if (e instanceof PostError && /signer/i.test(e.message)) throw new AuthError(`${what}: Farcaster access was removed, reconnect the channel`);
    throw e;
  }
}

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
/** A number as one 32-byte EIP-712 word. */
const word = (n: bigint) => Uint8Array.from(Buffer.from(n.toString(16).padStart(64, "0"), "hex"));
const cat = (...parts: Uint8Array[]) => Uint8Array.from(Buffer.concat(parts));
const utf8 = (s: string) => new TextEncoder().encode(s);

// The EIP-712 SignedKeyRequest that Farcaster's key registry checks, signed by the app account's custody key.
const VALIDATOR = "0x00000000FC700472606ED4fA22623Acf62c60553";
const DOMAIN_TYPE = keccak_256(utf8("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"));
const EIP712_PREFIX = Buffer.from("1901", "hex");
const REQUEST_TYPE = keccak_256(utf8("SignedKeyRequest(uint256 requestFid,bytes key,uint256 deadline)"));

/** The digest the app signs for a signer's public key (0x + 64 hex). Exported for tests. */
export function keyRequestDigest(fid: number, key: string, deadline: number) {
  const domain = keccak_256(cat(DOMAIN_TYPE, keccak_256(utf8("Farcaster SignedKeyRequestValidator")), keccak_256(utf8("1")), word(CHAIN_ID), word(BigInt(VALIDATOR))));
  const struct = keccak_256(cat(REQUEST_TYPE, word(BigInt(fid)), keccak_256(Buffer.from(key.slice(2), "hex")), word(BigInt(deadline))));
  return keccak_256(cat(EIP712_PREFIX, domain, struct));
}

/** An Ethereum signature (r, s, v) over a digest: 0x + 130 hex. */
export function ethSign(digest: Uint8Array, privateKey: string) {
  // "recovered" is the recovery byte, then r and s.
  const sig = secp256k1.sign(digest, Buffer.from(privateKey, "hex"), { prehash: false, format: "recovered" });
  return `0x${hex(sig.slice(1))}${(V_OFFSET + sig[0]).toString(16)}`;
}

/** A cast hash with 0x, from one with or without it: "0x" + 40 hex matches, "at://…" doesn't. */
const castHash = (id: string) => {
  if (!/^(0x)?[0-9a-f]{40}$/i.test(id)) return null;
  return id.startsWith("0x") ? id : `0x${id}`;
};

/** "/bread", "bread" or a channel link ("https://farcaster.xyz/~/channel/bread") → "bread". */
export function channelId(raw: string | undefined) {
  // The link's start, then a leading slash: "warpcast.com/~/channel/" and "/" go, "bread" stays.
  const v = (raw ?? "").trim().replace(/^https?:\/\/(www\.)?(farcaster\.xyz|warpcast\.com)\/~\/channel\//i, "").replace(/^\//, "");
  return v || null;
}

async function user(fid: number): Promise<User | null> {
  const r = await neynar<{ users?: User[] }>(`${API}/user/bulk/?fids=${fid}`, {}, "Farcaster profile");
  return r.users?.[0] ?? null;
}

export const farcaster: Provider = {
  network: "farcaster",
  oauth: {
    configured: () => Boolean(apiKey() && appFid() && appKey()),
    authUrl: async ({ state, redirect }) => {
      const signer = await neynar<Signer>(`${API}/signer/`, { method: "POST" }, "Farcaster signer");
      const deadline = Math.floor(Date.now() / 1000) + APPROVE_FOR_S;
      const signature = ethSign(keyRequestDigest(appFid(), signer.public_key, deadline), appKey());
      // Verify: the Farcaster app opens redirect_url after approval (the docs say it's meant for mobile apps). On a
      // computer the person approves on their phone, so the phone's browser opens it and the sign-in can't finish
      // there (it's tied to the computer's browser): that needs a page that waits for the signer instead.
      const back = `${redirect}?${new URLSearchParams({ state, code: signer.signer_uuid })}`;
      const reg = await neynar<Signer>(
        `${API}/signer/signed_key/`,
        { method: "POST", body: JSON.stringify({ signer_uuid: signer.signer_uuid, signature, app_fid: appFid(), deadline, redirect_url: back, sponsor: { sponsored_by_neynar: true } }) },
        "Farcaster signer",
      );
      if (!reg.signer_approval_url) throw new Error("Farcaster didn't give an approval link");
      return { url: reg.signer_approval_url, keep: { signer: signer.signer_uuid } };
    },
    exchange: async ({ code, input }): Promise<Account[]> => {
      // The signer kept at the start, so a made-up id in the link can't attach someone else's.
      const uuid = input.signer || code;
      if (input.signer && code && code !== input.signer) throw new PostError("Farcaster sign-in didn't match, try again");
      const s = await neynar<Signer>(`${API}/signer/?signer_uuid=${encodeURIComponent(uuid)}`, {}, "Farcaster signer");
      if (s.status !== "approved" || !s.fid) throw new PostError("Approve Capybaroar in the Farcaster app first");
      const u = await user(s.fid);
      return [{ accountId: String(s.fid), name: u?.display_name || u?.username || `fid ${s.fid}`, username: u?.username ?? null, avatar: u?.pfp_url ?? null, accessToken: s.signer_uuid, extra: { username: u?.username ?? null } }];
    },
  },
  refreshable: () => false,
  check: (p) => {
    if (Buffer.byteLength(p.text, "utf8") > BYTES) return `Farcaster casts are up to ${BYTES} bytes`;
    if (p.media.length > EMBEDS) return `Farcaster takes up to ${EMBEDS} files`;
    if (!p.text.trim() && !p.media.length) return "Farcaster casts need text or media";
    return null;
  },
  publish: async (s, fid, p) => {
    // Neynar drops a repeat with the same idem key, so a retry after a lost answer doesn't cast twice. Media urls are
    // signed and change between tries, so the key uses the file names.
    const idem = createHash("sha256")
      .update([s.accessToken, p.text, p.reply?.parent ?? "", ...p.media.map((m) => m.name)].join("\n"))
      .digest("hex")
      .slice(0, IDEM_LENGTH);
    // Verify: Farcaster keeps the url, not the file. The app's media links are signed for an hour, so pictures need
    // a lasting public link to stay up.
    const body: Record<string, unknown> = { signer_uuid: s.accessToken, text: p.text, idem };
    if (p.media.length) body.embeds = p.media.map((m) => ({ url: m.url }));
    if (p.reply) {
      const parent = castHash(p.reply.parent);
      if (!parent) throw new PostError("This thread's first cast wasn't kept, so the rest can't follow it");
      Object.assign(body, { parent, parent_author_fid: Number(fid) });
    } else {
      const channel = channelId(p.settings.channel);
      if (channel) body.channel_id = channel;
    }
    await p.sending?.();
    const r = await neynar<{ success?: boolean; cast?: { hash: string } }>(`${API}/cast/`, { method: "POST", body: JSON.stringify(body) }, "Farcaster cast");
    if (!r.cast?.hash) throw new Error("Farcaster cast: no hash came back");
    const username = typeof s.extra.username === "string" ? s.extra.username : null;
    // Verify: farcaster.xyz links a cast by the first 10 characters of its hash.
    return { id: r.cast.hash, url: username ? `https://farcaster.xyz/${username}/${r.cast.hash.slice(0, SHORT_HASH)}` : null };
  },
  unpublishable: (_s, r) => (castHash(r.id) ? null : "Capybaroar didn't keep this cast's id"),
  // The idem key above drops a repeat. Verify: how long Neynar remembers it; half an hour is taken as safe.
  outcome: async (_s, _fid, _p, asked) => (Date.now() - asked.at.getTime() < 30 * 60000 ? "none" : null),
  unpublish: async (s, _fid, r) => {
    await neynar(`${API}/cast/`, { method: "DELETE", body: JSON.stringify({ signer_uuid: s.accessToken, target_hash: castHash(r.id) }) }, "Farcaster delete");
  },
  followers: async (_s: Secret, fid) => (await user(Number(fid)))?.follower_count ?? null,
};
