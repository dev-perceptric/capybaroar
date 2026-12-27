import "server-only";
import { adminClient } from "./supabase/server";
import { PLANS, effectivePlan, getBilling, onTrial } from "./billing";
import { threadOf } from "./thread";
import { addUnits, monthOf, postHasLink, xRefusal, xUnits, type XPlan, type XUnits } from "./xRules";

// The monthly X limits on the real database (rules in xRules.ts, table in 060_x_usage.sql). They're checked twice:
// when a post is scheduled, against what went out plus what's waiting, so people hear about it while writing; and again
// right before it goes to X, against what went out, so nothing (a smaller plan, many posts at once) gets past the plan.

/** The X limits that apply. A trial has every Pro feature, with Solo's X limits: X bills us for each post, card or no card. */
export async function xPlanOf(workspaceId: string): Promise<{ plan: XPlan; trial: boolean }> {
  const ws = await getBilling(workspaceId);
  const trial = onTrial(ws);
  return { plan: trial ? PLANS.solo.x : PLANS[effectivePlan(ws)].x, trial };
}

/** What went out to X in the month around `at`. */
async function sentIn(workspaceId: string, at: Date): Promise<XUnits> {
  const { from, to } = monthOf(at);
  const rows = (links: boolean) => {
    const q = adminClient().from("x_usage").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).gte("posted_at", from.toISOString()).lt("posted_at", to.toISOString());
    return links ? q.eq("has_link", true) : q;
  };
  const [posts, links] = await Promise.all([rows(false), rows(true)]);
  // A failed head request can come back with no message.
  for (const r of [posts, links]) if (r.error || r.count == null) throw new Error(r.error?.message || "Couldn't read this month's X posts");
  return { posts: posts.count!, links: links.count! };
}

type Waiting = { text: string | null; settings: Record<string, string> | null; posts: { text: string; thread: unknown } };
const PAGE = 1000;

/** What's waiting to go out to X in the month around `at` (scheduled or in review), leaving out one post. */
async function waitingIn(workspaceId: string, at: Date, exceptId?: string): Promise<XUnits> {
  const { from, to } = monthOf(at);
  const all: Waiting[] = [];
  for (let i = 0; ; i += PAGE) {
    let q = adminClient()
      .from("post_targets")
      .select("id, text, settings, posts!inner(text, thread), channels!inner(network)")
      .eq("workspace_id", workspaceId)
      .eq("channels.network", "x")
      .in("status", ["pending", "publishing"])
      .in("posts.status", ["review", "scheduled", "publishing"])
      .gte("posts.publish_at", from.toISOString())
      .lt("posts.publish_at", to.toISOString());
    if (exceptId) q = q.neq("post_id", exceptId);
    const { data, error } = await q.order("id").range(i, i + PAGE - 1);
    if (error) throw new Error(error.message);
    all.push(...((data ?? []) as unknown as Waiting[]));
    if ((data ?? []).length < PAGE) break;
  }
  return addUnits(all.map((t) => xUnits(t.text ?? t.posts.text, t.settings ?? {}, threadOf(t.posts.thread))));
}

/** X posts this month: out and waiting. */
export async function xUsed(workspaceId: string, at = new Date(), exceptId?: string): Promise<XUnits> {
  return addUnits(await Promise.all([sentIn(workspaceId, at), waitingIn(workspaceId, at, exceptId)]));
}

/** Throws when these X posts don't fit the plan in the month around `at`. `exceptId` is the post being edited. */
export async function assertCanPostX(workspaceId: string, adding: XUnits, at: Date, exceptId?: string) {
  if (!adding.posts) return;
  const [{ plan, trial }, used] = await Promise.all([xPlanOf(workspaceId), xUsed(workspaceId, at, exceptId)]);
  const why = xRefusal(plan, used, adding, trial);
  if (why) throw new Error(why);
}

/** Throws when a saved post can't move to the month around `at`. */
export async function assertCanMoveX(workspaceId: string, postId: string, at: Date) {
  const { data, error } = await adminClient().from("post_targets").select("text, settings, posts!inner(text, thread), channels!inner(network)").eq("workspace_id", workspaceId).eq("post_id", postId).eq("channels.network", "x").neq("status", "published");
  if (error) throw new Error(error.message);
  await assertCanPostX(workspaceId, addUnits(((data ?? []) as unknown as Waiting[]).map((t) => xUnits(t.text ?? t.posts.text, t.settings ?? {}, threadOf(t.posts.thread)))), at, postId);
}

/** The last check, right before one post goes to X: why it can't go, or null. */
export async function xSendRefusal(workspaceId: string, text: string, settings: Record<string, string>): Promise<string | null> {
  const [{ plan, trial }, sent] = await Promise.all([xPlanOf(workspaceId), sentIn(workspaceId, new Date())]);
  return xRefusal(plan, sent, { posts: 1, links: postHasLink(text, settings) ? 1 : 0 }, trial);
}

/** Counts one post that went out. The same post is never counted twice. */
export async function countX(workspaceId: string, text: string, settings: Record<string, string>, target: { id: string; part: number } | null) {
  const { error } = await adminClient()
    .from("x_usage")
    .upsert({ workspace_id: workspaceId, target_id: target?.id ?? null, part: target?.part ?? 0, has_link: postHasLink(text, settings) }, { onConflict: "target_id,part", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}
