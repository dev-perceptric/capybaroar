import "server-only";
import { adminClient } from "./supabase/server";
import { must, said, soft } from "./must";
import { mediaInfo } from "./media";
import { listChannels } from "./channels";
import { providerOf } from "./providers";
import { fieldShown, isPdfMime, limitOf, textLength, networkOf, type NetworkId, type ThreadPart } from "./networks";
import { cleanThread, partProblem, partSettings, storedThread, threadOf, type StoredPart } from "./thread";
import { nextQueueSlot, type Slot } from "./queue";
import { assertCanSchedule } from "./billing";
import { assertXRoom } from "./xLimits";
import { mayUseBrand } from "./brands";
import { sendReviewMail } from "./alerts";
import { sendsToReview } from "./publisher";
import { assertCampaign } from "./campaigns";
import { emit } from "./webhooks";
import { goodTime } from "./postTime";
import { fixedTargets, retryChannels, type RetryFixes } from "./retryRules";
import type { Role } from "./session";

/** "deleted": deleted on every channel it went out on (Delete everywhere). Kept for Analytics, off the calendar. */
export type PostStatus = "draft" | "review" | "scheduled" | "publishing" | "published" | "partial" | "failed" | "deleted";
export type TargetRow = {
  id: string;
  channel_id: string;
  status: "pending" | "publishing" | "published" | "failed";
  text: string | null;
  settings: Record<string, string>;
  url: string | null;
  error: string | null;
  /** It may be out: the network never answered. A person looks and says (answerUnsure); nothing sends it again. */
  unsure: boolean;
  note: string | null;
  /** When it was deleted on the network (the status stays "published"). */
  deleted_at: string | null;
  /** A thread's parts after the first that went out on this channel, in order. */
  parts: { id: string; url: string | null }[];
};
/** `thread`: the parts after the first, as stored. */
export type PostRow = { id: string; text: string; media_ids: string[]; thread: StoredPart[]; status: PostStatus; publish_at: string | null; brand_id: string | null; campaign_id: string | null; post_targets: TargetRow[] };

const COLS = "id, text, media_ids, thread, status, publish_at, brand_id, campaign_id, post_targets(id, channel_id, status, text, settings, url, error, unsure, note, deleted_at, parts)";

