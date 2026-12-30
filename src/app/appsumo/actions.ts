"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { keyOfTicket, licenseNow, linkLicense } from "@/lib/appsumo";
import { BRAND_COOKIE } from "@/lib/brands";
import { WORKSPACE_COOKIE, getCtx, managedWorkspaces } from "@/lib/session";

async function enter(workspaceId: string): Promise<never> {
  const jar = await cookies();
  jar.set(WORKSPACE_COOKIE, workspaceId, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  jar.delete(BRAND_COOKIE);
  redirect("/settings?tab=billing");
}

/** Add the license to a workspace this person runs, then open it. */
export async function addLicense(ticket: string, workspaceId: string): Promise<{ error?: string }> {
  const ctx = await getCtx();
  try {
    const key = keyOfTicket(ticket);
    if (!key) return { error: "This page has expired. Open Capybaroar from your AppSumo products again." };
    if (!(await managedWorkspaces(ctx.userId)).some((w) => w.id === workspaceId)) return { error: "Only an owner or admin can add a plan to a workspace." };
    await linkLicense(key, workspaceId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  return enter(workspaceId);
}

/** Open the workspace a license is already in. */
export async function openLicense(ticket: string): Promise<{ error?: string }> {
  const ctx = await getCtx();
  const key = keyOfTicket(ticket);
  const ws = key ? (await licenseNow(key)).workspaceId : null;
  if (!ws || !ctx.workspaces.some((w) => w.id === ws)) return { error: "This license is in a workspace you're not part of." };
  return enter(ws);
}
