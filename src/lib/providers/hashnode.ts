import { failure, AuthError, NotFound, PostError, type Account, type Provider, type Publishable, type Secret } from "./types";

// Hashnode through its GraphQL API (gql.hashnode.com) with the person's Personal Access Token (Account settings,
// Developer, Generate new token), sent as the Authorization header with no prefix. The text goes out as Markdown.
// Since May 2026 every API call needs a Pro plan on the publication; without it Hashnode redirects the call to an
// announcement page. Hashnode has no upload in its API, so the cover is a link.

const API = "https://gql.hashnode.com";
const TIMEOUT_MS = 60000;
// Verify: Hashnode's tag limit per post (5 in its editor).
export const TAGS_MAX = 5;
const UNAUTHORIZED = 401;
const HUNDRED = 100;
/** 3xx: a redirect. */
const REDIRECT_CLASS = 3;
const NEEDS_PRO = "Hashnode's API needs a Pro plan on this publication (Billing, Upgrade to Pro in your blog dashboard)";

type GqlError = { message?: string; extensions?: { code?: string } };

/** One GraphQL call. Errors come back with status 200: UNAUTHENTICATED → AuthError, NOT_FOUND → NotFound,
 *  a refused input or permission → PostError, anything else → Error (retry). */
export async function gql<T>(token: string, query: string, variables: Record<string, unknown> = {}, what = "Hashnode"): Promise<T> {
  const res = await fetch(API, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables }),
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await res.text();
  let body: { data?: T; errors?: GqlError[] } | null = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  // Verify: a call without Pro is answered with a redirect (seen on calls without a token, May 2026).
  if (res.type === "opaqueredirect" || Math.floor(res.status / HUNDRED) === REDIRECT_CLASS || (res.ok && !body)) throw new PostError(`${what}: ${NEEDS_PRO}`);
  const e = body?.errors?.[0];
  if (e) {
    const msg = `${what}: ${e.message ?? "failed"}`;
    const code = e.extensions?.code ?? "";
    if (code === "UNAUTHENTICATED") throw new AuthError(msg);
    if (code === "NOT_FOUND") throw new NotFound(msg);
    if (["FORBIDDEN", "BAD_USER_INPUT", "GRAPHQL_VALIDATION_FAILED", "BAD_REQUEST"].includes(code)) throw new PostError(msg);
    throw new Error(msg);
  }
  if (res.status === UNAUTHORIZED) throw new AuthError(`${what}: ${res.status}`);
  if (!res.ok || !body?.data) throw failure(res.ok ? 500 : res.status, `${what}: ${res.status} ${res.statusText}`.trim());
  return body.data;
}

/** "https://blog.example.com/", "blog.example.com" → "blog.example.com". */
export function hostOf(raw: string): string {
  const v = (raw ?? "").trim();
  try {
    return new URL(v.includes("://") ? v : `https://${v}`).host.toLowerCase();
  } catch {
    throw new PostError("Enter your blog's address, like you.hashnode.dev");
  }
}

/** "Web Dev" → { slug: "web-dev", name: "Web Dev" }. Hashnode finds the tag by slug, or makes it. */
export function tagsOf(v: string | undefined) {
  const names = [...new Set((v ?? "").split(",").map((t) => t.trim()).filter(Boolean))];
  // Runs of anything but letters and digits become one dash: "C# / .NET" → "c-net". https://regex101.com/?regex=%5B%5Ea-z0-9%5D%2B&flags=g&testString=c%23%20%2F%20.net
  const slug = (n: string) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").split("-").filter(Boolean).join("-");
  return names.map((name) => ({ slug: slug(name), name })).filter((t) => t.slug);
}

const isLink = (v: string) => {
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
};

const LINKS = [["cover", "Cover image link"], ["canonical_url", "Original URL"]] as const;

function problem(p: Pick<Publishable, "settings" | "media">): string | null {
  const s = p.settings;
  if (!(s.title ?? "").trim()) return "Hashnode posts need a title";
  if (p.media.length) return "Hashnode takes a cover as a link, in Cover image link";
  if (tagsOf(s.tags).length > TAGS_MAX) return `Hashnode takes ${TAGS_MAX} tags at most`;
  const bad = LINKS.find(([k]) => (s[k] ?? "").trim() && !isLink(s[k].trim()));
  return bad ? `${bad[1]} must be an https:// link` : null;
}

