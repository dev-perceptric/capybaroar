import { Refused, AuthError, NotFound, PostError, call, form, qs, sleep, type Account, type MediaFile, type Provider, type Secret } from "./types";

// Slack: one Capybaroar Slack app (SLACK_CLIENT_ID, SLACK_CLIENT_SECRET), installed into a workspace with OAuth v2.
//
// Picking the channel: the install asks for the incoming-webhook scope, so Slack's own install screen shows a channel
// picker (public channels, and private ones the installer is in) and oauth.v2.access answers with that channel in
// `incoming_webhook`. Each install is one channel, one account; adding another channel is installing again. That needs
// no channel list, search or picker of our own, and no channels:read over the whole workspace just to choose.
//
// Posting: not through the webhook url (it can't post files, and its messages can't be edited or deleted), but with
// the bot token from the same install: chat.postMessage, files upload, chat.update and chat.delete on the channel.
//
// The bot token is the workspace's, shared by every channel installed there. So there's no `revoke` (auth.revoke would
// cut off the workspace's other channels too) and token rotation must stay off in the app's settings: a rotated token
// refreshed for one channel would leave the others with a dead one.
const clientId = () => process.env.SLACK_CLIENT_ID ?? "";
const clientSecret = () => process.env.SLACK_CLIENT_SECRET ?? "";

// incoming-webhook: the channel picker. chat:write: post, edit and delete the bot's messages. channels:join: join a
// public channel so files can go there. files:write and files:read: upload, find the message a file went out in, delete.
// channels:read and groups:read: member counts.
export const SCOPES = ["incoming-webhook", "chat:write", "channels:join", "files:write", "files:read", "channels:read", "groups:read"].join(",");

// Verify: chat.update refuses text over 4,000 characters (msg_too_long); chat.postMessage truncates at 40,000 but
// recommends 4,000. 4,000 is safe for both.
const LIMIT = 4000;
// Verify: Slack's limit is 10 files per message and 1 GB per file.
const MAX_FILES = 10;
const GB = 1024 ** 3;
const MAX_FILE = GB;

/** How long publish waits for Slack to say which message the files went out in. Tests set it to 0. */
const SHARE_WAIT_MS = 2000;
const SHARE_TRIES = 6;
const UPLOAD_TIMEOUT_MS = 300000;
// Slack's alt_txt is up to 1,000 characters.
const ALT_MAX = 1000;
export const slackTiming = { wait: SHARE_WAIT_MS, tries: SHARE_TRIES };

type Res = { ok: boolean; error?: string; warning?: string };

const AUTH = new Set(["invalid_auth", "not_authed", "token_revoked", "token_expired", "account_inactive", "missing_scope", "team_access_not_granted", "ekm_access_denied", "no_permission"]);
const GONE = new Set(["message_not_found", "file_not_found", "file_deleted", "file_is_deleted"]);
const LATER = new Set(["ratelimited", "internal_error", "fatal_error", "service_unavailable", "request_timeout"]);

/** Slack answers 200 with { ok: false, error }: the same mapping as call() (AuthError, PostError, NotFound or Error). */
function failure(code: string, what: string, channel?: string): Error {
  const where = channel ? `#${channel}` : "the channel";
  if (AUTH.has(code)) return new AuthError(`${what}: ${code}`);
  if (GONE.has(code)) return new NotFound(`${what}: ${code}`);
  if (code === "ratelimited" || code === "service_unavailable") return new Refused(`${what}: ${code}`);
  if (LATER.has(code)) return new Error(`${what}: ${code}`);
  if (code === "not_in_channel") return new PostError(`Invite the Capybaroar app to ${where} in Slack (/invite @Capybaroar)`);
  if (code === "channel_not_found") return new PostError(`Slack can't find ${where}. Invite the app to it, or connect it again.`);
  if (code === "is_archived") return new PostError(`${where} is archived in Slack`);
  if (code === "msg_too_long") return new PostError(`Slack messages are up to ${LIMIT} characters`);
  return new PostError(`${what}: ${code}`);
}

async function api<T>(token: string, method: string, params: Record<string, string>, what: string, channel?: string): Promise<T & Res> {
  const r = await call<T & Res>(`https://slack.com/api/${method}`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form(params) }, { what });
  if (!r?.ok) throw failure(r?.error ?? "failed", what, channel);
  return r;
}

/**
 * Slack reads <, > and & as markup (<!channel> pings everyone, <url|text> links), so they're escaped:
 * "a <b> & c" → "a &lt;b&gt; &amp; c".
 */
export const escapeText = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * What publish returns as `id`: the message's ts, then the files it carries, if any ("1700000000.000100|F1,F2"). A
 * message whose ts Slack didn't tell in time is "|F1,F2": its files can still be deleted.
 */
