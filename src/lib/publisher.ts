// The publisher's rules, kept free of Supabase so tests can run them against fake networks and a fake store.
// - A job is claimed under a lock; a crashed worker's lock expires after 10 minutes (claim_jobs in SQL).
// - Once a network returns a post id it is saved before the job is marked done, and a target with a saved id is
//   never published again.
// - A send is marked (post_targets.sending) right before the request that makes it public. If the answer is lost, or the
//   server stops there, the network is asked what came of it (provider.outcome) before anything is sent again; when it
//   can't say, the channel fails as "unsure" and a person looks. Nothing is ever just sent a second time.
// - AuthError marks the channel "reconnect"; AuthError and PostError fail the target at once; other errors retry
//   with backoff until max_attempts.
// - A post that is a draft or waits for approval (HELD) is never published, whatever jobs exist for it. Approving it
//   queues fresh jobs.
// - A thread's parts after the first go out one by one, each answering the part before. Each part's id is saved before
//   the next goes out, and a retry starts at the first part with no saved id, so no part goes out twice. Once the
//   first post is live the target counts as published; parts that still fail for good leave a note and an alert.
// - Inbox reads (kind "inbox", one channel each) run on their own claim so they never hold up publishing. They don't
//   retry: the next round reads again. Items are saved before the cursor moves, and an item already saved is never
//   saved twice (unique per channel and network id), so a failed or repeated read loses and doubles nothing.
import { AuthError, PostError, Refused, certain, type Asked, type Publishable, type InboxItem, type MediaFile, type PostStats, type Provider, type Published, type Secret } from "./providers/types";
import type { ThreadPart } from "./networks";
import { partSettings } from "./thread";

export type Job = { id: number; kind: string; payload: Record<string, string>; attempts: number; max_attempts: number };

export type TargetCtx = {
  id: string;
  status: string;
  remoteId: string | null;
  postId: string;
  /** The post's own status: "review" and "draft" are never published. */
  postStatus?: string;
  workspaceId: string;
  channelId: string;
  channelName: string;
  channelStatus: string;
  network: string;
  accountId: string;
  text: string;
  settings: Record<string, string>;
  mediaIds: string[];
  /** Deleted on the network (Delete everywhere): no more results to read. */
  deletedAt?: string | null;
  /** A thread's parts after the first (empty on networks without threads), and those already out, in order. */
  thread?: ThreadPart[];
  parts?: Published[];
  /** The network was asked and hasn't been heard from: when, what it calls the request, and which part (0: the post). */
  sending?: Sending | null;
};

export type Sending = { at: string; ref: string | null; part: number };

/** A channel as the Inbox reads it: where the last read stopped and when it ran. */
export type InboxChannel = { id: string; workspaceId: string; name: string; network: string; accountId: string; status: string; cursor: string | null; fetchedAt: Date | null };

/** An item ready to save: its thread worked out, and open unless the channel wrote it. */
export type InboxRow = InboxItem & { threadId: string; status: "open" | "done" };

