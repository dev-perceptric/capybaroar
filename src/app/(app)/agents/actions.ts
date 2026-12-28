"use server";

import { getCtx } from "@/lib/session";
import { getBrandCtx } from "@/lib/brands";
import { agentTurn } from "@/lib/agent";
import { capyChoice, pickedModel } from "@/lib/agentTools";
import { adminClient } from "@/lib/supabase/server";
import { must } from "@/lib/must";

export async function send(chatId: string | null, text: string, capy?: unknown, mediaIds?: string[], model?: unknown): Promise<{ chatId?: string; error?: string }> {
  const ctx = await getCtx();
  if (ctx.role === "client") return { error: "Clients can only approve or reject posts" };
  if (!text.trim()) return { error: "Write a message" };
  if (!process.env.ANTHROPIC_API_KEY) return { error: "The agent isn't set up yet" };
  try {
    // Files added with + must be this workspace's.
    const ids = [...new Set((Array.isArray(mediaIds) ? mediaIds : []).filter((x) => typeof x === "string"))].slice(0, 10);
    let files: { id: string; name: string }[] = [];
    if (ids.length) {
      const { data, error } = await adminClient().from("media").select("id, name").eq("workspace_id", ctx.workspaceId).in("id", ids);
      if (error) throw new Error(error.message);
      files = (data ?? []).map((m) => ({ id: m.id as string, name: m.name as string }));
    }
    const { brand } = await getBrandCtx();
    const kind = capyChoice(capy);
    return await agentTurn(ctx, brand?.id ?? null, chatId, text.trim(), kind, files, pickedModel(model, kind));
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export type ChatRow = { id: string; title: string; starred: boolean; updated_at: string };

/** The most chats the panel lists. */
const CHAT_LIMIT = 300;

/** This person's chats in this workspace, last used first. The panel puts starred ones on top. */
export async function recentChats(): Promise<ChatRow[]> {
  const ctx = await getCtx();
  if (ctx.role === "client") return [];
  const { data } = must(await adminClient()
    .from("agent_chats")
    .select("id, title, starred, updated_at")
    .eq("user_id", ctx.userId)
    .eq("workspace_id", ctx.workspaceId)
    .order("updated_at", { ascending: false })
    .limit(CHAT_LIMIT));
  return (data ?? []) as ChatRow[];
}

/** The longest chat name. */
const TITLE_MAX = 120;

/** Renames one of this person's chats. */
export async function renameChat(id: string, title: string): Promise<{ error?: string }> {
  const ctx = await getCtx();
  const name = (title ?? "").trim().slice(0, TITLE_MAX);
  if (!name) return { error: "Give the chat a name" };
  const { error } = await adminClient().from("agent_chats").update({ title: name }).eq("id", id).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId);
  return error ? { error: error.message } : {};
}

/** Stars or unstars one of this person's chats. Starred chats stay on top of the panel. */
export async function starChat(id: string, on: boolean): Promise<{ error?: string }> {
  const ctx = await getCtx();
  const { error } = await adminClient().from("agent_chats").update({ starred: Boolean(on) }).eq("id", id).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId);
  return error ? { error: error.message } : {};
}

/** Deletes one of this person's chats and its messages. */
export async function deleteChat(id: string): Promise<{ error?: string }> {
  const ctx = await getCtx();
  const { error } = await adminClient().from("agent_chats").delete().eq("id", id).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId);
  return error ? { error: error.message } : {};
}
