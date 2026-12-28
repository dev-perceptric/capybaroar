import { failure, Refused, certain, AuthError, PostError, call, isVideo, qs, type Account, type MediaFile, type Provider, type Publishable, type Secret } from "./types";

// Vimeo: OAuth 2 + API 3.4. The video goes up with tus (our file links last an hour; a pull upload needs a link
// that works for 24). Tokens from sign-in don't expire, so there is no refresh. Uploading needs the app to have
// upload access: paid Vimeo accounts get it on their own, free ones ask for it in the app's settings.
const API = "https://api.vimeo.com";
const id = () => process.env.VIMEO_CLIENT_ID ?? "";
const secret = () => process.env.VIMEO_CLIENT_SECRET ?? "";
const basic = () => `Basic ${Buffer.from(`${id()}:${secret()}`).toString("base64")}`;
const ACCEPT = { Accept: "application/vnd.vimeo.*+json;version=3.4" };
const auth = (token: string) => ({ ...ACCEPT, Authorization: `Bearer ${token}` });
const json = (token: string) => ({ ...auth(token), "Content-Type": "application/json" });

// Verify: Vimeo's title and description limits (128 and 5,000 here) aren't in the API reference.
const TITLE_MAX = 128;
const TEXT_MAX = 5000;
const PRIVACY = new Set(["anybody", "unlisted", "nobody"]);
/** tus chunks: a big file goes up in pieces, each answered with how much Vimeo has. */
const CHUNK = 134_217_728;
const CHUNK_TIMEOUT = 1_800_000;
const NO_CONTENT = 204;
/** Characters of an error answer worth showing. */
const ERROR_TEXT = 300;

type User = { uri: string; name: string; link?: string; pictures?: { sizes?: { width?: number; link: string }[] } | null; metadata?: { connections?: { followers?: { total?: number } } } };
type Video = { uri: string; link?: string; upload?: { upload_link?: string } };

// The number at the end of an API path. Matches "/videos/123" (the "123"); rejects "/videos/abc".
// https://regex101.com/?regex=(%5Cd%2B)%24&testString=%2Fvideos%2F123
const LAST_NUMBER = /(\d+)$/;
const idOf = (uri: string) => LAST_NUMBER.exec(uri)?.[1] ?? uri;

// Slashes at the end of a link. Matches "https://vimeo.com/jo/" (the "/"); rejects "https://vimeo.com/jo".
// https://regex101.com/?regex=%5C%2F%2B%24&testString=https%3A%2F%2Fvimeo.com%2Fjo%2F
const TRAILING_SLASH = /\/+$/;

/** The video's settings as Vimeo takes them: title, description and who can watch. */
export function details(p: Pick<Publishable, "text" | "settings">) {
  const view = PRIVACY.has(p.settings.privacy) ? p.settings.privacy : "anybody";
  return { name: (p.settings.title ?? "").trim(), description: p.text, privacy: { view } };
}

export function vimeoTextProblem(p: Pick<Publishable, "text" | "settings">): string | null {
  const title = (p.settings.title ?? "").trim();
  if (!title) return "Vimeo videos need a title";
  if (title.length > TITLE_MAX) return "Vimeo titles are up to 128 characters";
  if (p.text.length > TEXT_MAX) return "Vimeo descriptions are up to 5,000 characters";
  return null;
}

export function vimeoProblem(p: Pick<Publishable, "text" | "settings" | "media">): string | null {
  if (p.media.length !== 1 || !isVideo(p.media[0])) return "Vimeo needs one video";
  return vimeoTextProblem(p);
}

/** Sends the file to the tus link from offset 0 in chunks; each answer says how far Vimeo has it. */
async function tus(link: string, bytes: Buffer, from = 0): Promise<void> {
  if (from >= bytes.length) return;
  const piece = bytes.subarray(from, from + CHUNK);
  const res = await fetch(link, {
    method: "PATCH",
    headers: { "Tus-Resumable": "1.0.0", "Upload-Offset": String(from), "Content-Type": "application/offset+octet-stream" },
    body: new Uint8Array(piece),
    signal: AbortSignal.timeout(CHUNK_TIMEOUT),
  });
  if (res.status !== NO_CONTENT && !res.ok) throw failure(res.status, `Vimeo upload: ${res.status} ${(await res.text()).slice(0, ERROR_TEXT)}`);
  const at = Number(res.headers.get("Upload-Offset"));
  if (!Number.isFinite(at) || at <= from) throw new Error("Vimeo upload: the upload didn't move forward; will retry");
  return tus(link, bytes, at);
}

