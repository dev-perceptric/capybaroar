import { createHash } from "node:crypto";
import { failure, AuthError, PostError, call, isVideo, type Account, type MediaFile, type Provider, type Publishable } from "./types";

// LINE: a LINE Official Account's Messaging API channel. The owner pastes its long-lived channel access token (LINE
// Developers Console, the channel's Messaging API tab); there's no Capybaroar app and no sign-in.
//
// A post is a broadcast: it goes to every friend of the account, as up to 5 messages (the text, then pictures and
// videos). Broadcasts cost the account's owner money past their plan's free messages each month, counted per friend
// reached (a text and a picture to 1,000 friends is 1,000 messages, not 2,000). LINE bills the owner, not Capybaroar.
// When the month's limit is used up LINE refuses the broadcast (429 "You have reached your monthly limit.").
//
// LINE has no way to delete or change a broadcast once sent, so there's no unpublish or edit.
const API = "https://api.line.me/v2/bot";
const MAX_MESSAGES = 5;
// LINE counts text in UTF-16 code units, which is what String.length counts.
const TEXT_MAX = 5000;
const MB = 1024 * 1024;
const IMAGE_MAX = 10 * MB;
const PREVIEW_MAX = MB;
const VIDEO_MAX = 200 * MB;
const URL_MAX = 2000;
const BROADCAST_TIMEOUT_MS = 60000;
const HOUR_MS = 3600000;
const DAY_MS = 24 * HOUR_MS;
// Japan is UTC+9.
const JST_OFFSET_MS = 9 * HOUR_MS;
const UUID_HEX = 32;
const ERROR_CHARS = 300;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

type BotInfo = { userId: string; basicId?: string; premiumId?: string; displayName?: string; pictureUrl?: string };
type Followers = { status: string; followers: number | null; blocks: number | null };

const isPicture = (m: Pick<MediaFile, "mime">) => m.mime === "image/jpeg" || m.mime === "image/png";
const isMp4 = (m: Pick<MediaFile, "mime">) => m.mime === "video/mp4";
const httpsOk = (url: string) => url.startsWith("https://") && url.length <= URL_MAX;

/** How many messages a post sends: its text, if any, and one for each file. */
const messageCount = (p: Pick<Publishable, "text" | "media">) => (p.text.trim() ? 1 : 0) + p.media.length;

/**
 * Why this post can't be broadcast. Pictures are JPEG or PNG; LINE shows a preview of at most 1 MB and Capybaroar has
 * no smaller copy to give it, so the picture itself is the preview and must be 1 MB or less. Videos are MP4 up to
 * 200 MB and need a cover (JPEG or PNG, 1 MB or less). Every file is fetched by LINE from an https link.
 */
export function lineProblem(p: Pick<Publishable, "text" | "media" | "cover">): string | null {
  if (p.text.length > TEXT_MAX) return `LINE messages are up to ${TEXT_MAX} characters`;
  if (!messageCount(p)) return "LINE broadcasts need text or media";
  if (messageCount(p) > MAX_MESSAGES) return p.text.trim() ? "LINE takes up to 4 files with text, 5 without" : "LINE takes up to 5 files";
  for (const m of p.media) {
    if (isVideo(m)) {
      if (!isMp4(m)) return "LINE videos must be MP4";
      if (m.size > VIDEO_MAX) return "LINE videos must be under 200 MB";
      if (!p.cover) return "LINE videos need a cover picture";
      if (!isPicture(p.cover)) return "The LINE video cover must be a JPEG or PNG";
      if (p.cover.size > PREVIEW_MAX) return "The LINE video cover must be 1 MB or less";
    } else {
      if (!isPicture(m)) return "LINE pictures must be JPEG or PNG";
      if (m.size > IMAGE_MAX) return "LINE pictures must be under 10 MB";
      if (m.size > PREVIEW_MAX) return "LINE pictures must be 1 MB or less";
    }
  }
  return null;
}

/** The broadcast's message objects: the text first, then each file in order. */
export function lineMessages(p: Publishable): Record<string, string>[] {
  const files = p.media.map((m) => {
    // Verify: Capybaroar's file links are signed for an hour (mediaFiles); check LINE copies the file when it's sent
    // and doesn't fetch it again when a friend opens the chat later.
    const preview = isVideo(m) ? (p.cover?.url ?? "") : m.url;
    if (!httpsOk(m.url) || !httpsOk(preview)) throw new PostError("LINE needs every file at an https link of up to 2,000 characters");
    return { type: isVideo(m) ? "video" : "image", originalContentUrl: m.url, previewImageUrl: preview };
  });
  return [...(p.text.trim() ? [{ type: "text", text: p.text }] : []), ...files];
}

/**
 * The retry key for a broadcast (a UUID made from its account and content). LINE drops a broadcast whose key it
 * accepted in the last 24 hours (409), so a retry after a lost answer doesn't send it, and charge for it, twice. File
 * links change on every try (they're signed), so files count by name and size.
 */
