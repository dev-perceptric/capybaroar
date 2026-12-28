import { Refused, AuthError, PostError, call, form, isVideo, type Account, type MediaFile, type Provider, type Secret } from "./types";

// VK community walls through the VK API, posting as the community (from_group=1). Connected with a form: the
// community and an access key from one of its admins. VK hands out keys with the wall right to apps only "in
// exceptional cases" (dev.vk.ru), so there's no sign-in button: the admin pastes a user key with wall, photos, groups
// and offline. A community key (Manage, API usage) may post text, but VK lets only a user key upload pictures
// (photos.getWallUploadServer), so pictures with a community key are refused with NEEDS_USER_KEY.

const API = "https://api.vk.com/method";
// Verify: the newest API version listed at dev.vk.ru/reference/versions (5.199 in December 2026).
export const VERSION = "5.199";
// Verify: VK's limit on a wall post's text.
const TEXT_MAX = 16384;
const MEDIA_MAX = 10;
const MB = 1024 * 1024;
// Verify: VK takes photos up to 50 MB.
const PHOTO_MB = 50;
export const NEEDS_USER_KEY = "VK lets only a community admin's own key upload pictures. Reconnect VK with a user key that has the photos right.";

// VK's error codes: 5 the key is wrong or revoked, 6 and 9 too many requests, 10 VK's own error (retry later),
// 27 a community key used where VK wants a user key.
const ERR = { unknown: 1, auth: 5, tooMany: 6, flood: 9, internal: 10, groupKey: 27 } as const;
const AUTH = new Set<number>([ERR.auth]);
const RETRY = new Set<number>([ERR.unknown, ERR.tooMany, ERR.flood, ERR.internal]);

type VkError = { error_code: number; error_msg: string };