export function remoteId(ts: string | null, files: string[] = []) {
  return files.length ? `${ts ?? ""}|${files.join(",")}` : (ts ?? "");
}

export function parseRemote(id: string): { ts: string | null; files: string[] } {
  const [ts, files = ""] = id.split("|");
  // A ts is "1700000000.000100" (not "abc"); a file id is "F0123ABC" (not "C0123").
  return { ts: /^\d+\.\d+$/.test(ts) ? ts : null, files: files.split(",").filter((f) => /^F\w+$/.test(f)) };
}

const channelOf = (s: Secret, accountId: string) => {
  const c = s.extra?.channel_id;
  if (typeof c === "string" && c) return c;
  // Account ids are "<team>:<channel>"; a channel id is "C0123" or "G0123" (not "D0123", a DM).
  const tail = accountId.split(":").pop() ?? "";
  if (!/^[CG]\w+$/.test(tail)) throw new AuthError("Slack channel is missing; connect it again");
  return tail;
};
// "#general" → "general".
const nameOf = (s: Secret) => (typeof s.extra?.channel === "string" ? String(s.extra.channel).replace(/^#/, "") : undefined);

type Install = Res & {
  access_token?: string;
  token_type?: string;
  bot_user_id?: string;
  team?: { id: string; name?: string } | null;
  enterprise?: { id: string; name?: string } | null;
  incoming_webhook?: { channel?: string; channel_id?: string; configuration_url?: string; url?: string };
};
type FileInfo = { file?: { shares?: Record<string, Record<string, { ts?: string }[]>> } };

async function upload(token: string, m: MediaFile): Promise<string> {
  const bytes = await m.bytes();
  if (bytes.length > MAX_FILE) throw new PostError(`Slack files must be under 1 GB (${m.name})`);
  const params: Record<string, string> = { filename: m.name || "file", length: String(bytes.length) };
  if (m.alt?.trim()) params.alt_txt = m.alt.trim().slice(0, ALT_MAX);
  const u = await api<{ upload_url: string; file_id: string }>(token, "files.getUploadURLExternal", params, "Slack upload");
  const res = await fetch(u.upload_url, { method: "POST", headers: { "Content-Type": m.mime || "application/octet-stream" }, body: new Uint8Array(bytes), signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Slack upload: ${res.status}`);
  return u.file_id;
}

/** The message a shared file went out in. Slack shares files a moment after completeUploadExternal answers. */
async function sharedTs(token: string, fileId: string, channel: string): Promise<string | null> {
  for (let i = 0; i < slackTiming.tries; i++) {
    if (i) await sleep(slackTiming.wait);
    const r = await api<FileInfo>(token, "files.info", { file: fileId }, "Slack file").catch(() => null);
    const shares = r?.file?.shares ?? {};
    // Verify: the file object docs show shares.public; private channels come back under shares.private.
    const ts = shares.public?.[channel]?.[0]?.ts ?? shares.private?.[channel]?.[0]?.ts;
    if (ts) return ts;
  }
  return null;
}

async function permalink(token: string, channel: string, ts: string) {
  const r = await api<{ permalink?: string }>(token, "chat.getPermalink", { channel, message_ts: ts }, "Slack link").catch(() => null);
  return r?.permalink ?? null;
}

export const slack: Provider = {
  network: "slack",
  oauth: {
    configured: () => Boolean(clientId() && clientSecret()),
    authUrl: ({ state, redirect }) => `https://slack.com/oauth/v2/authorize?${qs({ client_id: clientId(), scope: SCOPES, redirect_uri: redirect, state })}`,
    exchange: async ({ code, redirect }): Promise<Account[]> => {
      const basic = Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64");
      const r = await call<Install>(
        "https://slack.com/api/oauth.v2.access",
        { method: "POST", headers: { Authorization: `Basic ${basic}` }, body: form({ code, redirect_uri: redirect }) },
        { what: "Slack sign-in" },
      );
      if (!r?.ok) throw new PostError(`Slack sign-in: ${r?.error ?? "failed"}`);
      const hook = r.incoming_webhook;
      if (!r.access_token || !hook?.channel_id) throw new PostError("Pick a channel when adding Capybaroar to Slack");
      const team = r.team ?? r.enterprise ?? null;
      // "#general" → "general".
      const channel = (hook.channel ?? hook.channel_id).replace(/^#/, "");
      // A public channel is joined so files can go there too (chat:write alone needs membership as well). Slack
      // refuses this for private channels; there the installer invites the app. Best effort either way.
      // Verify: whether installing with incoming-webhook already adds the bot to the picked channel.
      await api(r.access_token, "conversations.join", { channel: hook.channel_id }, "Slack join").catch(() => null);
      return [
        {
          accountId: `${team?.id ?? "slack"}:${hook.channel_id}`,
          name: `#${channel}`,
          username: team?.name ?? null,
          accessToken: r.access_token,
          refreshToken: null,
          expiresAt: null,
          extra: { team_id: team?.id ?? null, team_name: team?.name ?? null, channel_id: hook.channel_id, channel, bot_user_id: r.bot_user_id ?? null, configuration_url: hook.configuration_url ?? null },
        },
      ];
    },
  },
  refreshable: () => false,
  check: (p) => {
    if ([...p.text].length > LIMIT) return `Slack messages are up to ${LIMIT} characters`;
    if (p.media.length > MAX_FILES) return `Slack takes up to ${MAX_FILES} files`;
    if (p.media.some((m) => m.size > MAX_FILE)) return "Slack files must be under 1 GB";
    if (!p.text.trim() && !p.media.length) return "Slack messages need text or files";
    return null;
  },
  publish: async (s, accountId, p) => {
    const channel = channelOf(s, accountId);
    const where = nameOf(s);
    const text = escapeText(p.text);
    if (!p.media.length) {
      await p.sending?.();
      const m = await api<{ ts: string }>(s.accessToken, "chat.postMessage", { channel, text, unfurl_links: "true", unfurl_media: "true" }, "Slack post", where);
      return { id: m.ts, url: await permalink(s.accessToken, channel, m.ts) };
    }
    const ids: string[] = [];
    for (const m of p.media.slice(0, MAX_FILES)) ids.push(await upload(s.accessToken, m));
    // The text goes with the files as one message (initial_comment).
    // Verify: initial_comment takes Slack's markup like chat.postMessage text does.
    const params: Record<string, string> = { files: JSON.stringify(ids.map((id) => ({ id }))), channel_id: channel };
    if (p.text.trim()) params.initial_comment = text;
    await p.sending?.();
    await api(s.accessToken, "files.completeUploadExternal", params, "Slack post", where);
    // The files are out: nothing below may throw.
    try {
      const ts = await sharedTs(s.accessToken, ids[0], channel);
      if (!ts) return { id: remoteId(null, ids), url: null, note: "Slack didn't say which message the files went out in, so it can't be edited from here" };
      return { id: remoteId(ts, ids), url: await permalink(s.accessToken, channel, ts) };
    } catch (e) {
      return { id: remoteId(null, ids), url: null, note: `Slack didn't return the message: ${e instanceof Error ? e.message : String(e)}` };
    }
  },
  // chat.update on the bot's own message. A message with files keeps them.
  // Verify: chat.update with only `text` leaves the files shared in that message in place.
  edit: async (s, accountId, r, p) => {
    const { ts } = parseRemote(r.id);
    if (!ts) throw new PostError("Slack didn't return this message, so edit it in Slack");
    if ([...p.text].length > LIMIT) throw new PostError(`Slack messages are up to ${LIMIT} characters`);
    if (!p.text.trim() && !r.media) throw new PostError("Slack messages need text or files");
    try {
      await api(s.accessToken, "chat.update", { channel: channelOf(s, accountId), ts, text: escapeText(p.text) }, "Slack edit", nameOf(s));
    } catch (e) {
      if (e instanceof NotFound) throw new PostError("This message is no longer on Slack");
      if (e instanceof PostError && /edit_window_closed/.test(e.message)) throw new PostError("This Slack workspace doesn't allow editing messages this old");
      throw e;
    }
  },
  unpublishable: (_s, r) => {
    const { ts, files } = parseRemote(r.id);
    return ts || files.length ? null : "Capybaroar didn't keep this message's id";
  },
  // chat.delete for the message, files.delete for its files (deleting the message leaves them in the workspace).
  // A message or file already gone counts as deleted.
  unpublish: async (s, accountId, r) => {
    const { ts, files } = parseRemote(r.id);
    const channel = channelOf(s, accountId);
    if (ts) {
      await api(s.accessToken, "chat.delete", { channel, ts }, "Slack delete", nameOf(s)).catch((e) => {
        if (!(e instanceof NotFound)) throw e;
      });
    }
    for (const file of files) {
      await api(s.accessToken, "files.delete", { file }, "Slack delete").catch((e) => {
        if (!(e instanceof NotFound)) throw e;
      });
    }
    return ts ? undefined : { note: "Slack didn't say which message the files went out in. The files are deleted; remove the empty message in Slack." };
  },
  followers: async (s, accountId) => {
    const r = await api<{ channel?: { num_members?: number } }>(s.accessToken, "conversations.info", { channel: channelOf(s, accountId), include_num_members: "true" }, "Slack members", nameOf(s));
    const n = r.channel?.num_members;
    return typeof n === "number" ? n : null;
  },
};
