"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { managerCtx, writerCtx } from "@/lib/session";
import { adminClient } from "@/lib/supabase/server";
import { must } from "@/lib/must";
import { connectForm } from "@/lib/connectForm";
import { disconnectChannel } from "@/lib/workspaceDelete";
import { getBrandCtx, homeBrand, mayUseBrand, moveChannel } from "@/lib/brands";

/** Connect a network that uses a form (Bluesky, Telegram, Discord). */
export async function connectWithForm(network: string, values: Record<string, string>): Promise<{ error?: string }> {
  const ctx = await getBrandCtx();
  if (ctx.role === "client") return { error: "Clients can't connect channels" };
  try {
    await connectForm({ workspaceId: ctx.workspaceId, network, brandId: homeBrand(ctx), values });
  } catch (e) {
    unstable_rethrow(e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
  revalidatePath("/channels");
  return {};
}

export async function removeChannel(id: string): Promise<{ error?: string }> {
  try {
    const ctx = await writerCtx();
    const db = adminClient();
    const { data: ch } = must(await db.from("channels").select("brand_id, network, account_id, name").eq("id", id).eq("workspace_id", ctx.workspaceId).maybeSingle());
    if (!ch || !mayUseBrand(ctx, ch.brand_id as string | null)) return { error: "Channel not found" };
    // End the app's access on the network too (TikTok asks for this), unless a channel that stays still uses the same
    // sign-in (another workspace, or another Google location). Best effort: a failed revoke never blocks disconnecting.
    // The partner API's disconnect runs the same function.
    await disconnectChannel(ctx.workspaceId, { id, brand_id: (ch.brand_id as string | null) ?? null, network: ch.network as string, name: ch.name as string }, ctx);
  } catch (e) {
    unstable_rethrow(e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
  revalidatePath("/channels");
  revalidatePath("/calendar");
  return {};
}

/** Move a channel to another brand. Its scheduled posts keep going out. */
export async function setChannelBrand(id: string, brandId: string): Promise<{ error?: string }> {
  try {
    const ctx = await managerCtx();
    await moveChannel(ctx.workspaceId, id, brandId);
  } catch (e) {
    unstable_rethrow(e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
  revalidatePath("/channels");
  revalidatePath("/calendar");
  return {};
}