/** One API method. VK answers 200 with { error } on failure; the code decides reconnect, retry or refuse. */
export async function vkApi<T>(method: string, token: string, params: Record<string, string | number>, what = "VK"): Promise<T> {
  const body = form({ ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), access_token: token, v: VERSION });
  const r = await call<{ response?: T; error?: VkError }>(`${API}/${method}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body }, { what });
  if (r.error) {
    const msg = `${what}: ${r.error.error_msg}`;
    if (AUTH.has(r.error.error_code)) throw new AuthError(msg);
    if (r.error.error_code === ERR.tooMany || r.error.error_code === ERR.flood) throw new Refused(msg);
    if (RETRY.has(r.error.error_code)) throw new Error(msg);
    if (r.error.error_code === ERR.groupKey) throw new PostError(`${what}: ${NEEDS_USER_KEY}`);
    throw new PostError(msg);
  }
  if (r.response === undefined) throw new Error(`${what}: no answer`);
  return r.response;
}

/**
 * The community from what people paste: "https://vk.com/club123", "public123", "-123" and "123" → "123";
 * "vk.com/mybakery" or "@mybakery" → "mybakery".
 */
export function communityOf(raw: string): string {
  const rest = (raw ?? "").trim().replace("https://", "").replace("http://", "").replace("m.vk.com/", "").replace("vk.com/", "").replace("vk.ru/", "").replace("@", "");
  // The first part of a path: "name/wall?x" → "name".
  const v = rest.split(/[/?#]/)[0];
  // A numbered page: "club123", "public123", "event123", "-123" or "123".
  const num = /^(?:club|public|event|-)?(\d+)$/.exec(v);
  if (num) return num[1];
  // A short name: letters, numbers, dots and underscores ("my.bakery_1"); not "my bakery".
  if (/^[A-Za-z0-9._]{2,64}$/.test(v)) return v;
  throw new PostError("Enter the community's link, like vk.com/yourcommunity");
}

type Group = { id: number; name: string; screen_name?: string; photo_200?: string; members_count?: number };
/** groups.getById answers { groups: [...] } from 5.194 on, a list before. */
const firstGroup = (r: { groups?: Group[] } | Group[]) => (Array.isArray(r) ? r[0] : r.groups?.[0]);

async function uploadPhoto(token: string, groupId: string, m: MediaFile): Promise<string> {
  const server = await vkApi<{ upload_url: string }>("photos.getWallUploadServer", token, { group_id: groupId }, "VK upload");
  const data = new FormData();
  data.append("photo", new Blob([new Uint8Array(await m.bytes())], { type: m.mime }), m.name || "photo.jpg");
  const up = await call<{ server: number; photo: string; hash: string }>(server.upload_url, { method: "POST", body: data }, { what: "VK upload" });
  if (!up.photo || up.photo === "[]") throw new PostError("VK upload: VK didn't take this picture");
  const [saved] = await vkApi<{ id: number; owner_id: number }[]>("photos.saveWallPhoto", token, { group_id: groupId, server: up.server, photo: up.photo, hash: up.hash, ...(m.alt?.trim() ? { caption: m.alt.trim() } : {}) }, "VK upload");
  return `photo${saved.owner_id}_${saved.id}`;
}

const owner = (groupId: string) => `-${groupId}`;
const postUrl = (groupId: string, id: string) => `https://vk.com/wall-${groupId}_${id}`;

export const vk: Provider = {
  network: "vk",
  form: {
    configured: () => true,
    fields: [
      { key: "community", label: "Community", placeholder: "vk.com/yourcommunity" },
      { key: "token", label: "Access key", placeholder: "An admin's key with wall, photos, groups and offline", secret: true },
    ],
    connect: async (values): Promise<Account[]> => {
      const ref = communityOf(values.community);
      const token = (values.token ?? "").trim();
      if (!token) throw new PostError("Enter an access key");
      const r = await vkApi<{ groups?: Group[] } | Group[]>("groups.getById", token, { group_id: ref, fields: "members_count" }, "VK community").catch((e) => {
        if (e instanceof AuthError) throw new PostError("VK didn't accept that access key");
        throw e;
      });
      const g = firstGroup(r);
      if (!g) throw new PostError("VK has no community at that address");
      return [{ accountId: String(g.id), name: g.name, username: g.screen_name ?? null, avatar: g.photo_200 ?? null, accessToken: token, extra: {} }];
    },
  },
  check: (p) => {
    if ([...p.text].length > TEXT_MAX) return `VK posts are up to ${TEXT_MAX} characters`;
    if (p.media.some(isVideo)) return "VK takes pictures only from here. Post videos in VK.";
    if (p.media.length > MEDIA_MAX) return `VK takes up to ${MEDIA_MAX} pictures`;
    if (p.media.some((m) => m.size > PHOTO_MB * MB)) return `VK pictures must be under ${PHOTO_MB} MB`;
    if (!p.text.trim() && !p.media.length) return "VK posts need text or pictures";
    return null;
  },
  publish: async (s, groupId, p) => {
    // One at a time, in order: VK shows the pictures in the order they're attached.
    const attachments: string[] = [];
    for (const m of p.media) attachments.push(await uploadPhoto(s.accessToken, groupId, m));
    await p.sending?.();
    const r = await vkApi<{ post_id: number }>("wall.post", s.accessToken, { owner_id: owner(groupId), from_group: 1, message: p.text, ...(attachments.length ? { attachments: attachments.join(",") } : {}) }, "VK post");
    return { id: String(r.post_id), url: postUrl(groupId, String(r.post_id)) };
  },
  // wall.edit with the post's pictures sent back as they were (read with wall.getById), so only the text changes.
  edit: async (s, groupId, r, p) => {
    // A post number: "123"; not "abc".
    if (!/^\d+$/.test(r.id)) throw new PostError("Capybaroar didn't keep this post's id");
    if ([...p.text].length > TEXT_MAX) throw new PostError(`VK posts are up to ${TEXT_MAX} characters`);
    if (!p.text.trim() && !r.media) throw new PostError("VK posts need text or pictures");
    let attachments = "";
    if (r.media) {
      type Att = { type: string; [k: string]: unknown };
      const got = await vkApi<{ items?: { attachments?: Att[] }[] } | { attachments?: Att[] }[]>("wall.getById", s.accessToken, { posts: `${owner(groupId)}_${r.id}` }, "VK edit");
      const item = Array.isArray(got) ? got[0] : got.items?.[0];
      attachments = (item?.attachments ?? [])
        .map((a) => {
          const o = a[a.type] as { id?: number; owner_id?: number; access_key?: string; url?: string } | undefined;
          if (a.type === "link") return o?.url ?? "";
          return o?.id !== undefined && o.owner_id !== undefined ? `${a.type}${o.owner_id}_${o.id}${o.access_key ? `_${o.access_key}` : ""}` : "";
        })
        .filter(Boolean)
        .join(",");
    }
    await vkApi("wall.edit", s.accessToken, { owner_id: owner(groupId), post_id: r.id, message: p.text, ...(attachments ? { attachments } : {}) }, "VK edit");
  },
  unpublish: async (s, groupId, r) => {
    await vkApi("wall.delete", s.accessToken, { owner_id: owner(groupId), post_id: r.id }, "VK delete");
  },
  followers: async (s: Secret, groupId) => {
    const r = await vkApi<{ groups?: Group[] } | Group[]>("groups.getById", s.accessToken, { group_id: groupId, fields: "members_count" }, "VK");
    return firstGroup(r)?.members_count ?? null;
  },
};