export interface Store {
  claim(worker: string, n: number): Promise<Job[]>;
  /** Claims inbox jobs only (claim leaves them out). */
  claimInbox(worker: string, n: number): Promise<Job[]>;
  jobDone(id: number, error: string | null): Promise<void>;
  jobRetry(id: number, runAfter: Date, error: string): Promise<void>;
  target(id: string): Promise<TargetCtx | null>;
  /** Marks the target as going out. False when the post was deleted, held or handed to another job meanwhile. */
  publishing(t: TargetCtx, jobId?: number): Promise<boolean | void>;
  /** Saves that the network is about to be asked, or (null) that it certainly didn't post. */
  sending(t: TargetCtx, mark: Sending | null): Promise<void>;
  published(t: TargetCtx, out: Published): Promise<void>;
  /** Saves a thread part that went out: `index` 0 is the second post. */
  savePart(t: TargetCtx, index: number, out: Published): Promise<void>;
  /** A live thread's remaining parts failed for good: keep why on the target. */
  threadStopped(t: TargetCtx, error: string): Promise<void>;
  retrying(targetId: string, error: string): Promise<void>;
  /** Fails the target unless it was already published or failed. Returns the target's context when it changed.
   *  `unsure`: it may be out, so only a person can say whether to send it again. */
  failed(targetId: string, error: string, unsure?: boolean): Promise<TargetCtx | null>;
  reconnect(channelId: string): Promise<void>;
  settle(postId: string): Promise<void>;
  secret(channelId: string, provider: Provider): Promise<Secret>;
  media(workspaceId: string, ids: string[]): Promise<MediaFile[]>;
  alert(kind: "post_failed" | "reconnect", t: TargetCtx, error: string): Promise<void>;
  /** For networks that bill us for each post (X): takes its place and price right before it's sent, or throws PostError.
   *  Then settled: charged when it went out, given back when it certainly didn't. An unanswered send settles neither. */
  holdCost?(t: TargetCtx, part: number, post: Publishable): Promise<void>;
  settleCost?(t: TargetCtx, part: number, post: Publishable, sent: boolean): Promise<void>;
  /** Queue result checks for a post that just went out (STATS_AFTER). */
  statsLater(t: TargetCtx): Promise<void>;
  saveStats(t: TargetCtx, stats: PostStats): Promise<void>;
  inboxChannel(channelId: string): Promise<InboxChannel | null>;
  /** Saved items' threads, by network id. */
  threadsOf(channelId: string, networkIds: string[]): Promise<Map<string, string>>;
  /** Saves new rows (rows already saved stay as they are), then the cursor and the read time, and clears the error. */
  saveInbox(c: InboxChannel, rows: InboxRow[], cursor: string | null, at: Date): Promise<void>;
  /** Marks a thread's open items written before `before` done: the channel answered them. */
  closeThread(channelId: string, threadId: string, before: Date): Promise<void>;
  /** Keeps why reading stopped (a missing permission) to show on the channel. */
  inboxError(channelId: string, error: string): Promise<void>;
  /** Tells the workspace's webhooks a channel's part went out or failed for good. Optional; never stops publishing. */
  event?(type: "post.published" | "post.failed", t: TargetCtx, extra: { url?: string | null; error?: string }): Promise<void>;
  /** Emails a scheduled report (kind "report"; rules in reportTimes.ts). Throws to retry. */
  report?(payload: Record<string, string>): Promise<void>;
  /** Deletes a workspace (kind "workspace_delete"; order in retention.ts). Throws to retry. */
  deleteWorkspace?(payload: Record<string, string>): Promise<void>;
  /** Builds a data export (kind "data_export"; exportZip.ts). Throws to retry. */
  dataExport?(payload: Record<string, string>): Promise<void>;
}

/** Webhooks are told after the fact: a failure to tell them never touches the post. */
async function tell(store: Store, type: "post.published" | "post.failed", t: TargetCtx, extra: { url?: string | null; error?: string }) {
  try {
    await store.event?.(type, t, extra);
  } catch {
    // the post is already saved; a missed webhook is logged by the store
  }
}

/** The Inbox looks back at most 7 days, and 6 hours before the last read for items the network shows late. */
export const INBOX_DAYS = 7;
export const INBOX_MARGIN_MIN = 360;

/** When to read a post's results after it goes out: 1 hour, 1 day, 7 days, 30 days. */
export const STATS_AFTER_MIN = [60, 1440, 10080, 43200];

/** X bills each read, so its results are read twice: after 1 day and 7 days. */
export const X_STATS_AFTER_MIN = [1440, 10080];

/** Post statuses the publisher leaves alone. */
export const HELD = ["draft", "review"];

/** Approval: an editor's post to a brand that needs approval waits in review instead of being scheduled. */
export const sendsToReview = (role: string | undefined, needsApproval: boolean) => needsApproval && role === "editor";

export const BACKOFF_MIN = [1, 5, 15, 60, 240];

export async function runDue(store: Store, providers: (network: string) => Provider | null, worker: string, n = 5) {
  const jobs = await store.claim(worker, n);
  for (const job of jobs) await runJob(store, providers, job);
  return jobs.length;
}

/** Inbox reads, side by side: each is one channel and a few calls. */
export async function runInbox(store: Store, providers: (network: string) => Provider | null, worker: string, n = 10) {
  const jobs = await store.claimInbox(worker, n);
  await Promise.all(jobs.map((job) => runJob(store, providers, job)));
  return jobs.length;
}

/** It may be out and the network can't say. Never retried. */
export class Unsure extends Error {}
export const UNSURE_TEXT = "This may already be out: the network never answered. Look there first, then say whether it's there.";

