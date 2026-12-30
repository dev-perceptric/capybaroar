import "server-only";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { open, seal } from "./crypto";
import { appUrl } from "./channels";
import { SYSTEM, record } from "./auditActor";
import { LIFETIME, type Tier } from "./plans";
import type { LicenseEvent } from "./appsumoRules";

// Lifetime plans from AppSumo. A buyer's license comes in two ways, in either order: AppSumo's message to our webhook
// says what they bought, and the buyer, sent here after Activate, picks the workspace it's for. docs/appsumo.md has
// the whole flow and how to look a license up.

const HOST = "https://appsumo.com/openid";
const TICKET = "appsumo";
/** Long enough to confirm an email address and come back another day. */
const TICKET_MS = 7 * 86400000;

const label = (tier: number | null) => (tier ? LIFETIME[tier as Tier].name : "none");

const noteChange = (workspaceId: string, from: number | null, to: number | null, reason: string | null) =>
  record({ workspaceId, action: "billing.plan_changed", target: { type: "plan", label: label(to) }, meta: { from: label(from), to: label(to), status: reason ?? "appsumo" } }, SYSTEM);

/** Saves one message. Throws when it couldn't be saved, so AppSumo sends it again. */
export async function applyEvent(e: LicenseEvent) {
  const { data } = must(await adminClient().rpc("appsumo_event", { p_key: e.key, p_event: e.event, p_at: e.at, p_rank: e.rank, p_tier: e.tier, p_name: e.plan, p_reason: e.reason, p_prev: e.prev, p_test: e.test }));
  const r = (data as { applied: boolean; workspace_id: string | null; tier_before: number | null; tier_after: number | null }[])[0];
  if (r.applied && r.workspace_id && r.tier_before !== r.tier_after) await noteChange(r.workspace_id, r.tier_before, r.tier_after, e.reason).catch((x) => console.error("appsumo audit:", x instanceof Error ? x.message : x));
}

/** The license behind the code AppSumo sends a buyer back with. A code works once. Null when AppSumo refuses it. */
export async function licenseOfCode(code: string): Promise<string | null> {
  const id = process.env.APPSUMO_CLIENT_ID;
  const secret = process.env.APPSUMO_CLIENT_SECRET;
  if (!id || !secret) throw new Error("APPSUMO_CLIENT_ID and APPSUMO_CLIENT_SECRET aren't set");
  const token = await fetch(`${HOST}/token/`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_id: id, client_secret: secret, code, redirect_uri: `${appUrl()}/appsumo`, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(10000),
  });
  const t = (await token.json().catch(() => ({}))) as { access_token?: string };
  if (token.status >= 500) throw new Error(`AppSumo answered ${token.status}`);
  if (!token.ok || !t.access_token) return null;
  const res = await fetch(`${HOST}/license_key/?access_token=${encodeURIComponent(t.access_token)}`, { signal: AbortSignal.timeout(10000) });
  const l = (await res.json().catch(() => ({}))) as { license_key?: string };
  if (!res.ok || !l.license_key) throw new Error(`AppSumo answered ${res.status} for the license`);
  return l.license_key;
}

/** A sealed note that its holder owns this license, for the page's address: it outlives sign-up, also in another browser. */
export const ticketFor = (key: string, now = Date.now()) => seal(JSON.stringify({ key, until: now + TICKET_MS }), TICKET);

export function keyOfTicket(ticket: string, now = Date.now()): string | null {
  try {
    const t = JSON.parse(open(ticket, TICKET)) as { key: string; until: number };
    return t.until > now ? t.key : null;
  } catch {
    return null;
  }
}

export type License = { key: string; tier: Tier | null; ended: boolean; workspaceId: string | null };

/** Where a license stands now, following upgrades to the one that took its place. */
export async function licenseNow(key: string): Promise<License> {
  const db = adminClient();
  for (let k = key, i = 0; ; i++) {
    const { data } = must(await db.from("appsumo_licenses").select("tier, status, workspace_id, replaced_by").eq("license_key", k).maybeSingle());
    if (data?.replaced_by && i < 50) k = data.replaced_by as string;
    else return { key: k, tier: (data?.tier as Tier | null) ?? null, ended: data?.status === "deactivated", workspaceId: (data?.workspace_id as string | null) ?? null };
  }
}

const REFUSED: Record<string, string> = {
  taken: "This license is already in another workspace.",
  full: "This workspace already has a lifetime plan. Pick another workspace.",
  ended: "This license was refunded or canceled on AppSumo.",
};

/** Adds a license to a workspace. The caller has checked that this person runs it. */
export async function linkLicense(key: string, workspaceId: string) {
  const { data } = must(await adminClient().rpc("appsumo_link", { p_key: key, ws: workspaceId }));
  if (data !== "linked") throw new Error(REFUSED[data as string] ?? "Couldn't add the license");
  await noteChange(workspaceId, null, (await licenseNow(key)).tier, "Added from AppSumo").catch((x) => console.error("appsumo audit:", x instanceof Error ? x.message : x));
}
