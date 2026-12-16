import { AgentChat, type Shown } from "@/components/AgentChat";
import { teamCtx } from "@/lib/session";
import { adminClient } from "@/lib/supabase/server";
import { aiReady, aiCreditsOf } from "@/lib/generations";
import { shownOf } from "@/lib/agentShown";

export default async function AgentsPage({ searchParams }: { searchParams: Promise<{ chat?: string }> }) {
  const ctx = await teamCtx();
  const { chat } = await searchParams;
  const db = adminClient();
  const ai = aiReady();
  // The open chat's messages load alongside it, and show only when the chat is this person's. The chat list lives in
  // the sidebar (AgentChats).
  const [{ data: mine }, open, credits] = await Promise.all([
    chat ? db.from("agent_chats").select("id, title").eq("id", chat).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId).maybeSingle() : Promise.resolve({ data: null }),
    chat ? db.from("agent_messages").select("id, role, content").eq("chat_id", chat).order("id") : null,
    aiCreditsOf(ctx.workspaceId).catch(() => null),
  ]);
  const shown: Shown[] = mine ? await shownOf(ctx.workspaceId, open?.data ?? []) : [];
  return <AgentChat chatId={mine ? (chat ?? null) : null} title={(mine?.title as string | undefined) ?? null} messages={shown} ai={ai} credits={credits && credits.total + credits.left > 0 ? credits.left : null} />;
}
