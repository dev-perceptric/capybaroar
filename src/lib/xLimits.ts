import "server-only";
import { adminClient } from "./supabase/server";
import { must, soft } from "./must";
import { limitsOf, monthStart } from "./billing";
import { creditsOf, hold, settle } from "./credits";
import { ApiError } from "./api/input";
import { PostError } from "./providers/types";
import { threadOf } from "./thread";
import type { ThreadPart } from "./networks";
import type { TargetCtx } from "./publisher";
import { X_LINK_CREDITS, sameMonth, xCost, xCredits } from "./xRules";

// X's limits, the server side (xRules.ts says why). Scheduling checks there's room, so people hear about it while they
// write. Sending checks again, one at a time in the database (x_take in 064), so nothing gets past it.

const NO_PLAN = "Your trial has ended. Pick a plan to keep posting.";
/** More than anyone sends in a month, for the place our own workspace still takes (so what X bills us for is counted). */
const NO_MAX = 1_000_000_000;

/** Our own workspace: no monthly number of X posts, and links take no credits (068_x_unmetered.sql). */
export async function xUnmetered(workspaceId: string): Promise<boolean> {
  const { data, error } = await adminClient().from("workspaces").select("x_unmetered").eq("id", workspaceId).maybeSingle();
  // Without 068 nobody is.
  if (error?.code === "42703") return false;
  if (error) throw new Error(error.message);
  return data?.x_unmetered === true;
}

const full = (max: number) => `Your plan has ${max.toLocaleString("en-US")} X posts a month, and they're all taken.`;

/** Throws when these X posts wouldn't fit in the month they go out, or their links need more credits than there are.
 *  Posts already waiting count too. `except`: the post being saved again. */
export async function assertXRoom(workspaceId: string, targets: { text: string; thread: ThreadPart[]; settings: Record<string, string> }[], at: Date, except?: string) {
  if (!targets.length || (await xUnmetered(workspaceId))) return;
  const max = (await limitsOf(workspaceId)).xPosts;
  if (!max) throw new Error(NO_PLAN);
  const db = adminClient();
  const need = targets.map((t) => xCost(t.text, t.thread, t.settings)).reduce((a, b) => ({ posts: a.posts + b.posts, credits: a.credits + b.credits }));
  const month = monthStart(at).toISOString().slice(0, 10);
  const { count } = must(await db.from("x_posts").select("part", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("month", month));
  let posts = count ?? 0;
  let credits = 0;
  type Waiting = { text: string | null; settings: Record<string, string> | null; posts: { id: string; text: string; thread: unknown; publish_at: string | null } };
  // The database hands out at most 1,000 rows at a time.
  for (let from = 0; ; from += 1000) {
    const { data } = must(
      await db
        .from("post_targets")
        .select("id, text, settings, posts!inner(id, text, thread, publish_at, status), channels!inner(network)")
        .eq("workspace_id", workspaceId)
        .eq("channels.network", "x")
        .in("status", ["pending", "publishing"])
        .in("posts.status", ["scheduled", "publishing", "review"])
        .order("id")
        .range(from, from + 999),
    );
    const rows = (data ?? []) as unknown as Waiting[];
    for (const r of rows) {
      if (r.posts.id === except) continue;
      const c = xCost(r.text ?? r.posts.text, threadOf(r.posts.thread), r.settings ?? {});
      credits += c.credits;
      if (r.posts.publish_at && sameMonth(new Date(r.posts.publish_at), at)) posts += c.posts;
    }
    if (rows.length < 1000) break;
  }
  if (posts + need.posts > max) {
    const left = Math.max(0, max - posts);
    throw new Error(left ? `Your plan has ${max.toLocaleString("en-US")} X posts a month. This needs ${need.posts}, and ${left} ${left === 1 ? "is" : "are"} left.` : full(max));
  }
  if (!need.credits) return;
  const { left } = await creditsOf(workspaceId);
  if (credits + need.credits > left) throw new Error(`Links on X take ${X_LINK_CREDITS} credits each. This needs ${need.credits} credits and ${Math.max(0, left - credits)} are left after your waiting posts.`);
}

const keyOf = (t: TargetCtx, part: number) => `xlink:${t.id}:${part}`;

/** Right before a post goes to X: takes its place in the month and holds a link's credits. Throws when there's no room. */
export async function holdX(t: TargetCtx, part: number, text: string, settings: Record<string, string>) {
  if (t.network !== "x") return;
  const ours = await xUnmetered(t.workspaceId);
  const max = ours ? NO_MAX : (await limitsOf(t.workspaceId)).xPosts;
  if (!max) throw new PostError(NO_PLAN);
  const { data: room } = must(await adminClient().rpc("x_take", { ws: t.workspaceId, tid: t.id, p_part: part, p_max: max }));
  if (!room) throw new PostError(full(max));
  const credits = ours ? 0 : xCredits(text, settings);
  if (!credits) return;
  const key = keyOf(t, part);
  try {
    const { data: p } = must(await adminClient().from("posts").select("brand_id, created_by").eq("id", t.postId).maybeSingle());
    // An earlier try's hold goes back first, and one that was already charged is never held again. A new seq makes
    // this a new hold, checked against what's left now.
    if ((await settle(t.workspaceId, key, 0)) > 0) return;
    await hold({ workspaceId: t.workspaceId, userId: (p?.created_by as string | null) ?? null, brandId: (p?.brand_id as string | null) ?? null }, key, credits, { tool: "x_link", postId: t.postId }, { seq: Date.now() % 2_000_000_000 });
  } catch (e) {
    soft("x place given back", await placeOf(t, part));
    if (e instanceof ApiError) throw new PostError(`An X post with a link takes ${X_LINK_CREDITS} credits. ${e.message}`);
    throw e;
  }
}

const placeOf = (t: TargetCtx, part: number) => adminClient().from("x_posts").delete().eq("workspace_id", t.workspaceId).eq("target_id", t.id).eq("part", part);

/** After: charges the link when it went out, or gives everything back when it certainly didn't. Safe to repeat. */
export async function settleX(t: TargetCtx, part: number, text: string, settings: Record<string, string>, sent: boolean) {
  if (t.network !== "x") return;
  if (!sent) must(await placeOf(t, part));
  const credits = xCredits(text, settings);
  if (!credits) return;
  await settle(t.workspaceId, keyOf(t, part), sent && !(await xUnmetered(t.workspaceId)) ? credits : 0, t.postId);
}
