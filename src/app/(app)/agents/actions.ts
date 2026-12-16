"use server";

import { getCtx } from "@/lib/session";
import { getBrandCtx } from "@/lib/brands";
import { agentTurn } from "@/lib/agent";
import { capyChoice, pickedModel } from "@/lib/agentTools";
import { adminClient } from "@/lib/supabase/server";
import { hereOf } from "@/lib/agentHere";
import { shownOf } from "@/lib/agentShown";
import type { Shown } from "@/components/AgentChat";

export async function send(chatId: string | null, text: string, capy?: unknown, mediaIds?: string[], model?: unknown, here?: unknown): Promise<{ chatId?: string; posts?: string[]; error?: string }> {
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
    return await agentTurn(ctx, brand?.id ?? null, chatId, text.trim(), kind, files, pickedModel(model, kind), hereOf(here));
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** One of this person's chats as the thread shows it, for the dock beside every page. */
export async function loadChat(chatId: string): Promise<{ title: string; messages: Shown[] } | null> {
  const ctx = await getCtx();
  if (ctx.role === "client") return null;
  const db = adminClient();
  const { data: chat } = await db.from("agent_chats").select("id, title").eq("id", chatId).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId).maybeSingle();
  if (!chat) return null;
  const { data } = await db.from("agent_messages").select("id, role, content").eq("chat_id", chatId).order("id");
  return { title: chat.title as string, messages: await shownOf(ctx.workspaceId, data ?? []) };
}

/** This person's chats in this workspace, newest first. */
export async function recentChats(): Promise<{ id: string; title: string }[]> {
  const ctx = await getCtx();
  if (ctx.role === "client") return [];
  const { data } = await adminClient().from("agent_chats").select("id, title").eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId).order("created_at", { ascending: false }).limit(50);
  return (data ?? []) as { id: string; title: string }[];
}

/** Deletes one of this person's chats and its messages. */
export async function deleteChat(id: string): Promise<{ error?: string }> {
  const ctx = await getCtx();
  const { error } = await adminClient().from("agent_chats").delete().eq("id", id).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId);
  return error ? { error: error.message } : {};
}
