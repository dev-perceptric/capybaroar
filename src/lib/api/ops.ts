import "server-only";
import { brandStyleFlags, listBrands, mayUseBrand } from "../brands";
import { listChannels, type Channel } from "../channels";
import { limitOf, networkOf } from "../networks";
import { threadOf } from "../thread";
import { campaignCounts, listCampaigns } from "../campaigns";
import { nextBestTime } from "../queue";
import { assertPostAccess, deletePost, getPost, postsBetween, queueTime, retryPost, savePost, type PostRow, type SaveInput } from "../posts";
import { RetryError } from "../retryRules";
import { listNotifications } from "../notifications";
import { listMedia, mediaThumbs, type MediaScope } from "../media";
import { mediaFilter } from "../uploadRules";
import { brandOnly } from "./brandGuard";
import { createWebhook, deleteWebhook, listWebhooks, setWebhookOn, testWebhook } from "../webhooks";
import { uploadFromLink } from "./upload";
import { getGeneration, startGeneration, type Generation } from "../generations";
import { brandOfScope, creditsOf } from "../credits";
import { adminClient } from "../supabase/server";
import { must } from "../must";
import { analytics, suggestedTimes } from "../analytics";
import { unpublishPost } from "../unpublish";
import { UnpublishError } from "../unpublisher";
import { APP_ONLY_POST, appOnlyIds, hasAppOnly, isAppOnly, outsideChannels, outsidePost } from "../appOnly";
import { ApiError, isId } from "./input";
import type { PostFields } from "./input";
import type { ApiChannel, ApiChannelGroup, ApiCredits, ApiCtx, ApiGeneration, ApiInboxItem, ApiMedia, ApiPost, Ops } from "./types";
import { listGroups } from "../channelGroups";
import { groupChannels } from "../groupRules";
import { postTarget, record, runAs, type Actor } from "../auditActor";
import { getThread, inboxErrors, itemChannel, listThreads, openIn, replyTo, setLiked, setThreadStatus, suggestReply, type Item } from "../inbox";
import { providerOf } from "../providers";

// The API's actions on the real workspace. Every write goes through savePost, the same checks the calendar runs:
// character limits, required settings, media, plan limits, brands and approvals. YouTube stays in the app (appOnly.ts):
// its channels, posts, comments and results aren't here to read, and nothing here can act on it.

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EDITABLE = ["draft", "review", "scheduled", "failed"];
const notFound = (what: string) => new ApiError(404, "not_found", `${what} not found`);

export function toChannel(c: Channel): ApiChannel {
  const n = networkOf(c.network);
  return {
    id: c.id,
    network: c.network,
    network_name: n.name,
    name: c.name,
    username: c.username,
    status: c.status,
    brand_id: c.brand_id,
    // The account's own limit when it has one (X Premium), the same one saving checks.
    character_limit: limitOf(c),
    needs_media: !!n.needsMedia,
    thread: !!n.thread,
    settings: (n.fields ?? []).map((f) => ({
      key: f.key,
      label: f.label,
      kind: f.kind,
      required: !!f.required,
      ...(f.options ? { options: f.options.map((o) => o.value) } : {}),
      ...(f.when ? { only_when: f.when } : {}),
    })),
  };
}

export function toPost(p: PostRow): ApiPost {
  return {
    id: p.id,
    status: p.status,
    text: p.text,
    publish_at: p.publish_at,
    brand_id: p.brand_id,
    media_ids: p.media_ids ?? [],
    thread: (p.thread ?? []).map((t) => ({ text: t.text, media_ids: t.media_ids ?? [] })),
    campaign_id: p.campaign_id ?? null,
    channels: p.post_targets.map((t) => ({ channel_id: t.channel_id, status: t.status, ...(t.unsure ? { may_be_out: true } : {}), text: t.text, settings: t.settings ?? {}, url: t.url, error: t.error, deleted_at: t.deleted_at ?? null, thread_urls: (t.parts ?? []).map((x) => x.url) })),
  };
}

/** An Inbox message as the API shows it: what a screen needs, not what replying needs later. */
export function toInboxItem(i: Item): ApiInboxItem {
  return {
    id: i.id,
    channel_id: i.channel_id,
    thread_id: i.thread_id,
    kind: i.kind,
    author_name: i.author_name,
    author_handle: i.author_handle,
    author_avatar_url: i.author_avatar,
    text: i.text,
    url: i.url,
    created_at: i.created_at,
    from_us: i.mine,
    liked: i.liked,
    hidden: i.hidden,
    status: i.status,
  };
}