export async function runJob(store: Store, providers: (network: string) => Provider | null, job: Job) {
  try {
    if (job.kind === "publish") await publishTarget(store, providers, job.payload.targetId, job.id);
    else if (job.kind === "stats") await collectStats(store, providers, job.payload.targetId);
    else if (job.kind === "inbox") await collectInbox(store, providers, job.payload.channelId);
    else if (job.kind === "report") await store.report?.(job.payload);
    else if (job.kind === "workspace_delete") await store.deleteWorkspace?.(job.payload);
    else if (job.kind === "data_export") await store.dataExport?.(job.payload);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const final = e instanceof AuthError || e instanceof PostError || e instanceof Unsure || job.kind === "inbox" || job.attempts >= job.max_attempts;
    if (final) {
      // The post first, then the job: if the server stops in between, the job runs again instead of leaving a post
      // that says it's going out.
      if (job.kind === "publish") await gaveUp(store, job.payload.targetId, e, msg);
      await saveHard(() => store.jobDone(job.id, msg));
    } else {
      const wait = BACKOFF_MIN[Math.min(job.attempts - 1, BACKOFF_MIN.length - 1)] * 60000;
      if (job.kind === "publish") await saveHard(() => store.retrying(job.payload.targetId, `${msg} (retrying)`));
      await saveHard(() => store.jobRetry(job.id, new Date(Date.now() + wait), msg));
    }
    return;
  }
  await saveHard(() => store.jobDone(job.id, null));
}

/** A target that won't be tried again: failed, or unsure when the network was asked and never answered. */
async function gaveUp(store: Store, targetId: string, e: unknown, msg: string) {
  const now = await hard(() => store.target(targetId));
  if (!now) return;
  const lost = now.sending ?? null;
  const kind = e instanceof AuthError ? "reconnect" : "post_failed";
  if (now.status !== "published") {
    const unsure = e instanceof Unsure || lost?.part === 0;
    const why = unsure ? UNSURE_TEXT : msg;
    // No answer to give: it had failed already. That's this save too, when it worked and only its answer was lost, so
    // the post is still settled and its people are still told (once an hour at most, alerts.ts).
    const t = (await hard(() => store.failed(targetId, why, unsure))) ?? (await hard(() => store.target(targetId)));
    if (!t || t.status === "published") return;
    await saveHard(() => store.settle(t.postId));
    await store.alert(kind, t, why);
    await tell(store, "post.failed", t, { error: why });
  } else if (unfinished(now)) {
    // The first post is live, so the target stays published: the rest of its thread didn't make it.
    const at = (now.parts?.length ?? 0) + 2;
    const maybe = lost && lost.part === at - 1 ? ` Post ${at} may be out: the network never answered.` : "";
    const why = `Posts ${at} to ${(now.thread?.length ?? 0) + 1} of the thread didn't go out: ${msg}${maybe}`;
    await saveHard(() => store.threadStopped(now, why));
    await store.alert(kind, now, why);
  }
}

/** A thread with parts that haven't gone out yet. */
const unfinished = (t: TargetCtx) => (t.parts?.length ?? 0) < (t.thread?.length ?? 0);

async function publishTarget(store: Store, providers: (network: string) => Provider | null, targetId: string, jobId: number) {
  const t = await store.target(targetId);
  if (!t) return;
  if (t.status === "failed") {
    // The server stopped between saving that and telling anyone.
    if (t.postStatus === "publishing") {
      await store.settle(t.postId);
      await store.alert("post_failed", t, "It didn't go out. Open the post to see why.");
    }
    return;
  }
  // Already out (a retry after the post went through): never post twice.
  if (t.status === "published" || t.remoteId) {
    if (t.status !== "published") {
      await store.published(t, { id: t.remoteId! });
      await tell(store, "post.published", t, { url: null });
    }
    await store.settle(t.postId);
    // Deleted on the network meanwhile: the thread has nothing left to answer.
    if (unfinished(t) && !t.deletedAt) await publishParts(store, providers, t, t.remoteId);
    return;
  }
  // Waiting for approval, or back to a draft: not now. The job ends; approving queues a new one.
  if (t.postStatus && HELD.includes(t.postStatus)) return;
  if (t.channelStatus === "reconnect") throw new AuthError(`Reconnect ${t.channelName}`);
  const p = providers(t.network);
  if (!p) throw new PostError(`${t.network} isn't supported yet`);
  // Deleted, sent back to drafts or handed to another job since it was read.
  if ((await store.publishing(t, jobId)) === false) return;
  let out: Published;
  try {
    const secret = await store.secret(t.channelId, p);
    const media = await store.media(t.workspaceId, t.mediaIds);
    const cover = t.settings.cover ? ((await store.media(t.workspaceId, [t.settings.cover]))[0] ?? null) : null;
    out = await send(store, p, secret, t, 0, { text: t.text, media, settings: t.settings, cover, key: t.id });
  } catch (e) {
    if (e instanceof AuthError) await store.reconnect(t.channelId);
    throw e;
  }
  // The post is live. Saving that is the one step that must not fail, or a retry would post again: try hard.
  await saveHard(() => store.published(t, out), SAVE_TRIES);
  landed.delete(`${t.id}:0`);
  await store.settle(t.postId);
  await tell(store, "post.published", t, { url: out.url ?? null });
  try {
    await store.statsLater(t);
  } catch {
    // results are a nice-to-have: never fail a published post over them
  }
  if (unfinished(t)) await publishParts(store, providers, t, out.id);
}

