import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { BlockedAddress, safeFetch } from "../api/fetchSafe";
import { failure, AuthError, NotFound, PostError, form, isVideo, plainText, qs, sleep, type Account, type InboxItem, type MediaFile, type Provider, type Secret } from "./types";

// Mastodon: any server. The app is registered on that server the first time someone signs in with it.
// write:favourites is for likes in the Inbox; channels connected before it was added answer 403 there until reconnected.
// The server is the person's, so every call goes through safeFetch: public internet only, checked on the IP it
// connects to, port 443, with a hard deadline.

/** How calls reach the server. Tests point it at a fake fetch; the app never changes it. */
export const mastodonNet: { fetch: (url: string, init: RequestInit & { timeoutMs?: number }) => Promise<Response> } = { fetch: safeFetch };

/** One call to the server, with the same error mapping as call(): AuthError, PostError, NotFound or Error. */
async function call<T = Record<string, unknown>>(url: string, init: RequestInit & { timeoutMs?: number } = {}, opts: { what: string } = { what: "Mastodon" }): Promise<T> {
  let res: Response;
  try {
    res = await mastodonNet.fetch(url, { ...init, timeoutMs: init.timeoutMs ?? 60000 });
  } catch (e) {
    if (e instanceof BlockedAddress) throw new PostError(`${opts.what}: ${e.message}`);
    throw e;
  }
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (res.ok) return body as T;
  const msg = errorText(body) || `${res.status} ${res.statusText}`.trim();
  if (res.status === 401) throw new AuthError(`${opts.what}: ${msg}`);
  if (res.status === 400 || res.status === 403 || res.status === 422) throw new PostError(`${opts.what}: ${msg}`);
  if (res.status === 404) throw new NotFound(`${opts.what}: ${msg}`);
  throw failure(res.status, `${opts.what}: ${msg}`);
}

function errorText(body: unknown): string {
  if (!body) return "";
  if (typeof body === "string") return body.slice(0, 300);
  const b = body as Record<string, unknown>;
  const e = b.error as Record<string, unknown> | string | undefined;
  if (typeof e === "string") return String(b.error_description ?? b.message ?? e);
  if (e && typeof e === "object") return String(e.message ?? JSON.stringify(e)).slice(0, 300);
  return String(b.message ?? b.error_description ?? b.detail ?? b.title ?? JSON.stringify(b)).slice(0, 300);
}
const SCOPES = "read write:statuses write:media write:favourites";
const VISIBILITY = new Set(["public", "unlisted", "private"]);

/**
 * "https://Mastodon.social/", "@me@mastodon.social" or "mastodon.social" → "mastodon.social". A name only: no IP
 * address, and no port other than 443.
 */
