import "server-only";
import { adminClient } from "./supabase/server";
import { mediaThumbs } from "./media";
import { getPost, postResults, type TargetResult } from "./posts";
import { threadOf } from "./thread";

// Everything the screen of a post that went out shows, in one read: its numbers, its own files and what people said
// under it. The files come by id, never from the library's list, which holds only the newest 200.

export type PublishedFile = { id: string; mime: string; thumb: string | null; tile: string | null; alt: string | null };

/** What someone wrote under the post on its network, as the Inbox read it. */
export type NetworkComment = {
  id: string;
  targetId: string;
  threadId: string;
  name: string;
  handle: string | null;
  avatar: string | null;
  text: string;
  at: string;
  mine: boolean;
  liked: boolean;
  url: string | null;
};

export type Published = { results: TargetResult[]; files: PublishedFile[]; comments: NetworkComment[] };

/** `withComments`: the team reads comments; clients, who have no Inbox, don't. */
export async function publishedPost(workspaceId: string, postId: string, withComments: boolean): Promise<Published> {
  const post = await getPost(workspaceId, postId);
  if (!post) throw new Error("Post not found");
  const ids = [...(post.media_ids ?? []), ...threadOf(post.thread).flatMap((p) => p.mediaIds), ...post.post_targets.map((t) => t.settings?.cover).filter((v): v is string => !!v && /^[0-9a-f-]{36}$/i.test(v))];
  const [results, files, comments] = await Promise.all([postResults(workspaceId, postId), mediaThumbs(workspaceId, [...new Set(ids)]), withComments ? commentsOn(workspaceId, post.post_targets) : []]);
  return { results, files, comments };
}

/** The newest 200 comments and replies under these targets, newest first. Hidden ones are left out. */
async function commentsOn(workspaceId: string, targets: { id: string; channel_id: string }[]): Promise<NetworkComment[]> {
  if (!targets.length) return [];
  const { data, error } = await adminClient()
    .from("inbox_items")
    .select("id, target_id, thread_id, author_name, author_handle, author_avatar, text, created_at, mine, liked, url")
    .eq("workspace_id", workspaceId)
    // The channels narrow it to an index; a target alone has none.
    .in("channel_id", targets.map((t) => t.channel_id))
    .in("target_id", targets.map((t) => t.id))
    .neq("kind", "dm")
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id as string,
    targetId: r.target_id as string,
    threadId: r.thread_id as string,
    name: (r.author_name as string) || (r.author_handle as string | null) || "Someone",
    handle: ((r.author_handle as string | null) ?? "").replace(/^@/, "") || null,
    avatar: r.author_avatar as string | null,
    text: r.text as string,
    at: r.created_at as string,
    mine: Boolean(r.mine),
    liked: Boolean(r.liked),
    url: r.url as string | null,
  }));
}
