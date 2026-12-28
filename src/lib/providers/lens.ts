import { randomUUID } from "node:crypto";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { AuthError, PostError, call, isVideo, sleep, type Account, type MediaFile, type Provider } from "./types";

// Lens (Lens Protocol v3, lens.xyz/docs): Capybaroar posts as an Account Manager. Its manager wallet (LENS_MANAGER_KEY)
// signs in for an account through the API's accountManager challenge, so no one signs anything per post. Each person
// adds Capybaroar's manager address to their Lens account once (in their Lens app, a wallet signature), and keeps
// signless on, so the Lens API sends the post on chain for them. Without signless the API hands back a transaction to
// sign and pay for on Lens Chain, which Capybaroar doesn't do: that post fails with a plain reason.
// Files and the post's metadata go to Grove, Lens's storage (immutable, public, no account needed).
const API = "https://api.lens.xyz/graphql";
const GROVE = "https://api.grove.storage/?chain_id=232";
const app = () => process.env.LENS_APP ?? "";
// A leading "0x" is dropped: "0xab12" → "ab12". https://regex101.com/?regex=%5E0x
const managerKey = () => (process.env.LENS_MANAGER_KEY ?? "").replace(/^0x/, "");
/** The Lens API wants the app's domain as Origin; the Server API Key lifts its rate limits for server calls. */
// A trailing slash is dropped: "https://x.com/" → "https://x.com". https://regex101.com/?regex=%5C%2F%24
const origin = () => (process.env.LENS_ORIGIN || process.env.APP_URL || "").replace(/\/$/, "");

// Verify: Lens itself sets no length; Hey shows up to 5000 characters for most accounts.
const LIMIT = 5000;
/** Files on one post: the main one and attachments. Verify: Hey shows up to 8. */
const FILES = 8;
/** How long publish waits for the post to be indexed (to learn its id and link), and how often it asks. */
const INDEX_WAIT_MS = 20000;
const INDEX_EVERY_MS = 2000;
/** An address is the last 20 bytes of the keccak of the public key (without its 0x04 lead byte). */
const ADDRESS_FROM = 12;
const V_OFFSET = 27;
/** EIP-55: a letter is a capital when its hex digit in the hash is 8 or more. */
const CAPITAL_FROM = 8;
const HEX = 16;

const hex = (b: Uint8Array) => Buffer.from(b).toString("hex");
const utf8 = (s: string) => new TextEncoder().encode(s);

/** An address with EIP-55 capitals. */
function checksum(addr: string) {
  // Without "0x": "0xab" → "ab". https://regex101.com/?regex=%5E0x
  const a = addr.toLowerCase().replace(/^0x/, "");
  const h = hex(keccak_256(utf8(a)));
  return `0x${[...a].map((c, i) => (parseInt(h[i], HEX) >= CAPITAL_FROM ? c.toUpperCase() : c)).join("")}`;
}

/** The wallet address of a private key (hex). */
export function addressOf(key: string) {
  const pub = secp256k1.getPublicKey(Buffer.from(key, "hex"), false).slice(1);
  return checksum(hex(keccak_256(pub).slice(ADDRESS_FROM)));
}

/** EIP-191 personal_sign: what a wallet does when it signs a sign-in message. 0x + r, s and v. */
export function personalSign(message: string, key: string) {
  const body = utf8(message);
  const digest = keccak_256(Uint8Array.from(Buffer.concat([utf8(`\x19Ethereum Signed Message:\n${body.length}`), body])));
  const sig = secp256k1.sign(digest, Buffer.from(key, "hex"), { prehash: false, format: "recovered" });
  return `0x${hex(sig.slice(1))}${(V_OFFSET + sig[0]).toString(HEX)}`;
}

type GqlError = { message: string; extensions?: { code?: string } };

async function gql<T>(query: string, variables: Record<string, unknown>, what: string, token?: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Origin: origin() };
  if (process.env.LENS_SERVER_KEY) headers["x-lens-app"] = process.env.LENS_SERVER_KEY;
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await call<{ data?: T; errors?: GqlError[] }>(API, { method: "POST", headers, body: JSON.stringify({ query, variables }) }, { what });
  const e = r.errors?.[0];
  if (e) {
    const code = e.extensions?.code ?? "";
    if (code === "UNAUTHENTICATED") throw new AuthError(`${what}: ${e.message}`);
    // The API's own wording for a refused request: "Bad request - Origin header is missing" matches. https://regex101.com/?regex=bad%20request&flags=i
    if (code === "BAD_USER_INPUT" || code === "FORBIDDEN" || /bad request/i.test(e.message)) throw new PostError(`${what}: ${e.message}`);
    throw new Error(`${what}: ${e.message}`);
  }
  if (!r.data) throw new Error(`${what}: no answer`);
  return r.data;
}

