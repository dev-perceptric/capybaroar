"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { getCtx, writerCtx } from "@/lib/session";
import { mayUseBrand } from "@/lib/brands";
import { audit } from "@/lib/audit";
import { createAutomation, deleteAutomation, getAutomation, listRuns, publishAutomation, saveDraft, setAutomationStatus, stopRun, type RunRow } from "@/lib/automations";
import type { Body } from "@/lib/automationRules";
import type { AuditAction } from "@/lib/auditRules";

type Ctx = Awaited<ReturnType<typeof writerCtx>>;
const why = (e: unknown) => {
  unstable_rethrow(e);
  return e instanceof Error ? e.message : String(e);
};

/** Runs a change as a team member, records it, and refreshes the list. `run` returns the automation's id. */
async function change(action: AuditAction, meta: Record<string, string>, run: (ctx: Ctx) => Promise<string>): Promise<{ id?: string; error?: string }> {
  try {
    const ctx = await writerCtx();
    const id = await run(ctx);
    await audit({ workspaceId: ctx.workspaceId, actorId: ctx.userId, actorLabel: ctx.email, action, target: { type: "automation", id }, meta });
    revalidatePath("/automations");
    return { id };
  } catch (e) {
    return { error: why(e) };
  }
}

export async function newAutomation(brandId: string) {
  return change("automation.created", {}, async (ctx) => {
    if (!mayUseBrand(ctx, brandId)) throw new Error("You don't have access to this brand");
    return createAutomation(ctx.workspaceId, ctx.userId, brandId);
  });
}

/** Saves the draft as it's edited. `conflict`: someone else saved it in between. */
export async function saveAutomation(id: string, name: string, body: Body, revision: number): Promise<{ revision?: number; conflict?: true; error?: string }> {
  try {
    const ctx = await writerCtx();
    const next = await saveDraft(ctx.workspaceId, id, ctx.brandIds, String(name), body, Number(revision));
    return next == null ? { conflict: true } : { revision: next };
  } catch (e) {
    return { error: why(e) };
  }
}

export async function turnOnAutomation(id: string) {
  return change("automation.changed", { status: "live" }, async (ctx) => (await publishAutomation(ctx.workspaceId, id, ctx.brandIds), id));
}

export async function switchAutomation(id: string, on: boolean) {
  const to = on === true ? "live" : "paused";
  return change("automation.changed", { status: to }, async (ctx) => (await setAutomationStatus(ctx.workspaceId, id, ctx.brandIds, to), id));
}

export async function removeAutomation(id: string) {
  return change("automation.deleted", {}, async (ctx) => (await deleteAutomation(ctx.workspaceId, id, ctx.brandIds), id));
}

export async function loadRuns(id: string): Promise<{ runs?: RunRow[]; bodies?: Record<number, Body>; error?: string }> {
  try {
    const ctx = await getCtx();
    if (ctx.role === "client" || !(await getAutomation(ctx.workspaceId, id, ctx.brandIds))) throw new Error("Automation not found");
    return await listRuns(ctx.workspaceId, id);
  } catch (e) {
    return { error: why(e) };
  }
}

export async function endRun(id: string, runId: string): Promise<{ error?: string }> {
  try {
    const ctx = await writerCtx();
    await stopRun(ctx.workspaceId, id, runId, ctx.brandIds);
    return {};
  } catch (e) {
    return { error: why(e) };
  }
}