/** The thread's parts that haven't gone out, in order. Throws like publish does, so the job retries from the same part. */
async function publishParts(store: Store, providers: (network: string) => Provider | null, t: TargetCtx, rootId: string | null) {
  const p = providers(t.network);
  if (!p) throw new PostError(`${t.network} isn't supported yet`);
  if (!rootId) throw new PostError("the network didn't say which post to answer");
  const thread = t.thread ?? [];
  const done = [...(t.parts ?? [])];
  const settings = partSettings(t.settings);
  for (let i = done.length; i < thread.length; i++) {
    const part = thread[i];
    let out: Published;
    try {
      const secret = await store.secret(t.channelId, p);
      const media = await store.media(t.workspaceId, part.mediaIds);
      if (media.length !== part.mediaIds.length) throw new PostError(`A file in post ${i + 2} of the thread was deleted`);
      out = await send(store, p, secret, t, i + 1, { text: part.text, media, settings, reply: { parent: i === 0 ? rootId : done[i - 1].id, root: rootId } });
    } catch (e) {
      if (e instanceof AuthError) await store.reconnect(t.channelId);
      throw e;
    }
    await saveHard(() => store.savePart(t, i, out), SAVE_TRIES);
    landed.delete(`${t.id}:${i + 1}`);
    done.push(out);
  }
}

/** Posts that went out while the database couldn't be told: kept here, so the retry saves them instead of asking again. */
const landed = new Map<string, Published>();

/** Never stops a post: what's left open is given back by the hourly sweep (credits.ts). */
async function settled(store: Store, t: TargetCtx, part: number, post: Publishable, sent: boolean) {
  try {
    await saveHard(async () => store.settleCost?.(t, part, post, sent));
  } catch {
    // the post matters more than its price
  }
}

/** Sends one post or thread part, unless an earlier try already did. */
async function send(store: Store, p: Provider, secret: Secret, t: TargetCtx, part: number, post: Publishable): Promise<Published> {
  const id = `${t.id}:${part}`;
  const had = landed.get(id);
  if (had) return had;
  if (t.sending?.part === part) {
    const out = await lookUp(store, p, secret, t, part, post, { ref: t.sending.ref, at: new Date(t.sending.at) });
    if (out) {
      await settled(store, t, part, post, true);
      return out;
    }
  }
  await store.holdCost?.(t, part, post);
  let asked: Asked | null = null;
  let out: Published;
  try {
    out = await p.publish(secret, t.accountId, {
      ...post,
      sending: async (ref) => {
        const now: Asked = { ref: ref ?? null, at: asked?.at ?? new Date() };
        // Not saved, not sent: nobody would know to look. Once it's under way, only the name is missing.
        if (asked) await saveHard(() => store.sending(t, { at: now.at.toISOString(), ref: now.ref, part }));
        else await store.sending(t, { at: now.at.toISOString(), ref: now.ref, part });
        asked = now;
      },
    });
  } catch (e) {
    if (!asked) {
      await settled(store, t, part, post, false);
      throw e;
    }
    if (certain(e)) {
      await settled(store, t, part, post, false);
      await saveHard(() => store.sending(t, null));
      throw e;
    }
    const found = await lookUp(store, p, secret, t, part, post, asked, e);
    if (!found) {
      await settled(store, t, part, post, false);
      throw e;
    }
    out = found;
  }
  landed.set(id, out);
  await settled(store, t, part, post, true);
  return out;
}

/** What came of a request whose answer was lost. Null: it isn't out and may be sent (the mark is gone). */
async function lookUp(store: Store, p: Provider, secret: Secret, t: TargetCtx, part: number, post: Publishable, asked: Asked, lost?: unknown): Promise<Published | null> {
  let out: Awaited<ReturnType<NonNullable<Provider["outcome"]>>>;
  try {
    out = p.outcome ? await p.outcome(secret, t.accountId, post, asked) : null;
  } catch (e) {
    if (e instanceof AuthError) await store.reconnect(t.channelId);
    // The network won't let us look (a permission, a sign-in): that's not a no. Anything else: ask again later.
    if (!certain(e) || e instanceof Refused) throw e;
    out = null;
  }
  if (!out) throw new Unsure(UNSURE_TEXT);
  if (out !== "none" && !(out instanceof PostError)) return out;
  // It can still turn up: a request can take a while to land. Look once more in a minute before sending again.
  if (out === "none" && Date.now() - asked.at.getTime() < SETTLE_MS) throw new Error(`${lost instanceof Error ? lost.message : "The network didn't answer"}. Checking whether it went out`);
  await saveHard(() => store.sending(t, null));
  if (out instanceof PostError) {
    await settled(store, t, part, post, false);
    throw out;
  }
  return null;
}

