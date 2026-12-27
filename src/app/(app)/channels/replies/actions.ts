"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { writerCtx } from "@/lib/session";
import { removeAutoReply, saveAutoReply, setAutoReplyActive } from "@/lib/autoReply";
import { assertCanUseAi } from "@/lib/billing";

type Result = { error?: string };

async function change(run: (ctx: Awaited<ReturnType<typeof writerCtx>>) => Promise<void>): Promise<Result> {
  try {
    await run(await writerCtx());
  } catch (e) {
    unstable_rethrow(e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
  revalidatePath("/channels/replies");
  return {};
}

export async function saveReplies(channelId: string, input: { rules: { words: string; reply: string }[]; ai: boolean; facts: string }): Promise<Result> {
  return change(async (ctx) => {
    // Said here instead of on the first comment: AI answers need a plan with AI.
    if (input.ai) await assertCanUseAi(ctx.workspaceId);
    await saveAutoReply(ctx.workspaceId, ctx.userId, ctx.brandIds, channelId, input);
  });
}

export async function switchReplies(channelId: string, on: boolean): Promise<Result> {
  return change((ctx) => setAutoReplyActive(ctx.workspaceId, ctx.brandIds, channelId, on));
}

export async function removeReplies(channelId: string): Promise<Result> {
  return change((ctx) => removeAutoReply(ctx.workspaceId, ctx.brandIds, channelId));
}