export function normalize(raw: string) {
  let h = String(raw ?? "").trim().toLowerCase();
  h = h.replace(/^[a-z]+:\/\//, "");
  h = h.split(/[/?#]/)[0];
  if (h.includes("@")) h = h.slice(h.lastIndexOf("@") + 1);
  h = h.replace(/:443$/, "");
  // The last label starts with a letter, so no spelling of an IP address (1.2.3.4, 0x7f.1) gets through.
  if (!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]*$/.test(h) || isIP(h)) throw new PostError("Enter a Mastodon server, like mastodon.social");
  return h;
}

const instanceOf = (s: Secret) => {
  const i = s.extra?.instance;
  if (typeof i !== "string" || !i) throw new AuthError("Mastodon server is missing; reconnect the channel");
  try {
    return normalize(i);
  } catch {
    throw new AuthError("Mastodon server isn't valid; reconnect the channel");
  }
};

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

type Me = { id: string; username: string; display_name?: string; avatar?: string; followers_count?: number };
type MediaAttachment = { id: string; url: string | null };

async function upload(base: string, tok: string, m: MediaFile) {
  const fd = new FormData();
  fd.append("file", new Blob([new Uint8Array(await m.bytes())], { type: m.mime }), m.name);
  if (m.alt?.trim()) fd.append("description", m.alt.trim().slice(0, 1500));
  const r = await call<MediaAttachment>(`${base}/api/v2/media`, { method: "POST", headers: bearer(tok), body: fd, timeoutMs: 180000 }, { what: "Mastodon upload" });
  // 202 means the server is still processing it (videos, large pictures): wait until it has a url.
  let att = r;
  for (let i = 0; !att.url; i++) {
    if (i >= 60) throw new Error("Mastodon media is still processing; will retry");
    await sleep(isVideo(m) ? 5000 : 2000);
    att = await call<MediaAttachment>(`${base}/api/v1/media/${encodeURIComponent(r.id)}`, { headers: bearer(tok) }, { what: "Mastodon media status" });
  }
  return att.id;
}

/** A 404 from call() comes back as a plain Error; the post was deleted. */
const gone = (e: unknown) => e instanceof Error && !(e instanceof AuthError) && !(e instanceof PostError) && /\b404\b|not found/i.test(e.message);

type Status = {
  id: string;
  url?: string | null;
  uri: string;
  content: string;
  created_at: string;
  in_reply_to_id?: string | null;
  in_reply_to_account_id?: string | null;
  favourited?: boolean;
  visibility?: string;
  account: { id: string; acct: string; display_name?: string; avatar?: string };
};
type Notification = { id: string; type: string; created_at: string; status?: Status };

export const mastodon: Provider = {
  network: "mastodon",
  oauth: {
    configured: () => true,
    asks: [{ key: "instance", label: "Server", placeholder: "mastodon.social" }],
    authUrl: async ({ state, redirect, input }) => {
      const instance = normalize(input.instance);
      const app = await call<{ client_id: string; client_secret: string }>(
        `https://${instance}/api/v1/apps`,
        { method: "POST", body: form({ client_name: "Capybaroar", redirect_uris: redirect, scopes: SCOPES, website: "https://capybaroar.com" }) },
        { what: "Mastodon app" },
      );
      const url = `https://${instance}/oauth/authorize?${qs({ response_type: "code", client_id: app.client_id, redirect_uri: redirect, scope: SCOPES, state })}`;
      return { url, keep: { instance, client_id: app.client_id, client_secret: app.client_secret } };
    },
    exchange: async ({ code, redirect, input }): Promise<Account[]> => {
      const instance = normalize(input.instance);
      if (!input.client_id || !input.client_secret) throw new PostError("Mastodon sign-in expired; try again");
      const t = await call<{ access_token: string }>(
        `https://${instance}/oauth/token`,
        { method: "POST", body: form({ grant_type: "authorization_code", code, client_id: input.client_id, client_secret: input.client_secret, redirect_uri: redirect, scope: SCOPES }) },
        { what: "Mastodon sign-in" },
      );
      const me = await call<Me>(`https://${instance}/api/v1/accounts/verify_credentials`, { headers: bearer(t.access_token) }, { what: "Mastodon profile" });
      return [
        {
          accountId: `${me.id}@${instance}`,
          name: me.display_name || me.username,
          username: `${me.username}@${instance}`,
          avatar: me.avatar ?? null,
          accessToken: t.access_token,
          refreshToken: null,
          expiresAt: null,
          extra: { instance },
        },
      ];
    },
  },
  refreshable: () => false,
  // Verify: 500 characters and 4 attachments are the defaults; some servers allow more.
  check: (p) =>
    [...p.text].length > 500 ? "Mastodon posts are up to 500 characters" : p.media.length > 4 ? "Mastodon takes up to 4 files" : !p.text.trim() && !p.media.length ? "Mastodon posts need text or media" : null,
  publish: async (s, accountId, p) => {
    const base = `https://${instanceOf(s)}`;
    const tok = s.accessToken;
    const ids: string[] = [];
    for (const m of p.media.slice(0, 4)) ids.push(await upload(base, tok, m));
    const visibility = VISIBILITY.has(p.settings.visibility) ? p.settings.visibility : "public";
    const spoiler = p.settings.spoiler?.trim();
    // Mastodon drops a repeat with the same Idempotency-Key for an hour, so a retry after a lost response doesn't post twice.
    // Media urls are signed and change between tries, so the key uses the file names instead.
    const key = createHash("sha256")
      .update([accountId, p.text, visibility, spoiler ?? "", p.reply?.parent ?? "", ...p.media.map((m) => m.name)].join("\n"))
      .digest("hex");
    await p.sending?.();
    const r = await call<{ id: string; url?: string | null; uri: string }>(
      `${base}/api/v1/statuses`,
      {
        method: "POST",
        headers: { ...bearer(tok), "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({ status: p.text, media_ids: ids, visibility, ...(spoiler ? { spoiler_text: spoiler } : {}), ...(p.reply ? { in_reply_to_id: p.reply.parent } : {}) }),
      },
      { what: "Mastodon post" },
    );
    return { id: r.id, url: r.url ?? r.uri };
  },
  // A repeat within the hour is dropped by the key above, so sending again is safe until then.
  outcome: async (_s, _accountId, _p, asked) => (Date.now() - asked.at.getTime() < 50 * 60000 ? "none" : null),
  unpublish: async (s, _accountId, r) => {
    await call(`https://${instanceOf(s)}/api/v1/statuses/${encodeURIComponent(r.id)}`, { method: "DELETE", headers: bearer(s.accessToken) }, { what: "Mastodon delete" });
  },
  // PUT /api/v1/statuses/:id (write:statuses) changes the text and the content warning; visibility can't change.
  // The edit replaces the attachments with media_ids, so the post is read first and its files are sent back as they are.
  edit: async (s, _accountId, r, p) => {
    if ([...p.text].length > 500) throw new PostError("Mastodon posts are up to 500 characters");
    if (!p.text.trim() && !r.media) throw new PostError("Mastodon posts need text or media");
    const url = `https://${instanceOf(s)}/api/v1/statuses/${encodeURIComponent(r.id)}`;
    const cur = await call<{ media_attachments?: { id: string }[]; sensitive?: boolean; spoiler_text?: string; language?: string | null; poll?: unknown }>(url, { headers: bearer(s.accessToken) }, { what: "Mastodon post" });
    if (cur.poll) throw new PostError("This Mastodon post has a poll. Edit it on Mastodon.");
    const spoiler = (p.settings.spoiler ?? "").trim();
    // A content warning hides the files too; taking one off shows them again, otherwise the post keeps its setting.
    const sensitive = spoiler ? true : cur.spoiler_text ? false : Boolean(cur.sensitive);
    await call(
      url,
      {
        method: "PUT",
        headers: { ...bearer(s.accessToken), "Content-Type": "application/json" },
        body: JSON.stringify({ status: p.text, spoiler_text: spoiler, sensitive, media_ids: (cur.media_attachments ?? []).map((m) => m.id), ...(cur.language ? { language: cur.language } : {}) }),
      },
      { what: "Mastodon edit" },
    );
  },
  followers: async (s) => {
    const me = await call<Me>(`https://${instanceOf(s)}/api/v1/accounts/verify_credentials`, { headers: bearer(s.accessToken) }, { what: "Mastodon followers" });
    return me.followers_count ?? null;
  },
  postStats: async (s, _accountId, remoteId) => {
    type Status = { favourites_count?: number; reblogs_count?: number; replies_count?: number };
    const r = await call<Status>(`https://${instanceOf(s)}/api/v1/statuses/${encodeURIComponent(remoteId)}`, { headers: bearer(s.accessToken) }, { what: "Mastodon post stats" }).catch((e) => {
      if (gone(e)) return null;
      throw e;
    });
    if (!r) return {};
    return { likes: r.favourites_count ?? null, shares: r.reblogs_count ?? null, comments: r.replies_count ?? null };
  },
  inbox: {
    // Mentions (replies to us are mentions too). The cursor is the newest notification id: min_id reads the ones
    // right after it, 40 at a time, up to 5 pages a round.
    fetch: async (s, accountId, q) => {
      const base = `https://${instanceOf(s)}`;
      const me = accountId.split("@")[0];
      const items: InboxItem[] = [];
      let cursor = q.cursor;
      for (let page = 0; page < 5; page++) {
        const params = new URLSearchParams({ limit: "40" });
        params.append("types[]", "mention");
        if (cursor) params.set("min_id", cursor);
        const list = await call<Notification[]>(`${base}/api/v1/notifications?${params}`, { headers: bearer(s.accessToken) }, { what: "Mastodon notifications" });
        if (!list.length) break;
        for (const n of list) {
          const st = n.status;
          if (n.type !== "mention" || !st) continue;
          const at = new Date(st.created_at);
          if (at < q.since) continue;
          const toUs = st.in_reply_to_account_id === me;
          items.push({
            networkId: st.id,
            // A private mention is Mastodon's direct message.
            kind: st.visibility === "direct" ? "dm" : toUs ? "reply" : "mention",
            threadId: st.in_reply_to_id ? null : st.id,
            parentId: st.in_reply_to_id ?? null,
            postRemoteId: toUs ? (st.in_reply_to_id ?? null) : null,
            url: st.url ?? st.uri,
            authorId: st.account.id,
            authorName: st.account.display_name || st.account.acct,
            authorHandle: st.account.acct,
            authorAvatar: st.account.avatar ?? null,
            text: plainText(st.content),
            createdAt: at,
            mine: st.account.id === me,
            liked: Boolean(st.favourited),
            extra: { visibility: st.visibility ?? "public" },
          });
        }
        // Newest first: the first one is the newest. Without a cursor (the first read) one page is enough.
        cursor = list[0].id;
        if (!q.cursor || list.length < 40) break;
      }
      return { items, cursor };
    },
    // A reply starts with the author's handle, so they're told about it, and keeps the visibility it answers
    // (a direct message stays direct).
    reply: async (s, _accountId, to, text) => {
      const base = `https://${instanceOf(s)}`;
      const handle = to.authorHandle ? `@${to.authorHandle}` : "";
      const status = handle && !text.includes(handle) ? `${handle} ${text}` : text;
      const r = await call<{ id: string; url?: string | null; uri: string }>(
        `${base}/api/v1/statuses`,
        { method: "POST", headers: { ...bearer(s.accessToken), "Content-Type": "application/json" }, body: JSON.stringify({ status, in_reply_to_id: to.networkId, visibility: VISIBILITY.has(to.extra.visibility) || to.extra.visibility === "direct" ? to.extra.visibility : "public" }) },
        { what: "Mastodon reply" },
      );
      return { id: r.id, url: r.url ?? r.uri };
    },
    like: async (s, _accountId, to, on) => {
      await call(`https://${instanceOf(s)}/api/v1/statuses/${encodeURIComponent(to.networkId)}/${on ? "favourite" : "unfavourite"}`, { method: "POST", headers: bearer(s.accessToken) }, { what: "Mastodon like" });
      return null;
    },
  },
};