/** Signs in as the account's manager. Returns the access token (10 minutes), so each run signs in afresh. */
async function login(account: string): Promise<string> {
  const manager = addressOf(managerKey());
  const notManager = () => new AuthError(`Add ${manager} as a manager of your Lens account, then reconnect`);
  const ch = await gql<{ challenge: { id: string; text: string } }>(
    "mutation ($r: ChallengeRequest!) { challenge(request: $r) { id text } }",
    { r: { accountManager: { app: app(), account, manager } } },
    "Lens sign-in",
  ).catch((e) => {
    if (e instanceof PostError) throw notManager();
    throw e;
  });
  const a = await gql<{ authenticate: { __typename: string; accessToken?: string; reason?: string } }>(
    `mutation ($r: SignedAuthChallenge!) { authenticate(request: $r) { __typename
      ... on AuthenticationTokens { accessToken } ... on WrongSignerError { reason } ... on ExpiredChallengeError { reason } ... on ForbiddenError { reason } } }`,
    { r: { id: ch.challenge.id, signature: personalSign(ch.challenge.text, managerKey()) } },
    "Lens sign-in",
  );
  if (a.authenticate.__typename === "ExpiredChallengeError") throw new Error(`Lens sign-in: ${a.authenticate.reason}`);
  if (!a.authenticate.accessToken) throw notManager();
  return a.authenticate.accessToken;
}