/** Posts in a time range; `scope` keeps only these brands' (null: every post). Posts deleted everywhere are left out. */
export async function postsBetween(workspaceId: string, from: Date, to: Date, scope: string[] | null = null): Promise<PostRow[]> {
  if (scope && !scope.length) return [];
  let q = adminClient().from("posts").select(COLS).eq("workspace_id", workspaceId).neq("status", "deleted").gte("publish_at", from.toISOString()).lt("publish_at", to.toISOString());
  if (scope) q = q.in("brand_id", scope);
  const { data, error } = await q.order("publish_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as PostRow[];
}

/** Posts around now, for the calendar's opening week. The grid is drawn in the viewer's time zone, which the server
 * doesn't know, so this covers any zone's current week: it starts at most 7 days back and ends at most 7 days ahead. */
export async function postsAroundNow(workspaceId: string, scope: string[] | null = null) {
  const now = Date.now();
  const from = new Date(now - 8 * 86400000);
  const to = new Date(now + 8 * 86400000);
  return { from: from.toISOString(), to: to.toISOString(), posts: await postsBetween(workspaceId, from, to, scope) };
}

/** One channel's part of a post: its own text (null = the shared text) and the network's settings. */
export type TargetInput = { channelId: string; text: string | null; settings: Record<string, string> };

export type SaveInput = {
  id?: string;
  text: string;
  mediaIds: string[];
  targets: TargetInput[];
  publishAt: string | null;
  /** draft: keep; schedule: at publishAt; now: right away; queue: the next free saved time slot. */
  mode: "draft" | "schedule" | "now" | "queue";
  /** A thread's parts after the first. Networks without threads post the first only. */
  thread?: ThreadPart[];
  /** The campaign it belongs to. Leaving it out keeps the post's campaign; null takes it out. */
  campaignId?: string | null;
  /** Send only these failed channels of a saved post again (retryPost). The post's other channels stay as they are,
   *  and a post that partly went out can be retried. */
  retry?: boolean;
};

const EDITABLE: PostStatus[] = ["draft", "review", "scheduled", "failed"];

/** Who is saving, when it's a person: their role decides approval, their brands what they may touch. */
export type Actor = { role: Role; brandIds: string[] | null; brandId: string | null };

/** The person behind work done later on their behalf (a feed, an evergreen post), as an actor. Null once they left. */
export async function memberActor(workspaceId: string, userId: string | null, brandId: string | null): Promise<Actor | null> {
  if (!userId) return null;
  const { data } = must(await adminClient().from("members").select("role, brand_ids").eq("workspace_id", workspaceId).eq("user_id", userId).maybeSingle());
  if (!data || data.role === "client") return null;
  const role = data.role as Role;
  return { role, brandIds: role === "owner" || role === "admin" ? null : ((data.brand_ids as string[] | null) ?? null), brandId };
}

// The database can't store this one, and text copied from some apps carries it.
const storable = (t: string) => t.replaceAll("\u0000", "");
/** Text without the characters nobody can see, to tell an empty post from a written one. */
const visible = (t: string) => t.replace(/[\p{Cf}\s]/gu, "");

/** Everything that would stop this post going out, checked per channel before anything is saved. */
async function validate(workspaceId: string, input: SaveInput, publishAt: Date, channels: Awaited<ReturnType<typeof listChannels>>) {
  const byId = new Map(channels.map((c) => [c.id, c]));
  if (!input.targets.length) throw new Error("Pick at least one channel");
  if (publishAt.getTime() < Date.now() - 60000) throw new Error("Pick a time in the future");
  const thread = input.thread ?? [];
  const coverIds = input.targets.map((t) => t.settings.cover).filter(Boolean);
  const all = await mediaInfo(workspaceId, [...new Set([...input.mediaIds, ...coverIds, ...thread.flatMap((p) => p.mediaIds)])]);
  const media = input.mediaIds.map((id) => all.find((m) => m.id === id)).filter((m) => m !== undefined);
  if (media.length !== input.mediaIds.length) throw new Error("A file in this post was deleted");
  const partMedia = thread.map((p) => p.mediaIds.map((id) => all.find((m) => m.id === id)).filter((m) => m !== undefined));
  if (partMedia.some((m, i) => m.length !== thread[i].mediaIds.length)) throw new Error("A file in this thread was deleted");
  if ([...media, ...partMedia.flat()].some((m) => m.mime.startsWith("audio/"))) throw new Error("Audio can't go on a post on its own. Use a picture or a video.");
  for (const t of input.targets) {
    const c = byId.get(t.channelId);
    if (!c) throw new Error("A channel in this post was removed");
    if (c.status === "reconnect") throw new Error(`Reconnect ${c.name} first`);
    const n = networkOf(c.network as NetworkId);
    if (!n.documents && [...media, ...partMedia.flat()].some((m) => isPdfMime(m.mime))) throw new Error(`${c.name}: PDFs can only go to LinkedIn`);
    const text = (t.text ?? input.text).trim();
    if (!visible(text) && !media.length) throw new Error(`${c.name}: write something or add media`);
    const limit = limitOf(c);
    if (textLength(c.network, text) > limit) throw new Error(`${c.name}: ${n.name} posts are up to ${limit.toLocaleString("en-US")} characters`);
    for (const f of n.fields ?? []) if (f.required && fieldShown(f, t.settings, n.fields) && !t.settings[f.key]?.trim()) throw new Error(`${c.name}: ${f.label} is required`);
    const cover = t.settings.cover ? (all.find((m) => m.id === t.settings.cover) ?? null) : null;
    const reason = providerOf(c.network)?.check?.({ text, media, settings: t.settings, cover });
    if (reason) throw new Error(`${c.name}: ${reason}`);
    if (!n.thread) continue;
    for (const [i, part] of thread.entries()) {
      const why = partProblem(part, i + 2, limit, n.name, (t) => textLength(c.network, t)) ?? providerOf(c.network)?.check?.({ text: part.text, media: partMedia[i], settings: partSettings(t.settings) });
      if (why) throw new Error(`${c.name}: ${why.startsWith("Post ") ? why : `post ${i + 2} of the thread: ${why}`}`);
    }
  }
}

/** The next free slot of the workspace's queue. Throws when it has no slots or none is free in 8 weeks. */
export async function queueTime(workspaceId: string): Promise<Date> {
  const db = adminClient();
  const { data: ws } = must(await db.from("workspaces").select("queue, timezone").eq("id", workspaceId).single());
  const slots = (ws?.queue ?? []) as Slot[];
  if (!slots.length) throw new Error("Add time slots to your queue in Settings first");
  const { data: taken } = must(await db.from("posts").select("publish_at").eq("workspace_id", workspaceId).in("status", ["scheduled", "publishing"]).gte("publish_at", new Date().toISOString()));
  const at = nextQueueSlot(slots, ws!.timezone as string, new Set((taken ?? []).map((p) => new Date(p.publish_at as string).getTime())));
  if (!at) throw new Error("No free slot in the next 8 weeks");
  return at;
}

/**
 * Save a draft or send a post out. Sending checks every channel first and queues one job per channel. A post belongs
 * to its channels' brand. With an `actor`, an editor's post to a brand that needs approval goes to review instead,
 * with no jobs, and the approvers are emailed. The post, its channels and its jobs are saved in one step (save_post in
 * 062): all of it or none, one save at a time per workspace. `expect`: the statuses it must still have by then, so
 * Approve or Retry pressed twice acts once.
 */
export async function savePost(workspaceId: string, userId: string, input: SaveInput, actor?: Actor, expect?: PostStatus[]): Promise<{ id: string; publishAt: string | null; status: PostStatus }> {
  const sending = input.mode !== "draft";
  input = {
    ...input,
    text: storable(input.text),
    thread: cleanThread(input.thread)?.map((p) => ({ ...p, text: storable(p.text) })),
    targets: input.targets.map((t) => ({ ...t, text: t.text === null ? null : storable(t.text), settings: Object.fromEntries(Object.entries(t.settings).map(([k, v]) => [k, typeof v === "string" ? storable(v) : v])) })),
  };
  const db = adminClient();
  type Cur = { status: PostStatus; brand_id: string | null; campaign_id: string | null };
  let cur: Cur | null = null;
  if (input.id) {
    const { data } = must(await db.from("posts").select("status, brand_id, campaign_id").eq("id", input.id).eq("workspace_id", workspaceId).maybeSingle());
    if (!data || (actor && !mayUseBrand(actor, data.brand_id as string | null))) throw new Error("Post not found");
    cur = data as Cur;
    if (!EDITABLE.includes(cur.status) && !(input.retry && cur.status === "partial")) throw new Error("This post already went out");
  } else if (input.retry) throw new Error("Post not found");
  const channels = await listChannels(workspaceId);
  // Every channel and file must be this workspace's, drafts too (the API checks the same in ops.ts).
  if (input.targets.some((t) => !channels.some((c) => c.id === t.channelId))) throw new Error("Channel not found");
  const fileIds = [...new Set([...input.mediaIds, ...(input.thread ?? []).flatMap((p) => p.mediaIds)])];
  if (fileIds.length && (await mediaInfo(workspaceId, fileIds)).length !== fileIds.length) throw new Error("File not found");
  const brands = [...new Set(input.targets.map((t) => channels.find((c) => c.id === t.channelId)?.brand_id ?? null))];
  if (brands.length > 1) throw new Error("Pick channels from one brand");
  const brandId = input.targets.length ? brands[0] : (cur?.brand_id ?? actor?.brandId ?? null);
  if (actor && !mayUseBrand(actor, brandId)) throw new Error("You can't post to this brand");
  const campaignId = input.campaignId === undefined ? (cur?.campaign_id ?? null) : input.campaignId;
  if (campaignId) await assertCampaign(workspaceId, campaignId, brandId);
  if (sending) await assertCanSchedule(workspaceId, input.id);
  // Sending checks this in validate; a draft checks it here.
  if (!sending && input.mediaIds.length && (await mediaInfo(workspaceId, input.mediaIds)).some((m) => m.mime.startsWith("audio/"))) throw new Error("Audio can't go on a post on its own. Use a picture or a video.");
  const { data: brand } = brandId ? must(await db.from("brands").select("name, needs_approval").eq("id", brandId).eq("workspace_id", workspaceId).maybeSingle()) : { data: null };
  const review = sending && sendsToReview(actor?.role, !!brand?.needs_approval);
  const status: PostStatus = !sending ? "draft" : review ? "review" : "scheduled";
  let at = input.mode === "now" ? new Date() : input.mode === "queue" ? await queueTime(workspaceId) : input.publishAt ? goodTime(input.publishAt) : null;
  if (sending) {
    if (!at) throw new Error("Pick a time");
    await validate(workspaceId, input, input.mode === "now" ? new Date(Date.now() + 60000) : at, channels);
    const onX = input.targets.filter((t) => channels.some((c) => c.id === t.channelId && c.network === "x"));
    await assertXRoom(workspaceId, onX.map((t) => ({ text: t.text?.trim() ? t.text : input.text, thread: input.thread ?? [], settings: t.settings })), at, input.id);
  }
  const text = input.text.trim();
  const save = () =>
    db.rpc("save_post", {
      p: {
        workspace: workspaceId,
        user: userId || null,
        id: input.id ?? null,
        row: { brand_id: brandId, text, media_ids: input.mediaIds, thread: storedThread(input.thread ?? []), campaign_id: campaignId, status, publish_at: at?.toISOString() ?? null, submitted_by: review ? userId : null },
        targets: input.targets.map((t) => ({ channel_id: t.channelId, text: t.text?.trim() ? t.text : null, settings: t.settings })),
        retry: !!input.retry,
        slot: input.mode === "queue" && status === "scheduled",
        ...(expect ? { expect } : {}),
      },
    });
  let { data: id, error } = await save();
  // Someone took the slot between looking and saving: take the next one.
  for (let i = 0; error?.message === "slot_taken" && i < 50; i++) {
    at = await queueTime(workspaceId);
    ({ data: id, error } = await save());
  }
  if (error) throw error.message === "slot_taken" ? new Error("The queue is busy. Try again in a moment.") : said(error);
  if (review && cur?.status !== "review") {
    await sendReviewMail("submitted", { workspaceId, brandId, brandName: (brand?.name as string | undefined) ?? "brand", text, authorId: userId });
    await emit(workspaceId, "post.in_review", { post_id: id, brand_id: brandId, publish_at: at?.toISOString() ?? null, text });
  }
  return { id: id as string, publishAt: at?.toISOString() ?? null, status };
}

/**
 * Send a post's failed channels again, right away: all of them, or the picked ones. It's the calendar's own way to
 * retry (save the post again with mode now), so the plan, settings, brand and approval checks are the same, and an
 * editor's retry to a brand that needs approval waits in review. Channels that went out are never sent twice.
 * `fixes` corrects a channel's text and settings on the way.
 */
export async function retryPost(workspaceId: string, userId: string, id: string, channelIds: string[] | null, actor?: Actor, fixes?: RetryFixes) {
  const p = await getPost(workspaceId, id);
  if (!p || (actor && !mayUseBrand(actor, p.brand_id))) throw new Error("Post not found");
  const send = retryChannels(p, channelIds);
  return savePost(
    workspaceId,
    userId,
    {
      id: p.id,
      text: p.text,
      mediaIds: p.media_ids ?? [],
      thread: threadOf(p.thread),
      campaignId: p.campaign_id,
      targets: fixedTargets(p.post_targets, send, fixes),
      publishAt: null,
      mode: "now",
      retry: true,
    },
    actor,
    ["failed", "partial"],
  );
}

export type TargetResult = {
  targetId: string;
  publishedAt: string | null;
  metrics: { fetchedAt: string; views: number | null; reach: number | null; impressions: number | null; likes: number | null; comments: number | null; shares: number | null; saves: number | null; clicks: number | null } | null;
};

/** When each channel of a post went out and its latest numbers (none until the first stats check). */
export async function postResults(workspaceId: string, postId: string): Promise<TargetResult[]> {
  const { data, error } = await adminClient()
    .from("post_targets")
    .select("id, published_at, post_metrics(fetched_at, views, reach, impressions, likes, comments, shares, saves, clicks)")
    .eq("workspace_id", workspaceId)
    .eq("post_id", postId);
  if (error) throw new Error(error.message);
  type M = { fetched_at: string; views: number | null; reach: number | null; impressions: number | null; likes: number | null; comments: number | null; shares: number | null; saves: number | null; clicks: number | null };
  return ((data ?? []) as unknown as { id: string; published_at: string | null; post_metrics: M | M[] | null }[]).map((r) => {
    const m = Array.isArray(r.post_metrics) ? (r.post_metrics[0] ?? null) : r.post_metrics;
    return { targetId: r.id, publishedAt: r.published_at, metrics: m ? { fetchedAt: m.fetched_at, views: m.views, reach: m.reach, impressions: m.impressions, likes: m.likes, comments: m.comments, shares: m.shares, saves: m.saves, clicks: m.clicks } : null };
  });
}

/** One post of this workspace, or null when there is none. */
export async function getPost(workspaceId: string, id: string): Promise<PostRow | null> {
  const { data, error } = await adminClient().from("posts").select(COLS).eq("id", id).eq("workspace_id", workspaceId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as PostRow | null) ?? null;
}

/** Throws unless the post is this workspace's and this person may see its brand (null: every brand). */
export async function assertPostAccess(workspaceId: string, id: string, brandIds: string[] | null) {
  const { data } = must(await adminClient().from("posts").select("brand_id").eq("id", id).eq("workspace_id", workspaceId).maybeSingle());
  if (!data || !mayUseBrand({ brandIds }, data.brand_id as string | null)) throw new Error("Post not found");
}

/** Move a draft or scheduled post to a new time (drag on the calendar), with its jobs, in one step (move_post in 062).
 *  A post that would go out passes the plan check, and one that failed is checked again like a new one. */
export async function reschedulePost(workspaceId: string, id: string, publishAt: Date) {
  goodTime(publishAt);
  const cur = await getPost(workspaceId, id);
  if (!cur || !EDITABLE.includes(cur.status)) throw new Error("This post can't move");
  if (cur.status !== "draft" && publishAt.getTime() < Date.now()) throw new Error("Pick a time in the future");
  if (cur.status === "scheduled" || cur.status === "failed") await assertCanSchedule(workspaceId, id);
  if (cur.status === "failed") {
    const targets = cur.post_targets.map((t) => ({ channelId: t.channel_id, text: t.text, settings: t.settings ?? {} }));
    await validate(workspaceId, { text: cur.text, mediaIds: cur.media_ids ?? [], targets, thread: threadOf(cur.thread), publishAt: null, mode: "schedule" }, publishAt, await listChannels(workspaceId));
  }
  if (cur.status !== "draft") {
    const xs = new Set((await listChannels(workspaceId)).filter((c) => c.network === "x").map((c) => c.id));
    await assertXRoom(workspaceId, cur.post_targets.filter((t) => xs.has(t.channel_id) && t.status !== "published").map((t) => ({ text: t.text ?? cur.text, thread: threadOf(cur.thread), settings: t.settings ?? {} })), publishAt, id);
  }
  const { error } = await adminClient().rpc("move_post", { ws: workspaceId, pid: id, at: publishAt.toISOString() });
  if (error) throw said(error);
}

/** Copy a post as a draft a day later, or (`queue`) into the queue's next free slot. */
/** `skip`: channels the copy leaves out. */
export async function duplicatePost(workspaceId: string, userId: string, id: string, actor?: Actor, mode: "draft" | "queue" = "draft", skip: ReadonlySet<string> = new Set()): Promise<{ id: string; status: PostStatus }> {
  const db = adminClient();
  const { data: p } = must(await db.from("posts").select(COLS).eq("id", id).eq("workspace_id", workspaceId).single());
  if (!p) throw new Error("Post not found");
  const src = p as PostRow;
  const base = src.publish_at ? new Date(src.publish_at) : new Date();
  const at = new Date(Math.max(base.getTime(), Date.now()) + 86400000);
  return savePost(workspaceId, userId, {
    text: src.text,
    mediaIds: src.media_ids,
    thread: threadOf(src.thread),
    campaignId: src.campaign_id,
    targets: src.post_targets.filter((t) => !skip.has(t.channel_id)).map((t) => ({ channelId: t.channel_id, text: t.text, settings: t.settings ?? {} })),
    publishAt: at.toISOString(),
    mode,
  }, actor);
}

/** Removes a post with its jobs. Refused while it's going out: it would show up on the network with nothing here. */
export async function deletePost(workspaceId: string, id: string) {
  const { data, error } = await adminClient().rpc("delete_post", { ws: workspaceId, pid: id });
  if (error) throw said(error);
  if (!data) throw new Error("Post not found");
}

/** A post's status follows its channels: all out, some out, or all failed. A post deleted everywhere stays deleted. */
export async function settlePost(postId: string) {
  must(await adminClient().rpc("settle_post", { pid: postId }));
}

/** The network never said whether a channel's post went out, and the person looked: it's there, or it isn't. */
export async function answerUnsure(workspaceId: string, postId: string, channelId: string, there: boolean) {
  const { data } = must(await adminClient().rpc("answer_unsure", { ws: workspaceId, pid: postId, cid: channelId, there }));
  if (!data) throw new Error("This was already answered");
}

// Approvals

export type Comment = { id: number; author_name: string; kind: "comment" | "approved" | "rejected"; body: string; created_at: string };

export async function listComments(workspaceId: string, postId: string): Promise<Comment[]> {
  const { data, error } = await adminClient().from("post_comments").select("id, author_name, kind, body, created_at").eq("workspace_id", workspaceId).eq("post_id", postId).order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as Comment[];
}

/** Posts waiting for approval in these brands (null: every brand), soonest first. */
export async function postsInReview(workspaceId: string, scope: string[] | null): Promise<PostRow[]> {
  if (scope && !scope.length) return [];
  let q = adminClient().from("posts").select(COLS).eq("workspace_id", workspaceId).eq("status", "review");
  if (scope) q = q.in("brand_id", scope);
  const { data, error } = await q.order("publish_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as PostRow[];
}

type Reviewer = { userId: string | null; name: string; brandIds: string[] | null };

async function reviewPost(workspaceId: string, id: string, by: Reviewer) {
  const db = adminClient();
  const { data } = must(await db.from("posts").select(`${COLS}, created_by, submitted_by`).eq("id", id).eq("workspace_id", workspaceId).maybeSingle());
  const p = data as (PostRow & { created_by: string | null; submitted_by: string | null }) | null;
  if (!p || !mayUseBrand(by, p.brand_id)) throw new Error("Post not found");
  if (p.status !== "review") throw new Error("This post isn't waiting for approval");
  const { data: brand } = p.brand_id ? must(await db.from("brands").select("name").eq("id", p.brand_id).eq("workspace_id", workspaceId).maybeSingle()) : { data: null };
  return { p, brandName: (brand?.name as string | undefined) ?? "brand" };
}

/** Approve a post in review: it's scheduled exactly as savePost schedules it (now, when its time has passed). */
export async function approvePost(workspaceId: string, id: string, by: Reviewer) {
  const { p, brandName } = await reviewPost(workspaceId, id, by);
  const at = p.publish_at ? new Date(p.publish_at) : null;
  const late = !at || at.getTime() < Date.now() + 60000;
  await savePost(workspaceId, by.userId ?? p.created_by ?? "", {
    id: p.id,
    text: p.text,
    mediaIds: p.media_ids,
    thread: threadOf(p.thread),
    campaignId: p.campaign_id,
    targets: p.post_targets.map((t) => ({ channelId: t.channel_id, text: t.text, settings: t.settings ?? {} })),
    publishAt: p.publish_at,
    mode: late ? "now" : "schedule",
  }, undefined, ["review"]);
  // It's approved and scheduled: a missed line in its history doesn't undo that.
  soft("approval noted", await adminClient().from("post_comments").insert({ post_id: p.id, workspace_id: workspaceId, author: by.userId, author_name: by.name, kind: "approved", body: "" }));
  await sendReviewMail("approved", { workspaceId, brandId: p.brand_id, brandName, text: p.text, authorId: p.submitted_by ?? p.created_by });
  await emit(workspaceId, "post.approved", { post_id: p.id, brand_id: p.brand_id, approved_by: by.name });
}

/** Send a post in review back to draft, with what should change. */
export async function rejectPost(workspaceId: string, id: string, by: Reviewer, comment: string) {
  const body = comment.trim().slice(0, 2000);
  if (!body) throw new Error("Write what should change");
  const { p, brandName } = await reviewPost(workspaceId, id, by);
  const db = adminClient();
  const { data: held } = must(await db.rpc("hold_post", { ws: workspaceId, pid: p.id }));
  if (!held) throw new Error("This post isn't waiting for approval");
  const { error: e2 } = await db.from("post_comments").insert({ post_id: p.id, workspace_id: workspaceId, author: by.userId, author_name: by.name, kind: "rejected", body });
  if (e2) throw new Error(e2.message);
  await sendReviewMail("rejected", { workspaceId, brandId: p.brand_id, brandName, text: p.text, authorId: p.submitted_by ?? p.created_by, comment: body });
  await emit(workspaceId, "post.rejected", { post_id: p.id, brand_id: p.brand_id, rejected_by: by.name, comment: body });
}