export function retryKey(accountId: string, p: Pick<Publishable, "text" | "media" | "cover" | "settings">): string {
  const parts = [accountId, p.text, ...p.media.map((m) => `${m.name}:${m.size}`), p.cover ? `${p.cover.name}:${p.cover.size}` : "", p.settings.notify ?? ""];
  const h = createHash("sha256").update(parts.join("\n")).digest("hex");
  // The first 32 hex digits as a version 4 shaped UUID: "0123456789abcdef…" → "01234567-89ab-4def-8…".
  return h.slice(0, UUID_HEX).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, "$1-$2-4$3-8$4-$5");
}

/** yyyyMMdd for yesterday in Japan (UTC+9): LINE counts followers a day late, on Japan's dates. */
export function insightDate(now: Date = new Date()) {
  const d = new Date(now.getTime() + JST_OFFSET_MS - DAY_MS);
  // "2026-12-18" → "20261218".
  return d.toISOString().slice(0, "yyyy-mm-dd".length).replace(/-/g, "");
}

async function errorOf(res: Response) {
  const text = (await res.text()).slice(0, ERROR_CHARS);
  try {
    const b = JSON.parse(text) as { message?: string; details?: { message?: string; property?: string }[] };
    const detail = b.details?.[0];
    return [b.message, detail ? `${detail.property ?? ""} ${detail.message ?? ""}`.trim() : ""].filter(Boolean).join(": ") || text;
  } catch {
    return text;
  }
}

export const line: Provider = {
  network: "line",
  form: {
    configured: () => true,
    fields: [{ key: "token", label: "Channel access token", placeholder: "Long-lived token from the LINE Developers Console", secret: true }],
    connect: async (values): Promise<Account[]> => {
      const token = (values.token ?? "").trim();
      // A token is one word: "eyJhbGci…" passes, "my token" doesn't.
      if (!token || /\s/.test(token)) throw new PostError("Paste the channel access token from the LINE Developers Console");
      const bot = await call<BotInfo>(`${API}/info`, { headers: bearer(token) }, { what: "LINE account" }).catch((e) => {
        if (e instanceof AuthError || e instanceof PostError) throw new PostError("LINE didn't accept this channel access token");
        throw e;
      });
      if (!bot?.userId) throw new PostError("LINE didn't accept this channel access token");
      return [
        {
          accountId: bot.userId,
          name: bot.displayName || bot.basicId || "LINE Official Account",
          username: bot.premiumId ?? bot.basicId ?? null,
          avatar: bot.pictureUrl ?? null,
          accessToken: token,
          refreshToken: null,
          expiresAt: null,
          extra: { basicId: bot.basicId ?? null, premiumId: bot.premiumId ?? null },
        },
      ];
    },
  },
  // Long-lived tokens don't expire; a reissued one is pasted again.
  refreshable: () => false,
  check: (p) => lineProblem(p),
  publish: async (s, accountId, p) => {
    const wrong = lineProblem(p);
    if (wrong) throw new PostError(wrong);
    const body = { messages: lineMessages(p), notificationDisabled: p.settings.notify === "off" };
    await p.sending?.();
    const res = await fetch(`${API}/message/broadcast`, {
      method: "POST",
      headers: { ...bearer(s.accessToken), "Content-Type": "application/json", "X-Line-Retry-Key": retryKey(accountId, p) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(BROADCAST_TIMEOUT_MS),
    });
    // LINE gives no message id or link for a broadcast; its request id stands in for one.
    if (res.ok) return { id: res.headers.get("x-line-request-id") ?? `line:${Date.now()}`, url: null };
    if (res.status === 409) {
      const sent = res.headers.get("x-line-accepted-request-id");
      return { id: sent ?? `line:${Date.now()}`, url: null, note: "LINE had already sent this broadcast" };
    }
    const msg = await errorOf(res);
    if (res.status === 401) throw new AuthError(`LINE broadcast: ${msg}`);
    // LINE's quota answer: "You have reached your monthly limit."
    if (res.status === 429 && /monthly limit/i.test(msg)) throw new PostError("This LINE account has used its messages for the month. Raise the limit in LINE Official Account Manager.");
    if (res.status === 400 || res.status === 403) throw new PostError(`LINE broadcast: ${msg}`);
    throw failure(res.status, `LINE broadcast: ${res.status} ${msg}`);
  },
  // LINE keeps the retry key for a day and answers 409 to a repeat.
  outcome: async (_s, _accountId, _p, asked) => (Date.now() - asked.at.getTime() < 20 * 3600000 ? "none" : null),
  // Friends who can get a broadcast: everyone who added the account, less those who blocked it, as of yesterday.
  // Verify: LINE may not offer the insight endpoints to accounts outside Japan, Taiwan and Thailand; those get null.
  followers: async (s) => {
    const r = await call<Followers>(`${API}/insight/followers?date=${insightDate()}`, { headers: bearer(s.accessToken) }, { what: "LINE followers" }).catch((e) => {
      if (e instanceof AuthError) throw e;
      return null;
    });
    if (r?.status !== "ready" || typeof r.followers !== "number") return null;
    return Math.max(0, r.followers - (r.blocks ?? 0));
  },
};