async function collectStats(store: Store, providers: (network: string) => Provider | null, targetId: string) {
  const t = await store.target(targetId);
  if (!t?.remoteId || t.status !== "published" || t.deletedAt) return;
  const p = providers(t.network);
  if (!p?.postStats) return;
  const secret = await store.secret(t.channelId, p);
  await store.saveStats(t, await p.postStats(secret, t.accountId, t.remoteId));
}

async function collectInbox(store: Store, providers: (network: string) => Provider | null, channelId: string, now = Date.now()) {
  const c = await store.inboxChannel(channelId);
  if (!c || c.status !== "active") return;
  const p = providers(c.network);
  if (!p?.inbox || (p.inbox.enabled && !p.inbox.enabled())) return;
  const since = new Date(Math.max(now - INBOX_DAYS * 86400000, c.fetchedAt ? c.fetchedAt.getTime() - INBOX_MARGIN_MIN * 60000 : 0));
  let batch;
  try {
    const secret = await store.secret(c.id, p);
    batch = await p.inbox.fetch(secret, c.accountId, { cursor: c.cursor, since });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (e instanceof AuthError) {
      await store.reconnect(c.id);
      await store.alert("reconnect", { channelId: c.id, workspaceId: c.workspaceId, channelName: c.name, network: c.network } as TargetCtx, msg);
    } else if (e instanceof PostError) await store.inboxError(c.id, msg);
    throw e;
  }
  const rows = await inboxRows(store, c.id, batch.items, since);
  await store.saveInbox(c, rows, batch.cursor, new Date(now));
  // The channel answered on the network (or from here): what came before its answer is handled.
  const answered = new Map<string, number>();
  for (const r of rows) if (r.mine) answered.set(r.threadId, Math.max(answered.get(r.threadId) ?? 0, r.createdAt.getTime()));
  for (const [thread, at] of answered) await store.closeThread(c.id, thread, new Date(at));
}

/** Items to save: one per network id, none older than `since`, each with its thread. */
export async function inboxRows(store: Pick<Store, "threadsOf">, channelId: string, items: InboxItem[], since: Date): Promise<InboxRow[]> {
  const byId = new Map<string, InboxItem>();
  for (const i of items) if (i.networkId && !byId.has(i.networkId)) byId.set(i.networkId, i);
  // A reply whose network didn't say its thread takes its parent's: from this read, or from what's saved.
  const ask = [...new Set([...byId.values()].filter((i) => !i.threadId && i.parentId && !byId.has(i.parentId)).map((i) => i.parentId!))];
  const saved = ask.length ? await store.threadsOf(channelId, ask) : new Map<string, string>();
  const threadOf = (i: InboxItem, depth = 0): string => {
    if (i.threadId) return i.threadId;
    if (!i.parentId) return i.networkId;
    const parent = byId.get(i.parentId);
    if (parent && depth < 50) return threadOf(parent, depth + 1);
    return saved.get(i.parentId) ?? i.parentId;
  };
  return [...byId.values()]
    .filter((i) => Number.isFinite(i.createdAt.getTime()) && i.createdAt.getTime() >= since.getTime())
    .map((i) => ({ ...i, threadId: threadOf(i), status: i.mine ? ("done" as const) : ("open" as const) }));
}

/** Runs a save or a read, trying again when the database can't be reached for a moment. */
async function hard<T>(fn: () => Promise<T>, tries = 5): Promise<T> {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((r) => setTimeout(r, SAVE_RETRY_MS * i));
    }
  }
}
const saveHard = (fn: () => Promise<unknown>, tries?: number): Promise<void> => hard(fn, tries).then(() => undefined);
/** For the save after a post went out: about 20 seconds of trying. */
const SAVE_TRIES = 10;

/** Wait between attempts to save a published post (tests set it to 0). */
export let SAVE_RETRY_MS = 500;
export const setSaveRetryMs = (ms: number) => {
  SAVE_RETRY_MS = ms;
};
/** How long after a lost answer a post can still turn up on the network (tests set it to 0). */
let SETTLE_MS = 60000;
export const setSettleMs = (ms: number) => void (SETTLE_MS = ms);