/** The fields publishPost and updatePost share. Emptied settings are sent as null. Verify: that null clears them on update. */
export function postInput(p: Pick<Publishable, "text" | "settings">) {
  const opt = (k: string) => (p.settings[k] ?? "").trim() || null;
  const cover = opt("cover");
  return {
    title: opt("title"),
    subtitle: opt("subtitle"),
    contentMarkdown: p.text,
    tags: tagsOf(p.settings.tags),
    originalArticleURL: opt("canonical_url"),
    coverImageOptions: cover ? { coverImageURL: cover } : null,
  };
}

const ME = "me { id username name profilePicture followersCount }";
type Me = { id: string; username: string; name?: string; profilePicture?: string | null; followersCount?: number };
type Pub = { id: string; title: string; url: string; favicon?: string | null };

const publicationOf = (s: Secret) => {
  const id = s.extra.publicationId;
  if (typeof id !== "string" || !id) throw new AuthError("Hashnode blog is missing; reconnect the channel");
  return id;
};

export const hashnode: Provider = {
  network: "hashnode",
  form: {
    configured: () => true,
    fields: [
      { key: "token", label: "Personal access token", placeholder: "Account settings, Developer, Generate new token", secret: true },
      { key: "host", label: "Blog address", placeholder: "you.hashnode.dev. Your first blog if empty.", optional: true },
    ],
    connect: async (values): Promise<Account[]> => {
      const token = (values.token ?? "").trim();
      if (!token) throw new PostError("Enter a Hashnode personal access token");
      const host = (values.host ?? "").trim() ? hostOf(values.host) : null;
      const signIn = (e: unknown) => {
        if (e instanceof AuthError) throw new PostError("Hashnode didn't accept that token");
        throw e;
      };
      let me: Me;
      let pub: Pub | null;
      if (host) {
        const r = await gql<{ me: Me; publication: Pub | null }>(token, `query($host: String!) { ${ME} publication(host: $host) { id title url favicon } }`, { host }, "Hashnode sign-in").catch(signIn);
        me = r.me;
        pub = r.publication;
      } else {
        const r = await gql<{ me: Me & { publications: { edges: { node: Pub }[] } } }>(token, `{ me { id username name profilePicture followersCount publications(first: 1) { edges { node { id title url favicon } } } } }`, {}, "Hashnode sign-in").catch(signIn);
        me = r.me;
        pub = r.me.publications.edges[0]?.node ?? null;
      }
      if (!pub) throw new PostError(host ? `No Hashnode blog at ${host}` : "This Hashnode account has no blog yet");
      return [{ accountId: pub.id, name: pub.title, username: me.username, avatar: pub.favicon || me.profilePicture || null, accessToken: token, extra: { publicationId: pub.id, host: hostOf(pub.url) } }];
    },
  },
  check: (p) => problem(p),
  publish: async (s, _accountId, p) => {
    const why = problem(p);
    if (why) throw new PostError(why);
    const input = { ...postInput(p), publicationId: publicationOf(s) };
    await p.sending?.();
    const r = await gql<{ publishPost: { post: { id: string; url?: string } } }>(s.accessToken, "mutation($input: PublishPostInput!) { publishPost(input: $input) { post { id url } } }", { input }, "Hashnode post");
    return { id: r.publishPost.post.id, url: r.publishPost.post.url ?? null };
  },
  // updatePost: title, subtitle, text, tags, original URL and cover.
  edit: async (s, _accountId, r, p) => {
    const why = problem({ ...p, media: [] });
    if (why) throw new PostError(why);
    await gql(s.accessToken, "mutation($input: UpdatePostInput!) { updatePost(input: $input) { post { id } } }", { input: { id: r.id, ...postInput(p) } }, "Hashnode edit");
  },
  unpublish: async (s, _accountId, r) => {
    await gql(s.accessToken, "mutation($input: RemovePostInput!) { removePost(input: $input) { post { id } } }", { input: { id: r.id } }, "Hashnode delete");
  },
  // The account's followers: Hashnode doesn't give a count for a blog.
  followers: async (s) => {
    const r = await gql<{ me: Me }>(s.accessToken, `{ ${ME} }`, {}, "Hashnode followers");
    return r.me.followersCount ?? null;
  },
};
