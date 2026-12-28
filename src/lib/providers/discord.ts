import { failure, AuthError, PostError, type Account, type Provider } from "./types";

// Discord: a channel webhook (Server settings, Integrations, Webhooks). No bot and no sign-in.
const HOOK = /^https:\/\/(?:discord\.com|discordapp\.com)\/api\/(?:v\d+\/)?webhooks\/(\d+)\/([\w-]+)\/?$/;
// Verify: Discord's default upload limit is 10 MB per file on servers without boosts (it was 25 MB before 2024).
const MAX_FILE = 10 * 1024 * 1024;
const MAX_FILES = 10;

/**
 * The name and picture a message posts as: the post's own, else the channel's, else the webhook's. Discord refuses
 * webhook names with "clyde" or "discord" in them, and names are up to 80 characters (execute-webhook username and
 * avatar_url; create-webhook name rules).
 */
export function postAs(settings: Record<string, string>, extra: Record<string, unknown>): { username?: string; avatar_url?: string } {
  const pick = (k: string) => (settings[k] ?? "").trim() || (typeof extra[k] === "string" ? (extra[k] as string).trim() : "");
  const username = pick("username");
  const avatar = pick("avatar_url");
  return { ...(username ? { username } : {}), ...(avatar ? { avatar_url: avatar } : {}) };
}

/** Why this name, picture or forum title can't be used on Discord. */
export function nameProblem(v: { username?: string; avatar_url?: string; thread_name?: string }): string | null {
  if (v.username !== undefined) {
    if ([...v.username].length > 80) return "Discord names are up to 80 characters";
    if (/clyde|discord/i.test(v.username)) return "Discord names can't contain \"discord\" or \"clyde\"";
  }
  if (v.avatar_url && !/^https:\/\/\S+$/i.test(v.avatar_url)) return "The Discord picture link must start with https://";
  if (v.thread_name !== undefined && [...v.thread_name].length > 100) return "Discord forum post titles are up to 100 characters";
  return null;
}

type Webhook = { id: string; name?: string | null; channel_id?: string; guild_id?: string | null };
type Message = { id: string; channel_id: string; guild_id?: string };

async function errorOf(res: Response, what: string) {
  const text = (await res.text()).slice(0, 300);
  let msg = text;
  try {
    msg = (JSON.parse(text) as { message?: string }).message ?? text;
  } catch {
    // not JSON
  }
  return `${what}: ${res.status} ${msg}`;
}

/** Discord's own error code in a JSON body (10008 Unknown Message, 10015 Unknown Webhook), or 0. */
function codeOf(body: string) {
  try {
    return Number((JSON.parse(body) as { code?: number }).code ?? 0);
  } catch {
    return 0;
  }
}