const remove = (s: Secret, videoId: string) => call(`${API}/videos/${encodeURIComponent(videoId)}`, { method: "DELETE", headers: auth(s.accessToken) }, { what: "Vimeo delete" });

async function upload(s: Secret, m: MediaFile, p: Publishable): Promise<Video> {
  const bytes = await m.bytes();
  const v = await call<Video>(
    `${API}/me/videos`,
    { method: "POST", headers: json(s.accessToken), body: JSON.stringify({ upload: { approach: "tus", size: String(bytes.length) }, ...details(p) }) },
    { what: "Vimeo upload" },
  );
  if (!v.upload?.upload_link) throw new Error("Vimeo upload: no upload link came back");
  try {
    await p.sending?.();
    await tus(v.upload.upload_link, bytes);
  } catch (e) {
    // The empty video would stay on the account and a retry would add another: take it away first.
    const removed = await remove(s, idOf(v.uri)).then(() => true, () => false);
    if (!removed || certain(e)) throw e;
    throw new Refused(e instanceof Error ? e.message : String(e));
  }
  return v;
}

const avatarOf = (u: User) => {
  const sizes = [...(u.pictures?.sizes ?? [])].sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
  return sizes[0]?.link ?? null;
};

export const vimeo: Provider = {
  network: "vimeo",
  oauth: {
    configured: () => Boolean(id() && secret()),
    authUrl: ({ state, redirect }) => `${API}/oauth/authorize?${qs({ response_type: "code", client_id: id(), redirect_uri: redirect, state, scope: "public private upload edit delete" })}`,
    exchange: async ({ code, redirect }): Promise<Account[]> => {
      // Verify: the reference shows a JSON body; Vimeo's guides also show a form body.
      const t = await call<{ access_token: string; expires_on?: string | null; user?: User }>(
        `${API}/oauth/access_token`,
        { method: "POST", headers: { ...ACCEPT, Authorization: basic(), "Content-Type": "application/json" }, body: JSON.stringify({ grant_type: "authorization_code", code, redirect_uri: redirect }) },
        { what: "Vimeo sign-in" },
      );
      const u = t.user ?? (await call<User>(`${API}/me`, { headers: auth(t.access_token) }, { what: "Vimeo profile" }));
      return [
        {
          accountId: idOf(u.uri),
          name: u.name,
          username: u.link ? u.link.replace(TRAILING_SLASH, "").split("/").pop() : null,
          avatar: avatarOf(u),
          accessToken: t.access_token,
          expiresAt: t.expires_on ? new Date(t.expires_on) : null,
        },
      ];
    },
  },
  check: vimeoProblem,
  publish: async (s, _accountId, p) => {
    const problem = vimeoProblem(p);
    if (problem) throw new PostError(problem);
    const v = await upload(s, p.media[0], p);
    const videoId = idOf(v.uri);
    return { id: videoId, url: v.link ?? `https://vimeo.com/${videoId}` };
  },
  // PATCH /videos/{id} (edit scope): title, description and who can watch.
  edit: async (s, _accountId, r, p) => {
    const problem = vimeoTextProblem(p);
    if (problem) throw new PostError(problem);
    await call(`${API}/videos/${encodeURIComponent(r.id)}`, { method: "PATCH", headers: json(s.accessToken), body: JSON.stringify(details(p)) }, { what: "Vimeo edit" });
  },
  unpublish: async (s, _accountId, r) => {
    await remove(s, r.id);
  },
  revoke: async (s) => {
    await call(`${API}/tokens`, { method: "DELETE", headers: auth(s.accessToken) }, { what: "Vimeo sign-out" }).catch((e) => {
      if (!(e instanceof AuthError)) throw e;
    });
  },
  followers: async (s) => (await call<User>(`${API}/me?${qs({ fields: "metadata.connections.followers.total" })}`, { headers: auth(s.accessToken) }, { what: "Vimeo followers" })).metadata?.connections?.followers?.total ?? null,
};