/** "stani", "@stani", "lens/stani", a hey.xyz profile link or an account address → the request to find it. */
export function accountRef(raw: string): { address: string } | { username: { localName: string } } {
  // Drops a profile link's start, "@", "lens/" and anything after a slash: "https://hey.xyz/u/stani/posts" → "stani".
  // https://regex101.com/?regex=%5Ehttps%3F%3A%5C%2F%5C%2F(www%5C.)%3Fhey%5C.xyz%5C%2Fu%5C%2F
  const v = (raw ?? "").trim().replace(/^https?:\/\/(www\.)?hey\.xyz\/u\//i, "").replace(/^@/, "").replace(/^lens\//i, "").replace(/\/.*$/, "");
  // An address: "0x" and 40 hex. https://regex101.com/?regex=%5E0x%5B0-9a-fA-F%5D%7B40%7D%24
  if (/^0x[0-9a-fA-F]{40}$/.test(v)) return { address: v };
  // A Lens username: "stani" or "lens_fan2" match, "a b" doesn't. https://regex101.com/?regex=%5E%5Ba-z0-9_%5D%2B%24
  if (!/^[a-z0-9_]+$/i.test(v)) throw new PostError("Enter your Lens username or account address");
  return { username: { localName: v.toLowerCase() } };
}

type LensAccount = { address: string; username?: { localName: string } | null; metadata?: { name?: string | null; picture?: string | null } | null };

/** Puts a file or JSON on Grove; returns its lens:// uri. */
async function grove(body: BodyInit, mime: string, what: string) {
  const r = await call<{ uri: string }>(GROVE, { method: "POST", headers: { "Content-Type": mime }, body }, { what });
  return r.uri;
}

/** Lens post metadata (v3 standard): text only, or a picture or video first with the other files as attachments. */
export function metadata(text: string, files: { uri: string; m: MediaFile }[]) {
  const content = text.trim() ? { content: text } : {};
  const base = { id: randomUUID(), locale: "en", ...content };
  if (!files.length) return { $schema: "https://json-schemas.lens.dev/posts/text-only/3.0.0.json", lens: { ...base, mainContentFocus: "TEXT_ONLY" } };
  const item = (f: { uri: string; m: MediaFile }) => ({ item: f.uri, type: f.m.mime, ...(f.m.alt ? { altTag: f.m.alt } : {}) });
  const [first, ...rest] = files;
  const attachments = rest.length ? { attachments: rest.map(item) } : {};
  if (isVideo(first.m)) return { $schema: "https://json-schemas.lens.dev/posts/video/3.0.0.json", lens: { ...base, mainContentFocus: "VIDEO", video: item(first), ...attachments } };
  return { $schema: "https://json-schemas.lens.dev/posts/image/3.0.0.json", lens: { ...base, mainContentFocus: "IMAGE", image: item(first), ...attachments } };
}

const RESULT = `__typename ... on PostResponse { hash } ... on DeletePostResponse { hash } ... on SponsoredTransactionRequest { reason }
  ... on SelfFundedTransactionRequest { reason } ... on TransactionWillFail { reason } ... on PostOperationValidationFailed { reason }`;
type Result = { __typename: string; hash?: string; reason?: string };

/** The tx hash, or why it can't go out from here. */
function sent(r: Result, what: string) {
  if (r.hash) return r.hash;
  if (r.__typename === "SponsoredTransactionRequest" || r.__typename === "SelfFundedTransactionRequest") throw new PostError(`${what}: turn on signless for your Lens account (${r.reason})`);
  throw new PostError(`${what}: ${r.reason ?? r.__typename}`);
}

/** The post a transaction made, once indexed. */
async function postOf(txHash: string) {
  const r = await gql<{ post: { id?: string; slug?: string } | null }>("query ($r: PostRequest!) { post(request: $r) { ... on Post { id slug } } }", { r: { txHash } }, "Lens post");
  return r.post?.id ? { id: r.post.id, slug: r.post.slug ?? r.post.id } : null;
}

/** Waits for the post to be indexed. Never throws: null when it isn't there in time. */
async function indexed(txHash: string, waited = 0): Promise<{ id: string; slug: string } | null> {
  const p = await postOf(txHash).catch(() => null);
  if (p || waited >= INDEX_WAIT_MS) return p;
  await sleep(INDEX_EVERY_MS);
  return indexed(txHash, waited + INDEX_EVERY_MS);
}

/** A post id as publish returned it: the post's own id, or "tx:<hash>" when it wasn't indexed yet. */
async function postId(id: string) {
  if (!id.startsWith("tx:")) return id;
  const p = await postOf(id.slice("tx:".length));
  if (!p) throw new Error("Lens hasn't indexed this post yet, try again");
  return p.id;
}

export const lens: Provider = {
  network: "lens",
  form: {
    configured: () => Boolean(app() && managerKey() && origin()),
    fields: [{ key: "account", label: "Lens username", placeholder: "yourname, or your account address" }],
    connect: async (v): Promise<Account[]> => {
      const r = await gql<{ account: LensAccount | null }>(
        "query ($r: AccountRequest!) { account(request: $r) { address username { localName } metadata { name picture } } }",
        { r: accountRef(v.account) },
        "Lens account",
      );
      if (!r.account) throw new PostError("No Lens account by that name");
      const token = await login(r.account.address);
      const me = await gql<{ me: { isSignless: boolean } }>("query { me { isSignless } }", {}, "Lens account", token);
      if (!me.me.isSignless) throw new PostError("Turn on signless for your Lens account first");
      const name = r.account.username?.localName ?? null;
      return [{ accountId: r.account.address, name: r.account.metadata?.name || name || r.account.address, username: name, avatar: r.account.metadata?.picture ?? null, accessToken: "manager", extra: { username: name } }];
    },
  },
  refreshable: () => false,
  check: (p) => {
    if ([...p.text].length > LIMIT) return `Lens posts are up to ${LIMIT} characters`;
    if (p.media.length > FILES) return `Lens takes up to ${FILES} files`;
    if (!p.text.trim() && !p.media.length) return "Lens posts need text or media";
    return null;
  },
  publish: async (_s, account, p) => {
    const token = await login(account);
    // Content-addressed storage: a retry stores the same files again, which is harmless.
    const files = await Promise.all(p.media.map(async (m) => ({ uri: await grove(new Uint8Array(await m.bytes()), m.mime, "Lens upload"), m })));
    const contentUri = await grove(JSON.stringify(metadata(p.text, files)), "application/json", "Lens upload");
    const request: Record<string, unknown> = { contentUri };
    if (p.reply) request.commentOn = { post: await postId(p.reply.parent) };
    await p.sending?.();
    const r = await gql<{ post: Result }>(`mutation ($r: CreatePostRequest!) { post(request: $r) { ${RESULT} } }`, { r: request }, "Lens post", token);
    const hash = sent(r.post, "Lens post");
    // It's out from here on: a slow index only means the link comes later.
    const post = await indexed(hash);
    if (!post) return { id: `tx:${hash}`, url: null, note: "Lens hadn't indexed the post yet, so there's no link" };
    return { id: post.id, url: `https://hey.xyz/posts/${post.slug}` };
  },
  unpublish: async (_s, account, r) => {
    const token = await login(account);
    const post = await postId(r.id);
    const res = await gql<{ deletePost: Result }>(`mutation ($r: DeletePostRequest!) { deletePost(request: $r) { ${RESULT} } }`, { r: { post } }, "Lens delete", token);
    sent(res.deletePost, "Lens delete");
  },
  followers: async (_s, account) => {
    const r = await gql<{ accountStats: { graphFollowStats: { followers: number } } | null }>(
      "query ($r: AccountStatsRequest!) { accountStats(request: $r) { graphFollowStats { followers } } }",
      { r: { account } },
      "Lens followers",
    );
    return r.accountStats?.graphFollowStats.followers ?? null;
  },
};