/** Settings a channel's network doesn't take, or a choice it doesn't offer, are refused before saving. */
function checkSettings(channels: Map<string, Channel>, settings: Record<string, Record<string, string>>) {
  for (const [cid, s] of Object.entries(settings)) {
    const c = channels.get(cid);
    if (!c) continue;
    const n = networkOf(c.network);
    for (const [k, v] of Object.entries(s)) {
      const f = (n.fields ?? []).find((x) => x.key === k);
      if (!f) throw new ApiError(400, "invalid_request", `${c.name}: ${n.name} has no setting "${k}"`);
      if (f.kind === "select" && f.options && !f.options.some((o) => o.value === v)) throw new ApiError(400, "invalid_request", `${c.name}: ${f.label} must be one of ${f.options.map((o) => o.value).join(", ")}`);
    }
  }
}

/** Who the audit log credits an API request to: the key's person through a key ("api") or a connected app ("app").
 *  The agent (keyId "agent") and our iPhone app are the signed-in person themselves. */
export function apiActor(ctx: Pick<ApiCtx, "keyId" | "userId" | "via">): Actor {
  return { id: ctx.userId, kind: ctx.keyId === "agent" || ctx.via === "phone" ? "user" : ctx.via === "oauth" ? "app" : "api", label: null };
}

/** Throws when a post also goes to YouTube: only people in the app change those (the agent's attach_when_done). */
export async function assertOutsidePost(workspaceId: string, postId: string) {
  const [p, channels] = await Promise.all([getPost(workspaceId, postId), listChannels(workspaceId)]);
  if (p && hasAppOnly(p, appOnlyIds(channels))) throw new ApiError(403, "forbidden", APP_ONLY_POST);
}

/** Every action runs as the request's actor, so the lib functions it reaches record it as the API or an app. */
export function realOps(ctx: ApiCtx): Ops {
  // A brand key (partner API) gets a second lock that checks every id and answer against its one brand.
  const ops =
    ctx.keyKind === "brand" && ctx.brandIds?.length === 1
      ? brandOnly(opsFor(ctx), ctx.brandIds[0], { mediaBrands: (ids) => mediaBrands(ctx.workspaceId, ids), itemChannel: (id) => itemChannel(ctx.workspaceId, id) })
      : opsFor(ctx);
  const who = apiActor(ctx);
  return Object.fromEntries(Object.entries(ops).map(([k, f]) => [k, (...a: unknown[]) => runAs(who, () => (f as (...x: unknown[]) => Promise<unknown>)(...a))])) as unknown as Ops;
}

/** The brand of each of these files in the workspace. */
async function mediaBrands(workspaceId: string, ids: string[]): Promise<Map<string, string | null>> {
  if (!ids.every(isId)) throw new ApiError(400, "invalid_request", "A file must be an id from list_media");
  const { data, error } = await adminClient().from("media").select("id, brand_id").eq("workspace_id", workspaceId).in("id", ids);
  if (error) throw new ApiError(503, "unavailable", "Couldn't check the files just now. Try again in a moment.");
  return new Map((data ?? []).map((m) => [m.id as string, (m.brand_id as string | null) ?? null]));
}

