"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { writerCtx } from "@/lib/session";
import { mayUseBrand } from "@/lib/brands";
import { audit } from "@/lib/audit";
import { addAutomation, deleteAutomation, switchAutomation, updateAutomation } from "@/lib/automations";
import type { AutomationInput } from "@/lib/automationRules";
import type { AuditAction } from "@/lib/auditRules";

type Ctx = Awaited<ReturnType<typeof writerCtx>>;

/** Runs a change as a team member, records it, and refreshes the screen. `run` returns the automation's id. */
async function change(action: AuditAction, meta: Record<string, string | boolean>, run: (ctx: Ctx) => Promise<string>): Promise<{ error?: string }> {
  try {
    const ctx = await writerCtx();
    const id = await run(ctx);
    await audit({ workspaceId: ctx.workspaceId, actorId: ctx.userId, actorLabel: ctx.email, action, target: { type: "automation", id }, meta });
  } catch (e) {
    unstable_rethrow(e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
  revalidatePath("/automations");
  return {};
}

export async function createAutomation(brandId: string, input: AutomationInput) {
  return change("automation.created", { trigger: String(input?.trigger), action: String(input?.action) }, async (ctx) => {
    if (!mayUseBrand(ctx, brandId)) throw new Error("You don't have access to this brand");
    return addAutomation(ctx.workspaceId, ctx.userId, brandId, input);
  });
}

export async function editAutomation(id: string, input: AutomationInput) {
  return change("automation.changed", { trigger: String(input?.trigger), action: String(input?.action) }, async (ctx) => (await updateAutomation(ctx.workspaceId, id, ctx.brandIds, input), id));
}

export async function toggleAutomation(id: string, on: boolean) {
  return change("automation.changed", { active: on === true }, async (ctx) => (await switchAutomation(ctx.workspaceId, id, ctx.brandIds, on === true), id));
}

export async function removeAutomation(id: string) {
  return change("automation.deleted", {}, async (ctx) => (await deleteAutomation(ctx.workspaceId, id, ctx.brandIds), id));
}