export const discord: Provider = {
  network: "discord",
  form: {
    configured: () => true,
    fields: [
      { key: "webhook", label: "Webhook URL", placeholder: "https://discord.com/api/webhooks/...", secret: true },
      { key: "username", label: "Post as", placeholder: "Leave empty to use the webhook's name", optional: true },
      { key: "avatar_url", label: "Picture link", placeholder: "https://... (leave empty for the webhook's)", optional: true },
    ],
    connect: async (values): Promise<Account[]> => {
      const url = (values.webhook ?? "").trim().split(/[?#]/)[0];
      if (!HOOK.test(url)) throw new PostError("Enter a Discord webhook URL, like https://discord.com/api/webhooks/...");
      const as = postAs({ username: values.username ?? "", avatar_url: values.avatar_url ?? "" }, {});
      const wrong = nameProblem(as);
      if (wrong) throw new PostError(wrong);
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (res.status === 401 || res.status === 403 || res.status === 404) throw new PostError("This Discord webhook doesn't exist or was deleted");
      if (!res.ok) throw new Error(await errorOf(res, "Discord webhook"));
      const w = (await res.json()) as Webhook;
      return [
        {
          accountId: w.id,
          name: w.name || "Discord webhook",
          accessToken: url,
          extra: { channel_id: w.channel_id ?? null, guild_id: w.guild_id ?? null, ...as },
        },
      ];
    },
  },
  check: (p) => {
    if ([...p.text].length > 2000) return "Discord messages are up to 2000 characters";
    if (p.media.length > MAX_FILES) return "Discord takes up to 10 files";
    if (p.media.some((m) => m.size > MAX_FILE)) return "Discord files must be under 10 MB";
    if (!p.text.trim() && !p.media.length) return "Discord messages need text or files";
    const thread = (p.settings.thread_name ?? "").trim();
    return nameProblem({ ...postAs(p.settings, {}), ...(thread ? { thread_name: thread } : {}) });
  },
  publish: async (s, _accountId, p) => {
    const files = p.media.slice(0, MAX_FILES);
    const fd = new FormData();
    const attachments = files.map((m, i) => ({ id: i, filename: m.name, ...(m.alt?.trim() ? { description: m.alt.trim().slice(0, 1024) } : {}) }));
    const as = postAs(p.settings, s.extra ?? {});
    const thread = (p.settings.thread_name ?? "").trim();
    const wrong = nameProblem({ ...as, ...(thread ? { thread_name: thread } : {}) });
    if (wrong) throw new PostError(wrong);
    // thread_name starts a forum post (the webhook's channel must be a forum or media channel).
    fd.append("payload_json", JSON.stringify({ content: p.text, attachments, ...as, ...(thread ? { thread_name: thread } : {}) }));
    for (const [i, m] of files.entries()) {
      const bytes = await m.bytes();
      if (bytes.length > MAX_FILE) throw new PostError(`Discord files must be under 10 MB (${m.name})`);
      fd.append(`files[${i}]`, new Blob([new Uint8Array(bytes)], { type: m.mime }), m.name);
    }
    await p.sending?.();
    const res = await fetch(`${s.accessToken}?wait=true`, { method: "POST", body: fd, signal: AbortSignal.timeout(120000) });
    if (!res.ok) {
      const msg = await errorOf(res, "Discord post");
      // A deleted webhook answers 404 (Unknown Webhook): the channel must be connected again.
      if (res.status === 401 || res.status === 404) throw new AuthError(msg);
      if (res.status === 400 || res.status === 403 || res.status === 413 || res.status === 422) throw new PostError(msg);
      throw failure(res.status, msg);
    }
    // The message is out: a body we can't read must not turn into a retry.
    const m = (await res.json().catch(() => null)) as Message | null;
    if (!m?.id) return { id: `${s.extra?.channel_id ?? "discord"}:${Date.now()}`, url: null, note: "Discord didn't return the message id" };
    const guild = m.guild_id ?? (typeof s.extra?.guild_id === "string" ? s.extra.guild_id : null);
    return { id: m.id, url: guild ? `https://discord.com/channels/${guild}/${m.channel_id}/${m.id}` : null };
  },
  // PATCH /webhooks/{id}/{token}/messages/{message.id} with the new content. Files left out of the request stay on the
  // message. 404 is the message (10008, deleted) or the webhook (10015, connect the channel again).
  edit: async (s, _accountId, r, p) => {
    if (!/^\d+$/.test(r.id)) throw new PostError("Discord didn't return this message's id");
    if ([...p.text].length > 2000) throw new PostError("Discord messages are up to 2000 characters");
    if (!p.text.trim() && !r.media) throw new PostError("Discord messages need text or files");
    const res = await fetch(`${s.accessToken.replace(/\/$/, "")}/messages/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: p.text }),
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) return;
    const body = await res.text();
    const code = codeOf(body);
    const msg = `Discord edit: ${res.status} ${body.slice(0, 300)}`;
    if (res.status === 401 || (res.status === 404 && code === 10015)) throw new AuthError(msg);
    if (res.status === 404 && code === 10008) throw new PostError("This message is no longer on Discord");
    if (res.status === 400 || res.status === 403 || res.status === 413 || res.status === 422) throw new PostError(msg);
    throw new Error(msg);
  },
  // Without the message id (publish kept "{channel}:{time}") there is nothing to delete.
  unpublishable: (_s, r) => (/^\d+$/.test(r.id) ? null : "Discord didn't return this message's id"),
  // DELETE /webhooks/{id}/{token}/messages/{message.id}: 204. A 404 is either the message (10008, already deleted)
  // or the webhook itself (10015, the channel must be connected again).
  unpublish: async (s, _accountId, r) => {
    const res = await fetch(`${s.accessToken.replace(/\/$/, "")}/messages/${r.id}`, { method: "DELETE", signal: AbortSignal.timeout(30000) });
    if (res.ok) return;
    const body = await res.text();
    const code = codeOf(body);
    if (res.status === 404 && code === 10008) return;
    const msg = `Discord delete: ${res.status} ${body.slice(0, 300)}`;
    if (res.status === 401 || (res.status === 404 && code === 10015)) throw new AuthError(msg);
    if (res.status === 403) throw new PostError(msg);
    throw new Error(msg);
  },
};