function opsFor(ctx: ApiCtx): Ops {
  // A brand-limited member sees their brands' files and their own uploads. A brand key acts as the partner's owner,
  // so "their own uploads" would be every customer's: it sees its brand's files only.
  const mediaScope: MediaScope = { brandIds: ctx.brandIds, userId: ctx.keyKind === "brand" ? "" : ctx.userId };
  // Files a brand key adds belong to its brand.
  const homeBrand = ctx.keyKind === "brand" ? brandOfScope(ctx.brandIds) : null;
  // Webhooks see every brand's posts, so only owners and admins manage them.
  const manager = () => {
    if (ctx.keyKind === "brand") throw new ApiError(403, "forbidden", "Brand keys can't manage webhooks");
    if (ctx.role !== "owner" && ctx.role !== "admin") throw new ApiError(403, "forbidden", "Only owners and admins can manage webhooks");
  };
  const hook = async (id: string) => {
    const h = (await listWebhooks(ctx.workspaceId)).find((x) => x.id === id);
    if (!h) throw notFound("Webhook");
    return h;
  };
  const actor = { role: ctx.role, brandIds: ctx.brandIds, brandId: null };
  const scopeFor = (brandId: string | null) => {
    if (!brandId) return ctx.brandIds;
    if (!mayUseBrand(ctx, brandId)) throw notFound("Brand");
    return [brandId];
  };
  // Every list of channels below comes from here, so a YouTube channel is never shown and its id is never accepted.
  const channelsFor = async (brandIds: string[] | null) => outsideChannels(await listChannels(ctx.workspaceId, brandIds));
  const hiddenIds = async () => appOnlyIds(await listChannels(ctx.workspaceId));
  const load = async (id: string) => {
    const [p, hidden] = await Promise.all([getPost(ctx.workspaceId, id), hiddenIds()]);
    const seen = p && mayUseBrand(ctx, p.brand_id) ? outsidePost(p, hidden) : null;
    if (!seen) throw notFound("Post");
    return { post: seen, locked: hasAppOnly(p!, hidden) };
  };
  const loadToChange = async (id: string) => {
    const { post, locked } = await load(id);
    if (locked) throw new ApiError(403, "forbidden", APP_ONLY_POST);
    return post;
  };
  // publish_at "best": the next of the workspace's best hours, at least 30 minutes from now.
  const resolveBest = async <F extends { publishAt?: string | null }>(f: F): Promise<F> => {
    if (f.publishAt !== "best") return f;
    const at = nextBestTime(await suggestedTimes(ctx.workspaceId, ctx.timezone, 7, (await channelsFor(null)).map((c) => c.id)), ctx.timezone);
    if (!at) throw new ApiError(400, "invalid_request", "There aren't enough results yet to know the best times. Send a time, or use mode queue.");
    return { ...f, publishAt: at.toISOString() };
  };
  const checkFiles = async (wanted: string[]) => {
    // Files (and covers) must be this workspace's, drafts included.
    const files = [...new Set(wanted.filter(Boolean))];
    if (files.length) {
      if (!files.every(isId)) throw new ApiError(400, "invalid_request", "A cover must be a file id from list_media");
      let q = adminClient().from("media").select("id").eq("workspace_id", ctx.workspaceId).in("id", files);
      // A brand-limited key can only attach files it may see.
      const only = mediaFilter(mediaScope);
      if (only) q = q.or(only);
      const { data, error } = await q;
      if (error) throw new ApiError(503, "unavailable", "Couldn't check the files just now. Try again in a moment.");
      const found = new Set((data ?? []).map((m) => m.id as string));
      const missing = files.find((f) => !found.has(f));
      if (missing) throw new ApiError(400, "invalid_request", `File ${missing} isn't in this workspace's media library`);
    }
  };
  const save = async (input: SaveInput) => {
    const channels = new Map((await channelsFor(ctx.brandIds)).map((c) => [c.id, c]));
    for (const t of input.targets) if (!channels.has(t.channelId)) throw new ApiError(400, "invalid_request", `Channel ${t.channelId} isn't in this workspace. Use an id from list_channels.`);
    checkSettings(channels, Object.fromEntries(input.targets.map((t) => [t.channelId, t.settings])));
    await checkFiles([...input.mediaIds, ...input.targets.map((t) => t.settings.cover ?? ""), ...(input.thread ?? []).flatMap((p) => p.mediaIds)]);
    const r = await savePost(ctx.workspaceId, ctx.userId, input, actor);
    return toPost((await load(r.id)).post);
  };
  const targetsOf = (channelIds: string[], f: PostFields, cur?: PostRow) => {
    const before = new Map((cur?.post_targets ?? []).map((t) => [t.channel_id, t]));
    for (const k of [...Object.keys(f.channelText ?? {}), ...Object.keys(f.settings ?? {})])
      if (!channelIds.includes(k)) throw new ApiError(400, "invalid_request", `channel_text and settings can only name the post's channels: ${k}`);
    return channelIds.map((channelId) => ({
      channelId,
      text: f.channelText ? (f.channelText[channelId] ?? null) : (before.get(channelId)?.text ?? null),
      settings: f.settings ? (f.settings[channelId] ?? {}) : (before.get(channelId)?.settings ?? {}),
    }));
  };

  // The Inbox: the channels of the brands the key may use, and a message only through its channel. Anything else is
  // "not found".
  const inboxScope = async () => (await channelsFor(ctx.brandIds)).map((c) => c.id);
  const inboxChannel = async (channelId: string) => {
    if (!(await inboxScope()).includes(channelId)) throw notFound("Channel");
  };
  const inboxItem = async (itemId: string) => {
    const ch = await itemChannel(ctx.workspaceId, itemId);
    if (!ch || !(await inboxScope()).includes(ch)) throw notFound("Message");
  };

  const oneMedia = async (mediaId: string): Promise<ApiMedia | null> => {
    const { data } = must(await adminClient().from("media").select("id, name, mime, size, alt, created_at, brand_id").eq("id", mediaId).eq("workspace_id", ctx.workspaceId).maybeSingle());
    if (!data) return null;
    const [m] = await mediaThumbs(ctx.workspaceId, [mediaId]);
    return { id: mediaId, name: data.name as string, mime: data.mime as string, size: data.size as number, alt: (data.alt as string | null) ?? null, created_at: data.created_at as string, preview_url: m?.thumb ?? null, brand_id: (data.brand_id as string | null) ?? null };
  };
  const toGeneration = async (g: Generation): Promise<ApiGeneration> => ({
    id: g.id,
    kind: g.kind,
    brand_id: g.brand_id ?? null,
    model: g.model,
    prompt: g.prompt,
    status: g.status,
    error: g.error,
    media: g.media_id ? await oneMedia(g.media_id) : null,
    credits: g.credits,
    reason: g.reason,
    created_at: g.created_at,
  });

  return {
    async brands() {
      const [list, flags] = await Promise.all([listBrands(ctx.workspaceId), brandStyleFlags(ctx.workspaceId).catch(() => new Map<string, { website: string | null; hasStyle: boolean }>())]);
      return list.filter((b) => mayUseBrand(ctx, b.id)).map((b) => ({ id: b.id, name: b.name, needs_approval: b.needs_approval, website: flags.get(b.id)?.website ?? null, has_style: flags.get(b.id)?.hasStyle ?? false }));
    },
    async channels(brandId) {
      return (await channelsFor(scopeFor(brandId))).map(toChannel);
    },
    async channelGroups(): Promise<ApiChannelGroup[]> {
      const [groups, channels] = await Promise.all([listGroups(ctx.workspaceId, ctx.brandIds), channelsFor(ctx.brandIds)]);
      return groups.map((g) => ({ id: g.id, name: g.name, brand_id: g.brand_id, channel_ids: groupChannels(g, channels) })).filter((g) => g.channel_ids.length);
    },
    async campaigns() {
      const all = await listCampaigns(ctx.workspaceId, ctx.brandIds);
      const counts = await campaignCounts(ctx.workspaceId, all.map((c) => c.id), await hiddenIds());
      return all.map((c) => ({ id: c.id, name: c.name, color: c.tone, brand_id: c.brand_id, ...(counts[c.id] ?? { scheduled: 0, published: 0, failed: 0, drafts: 0, engagements: 0 }) }));
    },
    async posts(from, to, brandId) {
      const [list, hidden] = await Promise.all([postsBetween(ctx.workspaceId, from, to, scopeFor(brandId)), hiddenIds()]);
      return list.flatMap((p) => outsidePost(p, hidden) ?? []).map(toPost);
    },
    async post(id) {
      return toPost((await load(id)).post);
    },
    async create(f) {
      f = await resolveBest(f);
      return save({ text: f.text ?? "", mediaIds: f.mediaIds ?? [], thread: f.thread ?? [], campaignId: f.campaignId ?? null, targets: targetsOf(f.channelIds, f), publishAt: f.publishAt ?? null, mode: f.mode });
    },
    async update(id, f) {
      f = await resolveBest(f);
      const cur = await loadToChange(id);
      if (!EDITABLE.includes(cur.status)) throw new ApiError(409, "conflict", "This post already went out");
      const mode = f.mode ?? (cur.status === "draft" ? "draft" : "schedule");
      const publishAt = f.publishAt !== undefined ? f.publishAt : cur.publish_at;
      if ((mode === "draft" || mode === "schedule") && !publishAt) throw new ApiError(400, "invalid_request", `publish_at is required when mode is ${mode}`);
      const channelIds = f.channelIds ?? cur.post_targets.map((t) => t.channel_id);
      return save({ id, text: f.text ?? cur.text, mediaIds: f.mediaIds ?? cur.media_ids ?? [], thread: f.thread ?? threadOf(cur.thread), campaignId: f.campaignId, targets: targetsOf(channelIds, f, cur), publishAt, mode });
    },
    async remove(id) {
      const cur = await loadToChange(id);
      if (cur.status === "publishing") throw new ApiError(409, "conflict", "This post is going out right now. Try again in a minute.");
      await assertPostAccess(ctx.workspaceId, id, ctx.brandIds);
      const target = await postTarget(ctx.workspaceId, id);
      await deletePost(ctx.workspaceId, id);
      await record({ workspaceId: ctx.workspaceId, action: "post.deleted", target });
    },
    async uploadFromLink(url, alt) {
      return (await oneMedia(await uploadFromLink(ctx.workspaceId, ctx.userId, url, alt, homeBrand)))!;
    },
    async generate(r) {
      const g = await startGeneration({ workspaceId: ctx.workspaceId, userId: ctx.userId, brandId: ctx.spendBrand !== undefined ? ctx.spendBrand : brandOfScope(ctx.brandIds) }, r);
      return { ...(await toGeneration(g)), credits_charged: g.status === "failed" ? 0 : g.credits, credits_left: g.creditsLeft };
    },
    async credits(): Promise<ApiCredits> {
      const c = await creditsOf(ctx.workspaceId);
      return { plan: c.plan, plan_credits: c.planTotal, plan_credits_left: c.planLeft, bought_credits_left: c.bought, credits_left: c.left, refills_at: c.refillAt };
    },
    async generation(genId) {
      const g = await getGeneration(ctx.workspaceId, genId);
      if (ctx.keyKind === "brand" && !mayUseBrand(ctx, g.brand_id ?? null)) throw notFound("Generation");
      return toGeneration(g);
    },
    async webhooks() {
      manager();
      return listWebhooks(ctx.workspaceId);
    },
    async createWebhook(url, events) {
      manager();
      return createWebhook(ctx.workspaceId, ctx.userId, url, events);
    },
    async setWebhook(id, enabled) {
      manager();
      await hook(id);
      await setWebhookOn(ctx.workspaceId, id, enabled);
      return hook(id);
    },
    async deleteWebhook(id) {
      manager();
      await hook(id);
      await deleteWebhook(ctx.workspaceId, id);
    },
    async testWebhook(id) {
      manager();
      await hook(id);
      await testWebhook(ctx.workspaceId, id);
    },
    async unpublish(id, channelIds) {
      const cur = await loadToChange(id);
      const inPost = new Set(cur.post_targets.map((t) => t.channel_id));
      const missing = (channelIds ?? []).find((c) => !inPost.has(c));
      if (missing) throw new ApiError(400, "invalid_request", `Channel ${missing} isn't in this post`);
      try {
        const r = await unpublishPost(ctx.workspaceId, id, channelIds ?? "all", { role: ctx.role, brandIds: ctx.brandIds });
        return {
          deleted: r.postDeleted,
          channels: r.results.map((c) => ({ channel_id: c.channelId, name: c.channelName, network: c.network, result: c.result, error: c.error, note: c.note, url: c.url })),
        };
      } catch (e) {
        if (e instanceof UnpublishError) throw new ApiError(e.code === "not_found" ? 404 : e.code === "forbidden" ? 403 : 409, e.code, e.message);
        throw e;
      }
    },
    async retry(id, channelIds, fixes = {}) {
      await loadToChange(id);
      const settings = Object.fromEntries(Object.entries(fixes).map(([c, f]) => [c, f.settings ?? {}]));
      checkSettings(new Map((await channelsFor(ctx.brandIds)).map((c) => [c.id, c])), settings);
      await checkFiles(Object.values(settings).map((x) => x.cover ?? ""));
      try {
        await retryPost(ctx.workspaceId, ctx.userId, id, channelIds, actor, fixes);
      } catch (e) {
        if (e instanceof RetryError) throw new ApiError(e.code === "conflict" ? 409 : 400, e.code, e.message);
        throw e;
      }
      return toPost((await load(id)).post);
    },
    async notifications(q) {
      // A page can hold fewer than its limit: YouTube events are left out after it's cut, so the cursor still works.
      const page = await listNotifications(ctx.workspaceId, scopeFor(q.brandId), q);
      return { ...page, notifications: page.notifications.filter((n) => !isAppOnly(n.network)) };
    },
    async media() {
      return (await listMedia(ctx.workspaceId, mediaScope)).map((m) => ({ id: m.id, name: m.name, mime: m.mime, size: m.size, alt: m.alt, created_at: m.created_at, preview_url: m.thumb, brand_id: m.brand_id ?? null }));
    },
    async nextSlot() {
      try {
        return (await queueTime(ctx.workspaceId)).toISOString();
      } catch (e) {
        throw new ApiError(409, "conflict", e instanceof Error ? e.message : String(e));
      }
    },
    async inbox(q) {
      if (q.channelId) await inboxChannel(q.channelId);
      const channels = await channelsFor(ctx.brandIds);
      const ids = channels.map((c) => c.id);
      // Errors only for channels whose network has an Inbox that's switched on, like the Inbox screen.
      const reading = channels.filter((c) => {
        const box = providerOf(c.network)?.inbox;
        return box && (box.enabled ? box.enabled() : true);
      });
      const [rows, open, errors] = await Promise.all([
        listThreads(ctx.workspaceId, { status: q.status, channelIds: ids, channelId: q.channelId, kind: q.kind }),
        openIn(ctx.workspaceId, ids),
        inboxErrors(reading.map((c) => c.id)),
      ]);
      return { threads: rows.map((r) => ({ channel_id: r.channelId, thread_id: r.threadId, last: toInboxItem(r.last), count: r.count, open_count: r.open })), open_count: open, errors };
    },
    async inboxThread(channelId, threadId) {
      await inboxChannel(channelId);
      const t = await getThread(ctx.workspaceId, channelId, threadId);
      if (!t.items.length) throw notFound("Thread");
      return { post: t.post, items: t.items.map(toInboxItem) };
    },
    async replyInbox(itemId, text) {
      await inboxItem(itemId);
      const saved = await replyTo(ctx.workspaceId, ctx.userId, itemId, text);
      return saved ? toInboxItem(saved) : null;
    },
    async suggestInboxReply(itemId) {
      if (!process.env.ANTHROPIC_API_KEY) throw new ApiError(503, "unavailable", "Suggestions aren't set up yet");
      await inboxItem(itemId);
      return suggestReply(ctx.workspaceId, ctx.userId, itemId);
    },
    async likeInbox(itemId, on) {
      await inboxItem(itemId);
      await setLiked(ctx.workspaceId, itemId, on);
    },
    async setInboxStatus(channelId, threadId, status) {
      await inboxChannel(channelId);
      await setThreadStatus(ctx.workspaceId, channelId, threadId, status);
    },
    async analytics(days, channelId) {
      const allowed = await channelsFor(ctx.brandIds);
      if (channelId && !allowed.some((c) => c.id === channelId)) throw notFound("Channel");
      const scope = channelId ?? allowed.map((c) => c.id);
      const a = await analytics(ctx.workspaceId, ctx.timezone, days, scope);
      const t = (x: typeof a.current) => ({ posts: x.posts, reach: x.views, engagements: x.engagement, engagement_rate: x.rate, posts_with_results: x.withStats });
      const enough = a.best.reduce((s, c) => s + c.posts, 0) >= 10;
      return {
        days: a.days,
        since: a.since,
        current: t(a.current),
        previous: t(a.previous),
        best_times: enough
          ? a.best
              .filter((c) => c.posts >= 2)
              .sort((x, y) => y.engagement - x.engagement)
              .slice(0, 3)
              .map((c) => ({ weekday: WEEKDAYS[c.day], hour: c.hour }))
          : [],
        formats: a.formats.map((f) => ({ format: f.format, posts: f.posts, average_engagements: f.avg })),
        top_posts: a.top.slice(0, 5).map((p) => ({ id: p.id, channel_id: p.channelId, published_at: p.at, text: p.text, url: p.url, engagements: p.m?.engagement ?? 0, engagement_rate: p.rate })),
      };
    },
  };
}
