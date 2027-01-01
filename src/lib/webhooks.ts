import "server-only";
import { randomBytes } from "node:crypto";
import { hostname } from "node:os";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { open as unseal, seal } from "./crypto";
import { HOOK_TIMEOUT_MS, HOOK_TRIES, MAX_HOOKS, afterDelivery, afterTry, partnerBody, sign, standardHeaders, standardKey, type HookEvent, type PartnerEvent } from "./api/hookRules";
import { BlockedAddress, safeRequest } from "./api/fetchSafe";
import { fillPool, newPool } from "./api/hookPool";
import { record } from "./auditActor";
import { isAppOnly } from "./appOnly";
import { queueAlert } from "./mobile/alerts";

// Webhooks: tell a workspace's own URLs what happened. emit() only writes deliveries and never throws, so nothing
// that emits can fail because of a webhook. deliverDue() runs on its own loop, ten at a time side by side, each
// delivery on its own: a free slot takes the next due one at once, so a slow URL holds only its own slot.
const WORKER = `${hostname()}:${process.pid}`;

export type WebhookRow = { id: string; url: string; events: string[]; enabled: boolean; failures: number; last_status: number | null; last_error: string | null; last_delivered_at: string | null; created_at: string };
const COLS = "id, url, events, enabled, failures, last_status, last_error, last_delivered_at, created_at";

/** A webhook in the log by its host only: a URL's path and query can hold a token (Slack, Zapier). */
const hookTarget = (id: string, url: string) => {
  let host: string | null = null;
  try {
    host = new URL(url).host;
  } catch {
    // stored URLs were checked when saved
  }
  return { type: "webhook", id, label: host };
};

export async function listWebhooks(workspaceId: string): Promise<WebhookRow[]> {
  const { data, error } = await adminClient().from("webhooks").select(COLS).eq("workspace_id", workspaceId).eq("kind", "workspace").order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as WebhookRow[];
}

/** Add a webhook. Its signing secret comes back once. */
export async function createWebhook(workspaceId: string, userId: string, url: URL, events: string[]): Promise<{ webhook: WebhookRow; secret: string }> {
  const db = adminClient();
  const { count } = must(await db.from("webhooks").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).eq("kind", "workspace"));
  if ((count ?? 0) >= MAX_HOOKS) throw new Error(`A workspace can have up to ${MAX_HOOKS} webhooks. Delete one first.`);
  const secret = `whsec_${randomBytes(24).toString("base64url")}`;
  const { data, error } = await db.from("webhooks").insert({ workspace_id: workspaceId, created_by: userId, url: url.toString(), events, secret: seal(secret) }).select(COLS).single();
  if (error) throw new Error(error.message);
  await record({ workspaceId, action: "webhook.created", target: hookTarget(data.id as string, data.url as string), meta: { events } }, { userId });
  return { webhook: data as WebhookRow, secret };
}

export async function deleteWebhook(workspaceId: string, id: string) {
  const { data, error } = await adminClient().from("webhooks").delete().eq("id", id).eq("workspace_id", workspaceId).eq("kind", "workspace").select("id, url");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Webhook not found");
  await record({ workspaceId, action: "webhook.deleted", target: hookTarget(id, data[0].url as string) });
}

/** Turn a webhook on or off. On again starts its failure count over. */
export async function setWebhookOn(workspaceId: string, id: string, on: boolean) {
  const { data, error } = await adminClient().from("webhooks").update({ enabled: on, ...(on ? { failures: 0 } : {}) }).eq("id", id).eq("workspace_id", workspaceId).eq("kind", "workspace").select("id, url");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Webhook not found");
  await record({ workspaceId, action: "webhook.changed", target: hookTarget(id, data[0].url as string), meta: { to: on ? "on" : "off" } });
}

const body = (type: string, workspaceId: string, data: Record<string, unknown>) => {
  const id = `evt_${randomBytes(12).toString("hex")}`;
  return { id, text: JSON.stringify({ id, type, created_at: new Date().toISOString(), workspace_id: workspaceId, data }) };
};

/** Send a ping to one webhook now, whatever events it has, to check the URL works. */
export async function testWebhook(workspaceId: string, id: string) {
  const { data: h } = must(await adminClient().from("webhooks").select("id").eq("id", id).eq("workspace_id", workspaceId).eq("kind", "workspace").maybeSingle());
  if (!h) throw new Error("Webhook not found");
  const b = body("ping", workspaceId, { message: "A test from Capybaroar" });
  const { error } = await adminClient().from("webhook_deliveries").insert({ webhook_id: id, workspace_id: workspaceId, event: "ping", event_id: b.id, body: b.text, max_attempts: 1 });
  if (error) throw new Error(error.message);
}

/** Queue this event for every webhook and phone of the workspace that wants it, unless it's about a YouTube channel
 *  (appOnly.ts). Never throws. */
export async function emit(workspaceId: string, type: HookEvent, data: Record<string, unknown>) {
  if (isAppOnly(data.network)) return;
  await queueAlert(workspaceId, type, data);
  try {
    const db = adminClient();
    const { data: hooks, error } = await db.from("webhooks").select("id, events").eq("workspace_id", workspaceId).eq("kind", "workspace").eq("enabled", true);
    if (error) throw new Error(error.message);
    const want = (hooks ?? []).filter((h) => (h.events as string[]).includes(type));
    if (!want.length) return;
    const b = body(type, workspaceId, data);
    const { error: e2 } = await db.from("webhook_deliveries").insert(want.map((h) => ({ webhook_id: h.id, workspace_id: workspaceId, event: type, event_id: b.id, body: b.text, max_attempts: HOOK_TRIES })));
    if (e2) throw new Error(e2.message);
  } catch (e) {
    console.error(`[webhooks] couldn't queue ${type}:`, e instanceof Error ? e.message : e);
  }
}

// The partner webhook (046): one per workspace, Standard Webhooks signatures, only partner events.

export type PartnerHook = { url: string; enabled: boolean; failures: number; last_status: number | null; last_error: string | null; last_delivered_at: string | null; created_at: string };
const PARTNER_COLS = "url, enabled, failures, last_status, last_error, last_delivered_at, created_at";

export async function getPartnerHook(workspaceId: string): Promise<PartnerHook | null> {
  const { data, error } = await adminClient().from("webhooks").select(PARTNER_COLS).eq("workspace_id", workspaceId).eq("kind", "partner").maybeSingle();
  if (error) throw new Error(error.message);
  return (data as PartnerHook | null) ?? null;
}

/** Set the partner webhook's address and secret, turned on with its failures reset. Replaces the one before. */
export async function setPartnerHook(workspaceId: string, userId: string, url: URL, secret: string): Promise<PartnerHook> {
  standardKey(secret);
  const db = adminClient();
  const row = { url: url.toString(), events: ["channel.connected", "channel.lost"], secret: seal(secret), enabled: true, failures: 0, last_status: null, last_error: null };
  const { data: had } = must(await db.from("webhooks").select("id").eq("workspace_id", workspaceId).eq("kind", "partner").maybeSingle());
  const { data, error } = had
    ? await db.from("webhooks").update(row).eq("id", had.id).select(`id, ${PARTNER_COLS}`).single()
    : await db.from("webhooks").insert({ ...row, workspace_id: workspaceId, created_by: userId, kind: "partner" }).select(`id, ${PARTNER_COLS}`).single();
  if (error) throw new Error(error.message);
  await record({ workspaceId, action: had ? "webhook.changed" : "webhook.created", target: hookTarget(data.id as string, data.url as string), meta: { kind: "partner" } }, { userId });
  const { id: _id, ...hook } = data as PartnerHook & { id: string };
  void _id;
  return hook;
}

export async function deletePartnerHook(workspaceId: string) {
  const { data, error } = await adminClient().from("webhooks").delete().eq("workspace_id", workspaceId).eq("kind", "partner").select("id, url");
  if (error) throw new Error(error.message);
  for (const h of data ?? []) await record({ workspaceId, action: "webhook.deleted", target: hookTarget(h.id as string, h.url as string), meta: { kind: "partner" } });
}

/** Queue a partner event for the workspace's partner webhook, if it has one that's on. Never throws. */
export async function emitPartner(workspaceId: string, type: PartnerEvent, data: Record<string, unknown>) {
  try {
    const db = adminClient();
    const { data: h, error } = await db.from("webhooks").select("id").eq("workspace_id", workspaceId).eq("kind", "partner").eq("enabled", true).maybeSingle();
    if (error) throw new Error(error.message);
    if (!h) return;
    const id = `msg_${randomBytes(12).toString("hex")}`;
    const { error: e2 } = await db.from("webhook_deliveries").insert({ webhook_id: h.id, workspace_id: workspaceId, event: type, event_id: id, body: partnerBody(type, data), max_attempts: HOOK_TRIES });
    if (e2) throw new Error(e2.message);
  } catch (e) {
    console.error(`[webhooks] couldn't queue partner ${type}:`, e instanceof Error ? e.message : e);
  }
}

type Delivery = { id: number; webhook_id: string; event: string; event_id: string; body: string; attempts: number; max_attempts: number };

async function deliverOne(d: Delivery) {
  const db = adminClient();
  const { data: h } = must(await db.from("webhooks").select("url, secret, enabled, failures, kind").eq("id", d.webhook_id).maybeSingle());
  if (!h || (!h.enabled && d.event !== "ping")) {
    must(await db.from("webhook_deliveries").update({ done_at: new Date().toISOString(), locked_at: null, error: "The webhook is off or was deleted" }).eq("id", d.id));
    return;
  }
  let status: number | null = null;
  let error: string | null = null;
  try {
    const secret = unseal(h.secret as string);
    // The partner webhook is signed the Standard Webhooks way; workspace webhooks keep Capybaroar's own headers.
    const signed = h.kind === "partner" ? standardHeaders(secret, d.event_id, d.body) : { "capybaroar-event": d.event, "capybaroar-delivery": d.event_id, "capybaroar-signature": sign(secret, d.body) };
    const res = await safeRequest(new URL(h.url as string), {
      method: "POST",
      body: d.body,
      timeoutMs: HOOK_TIMEOUT_MS,
      headers: { "content-type": "application/json", ...signed },
    });
    res.body.resume();
    status = res.status;
    if (status < 200 || status >= 300) error = `Answered ${status}`;
  } catch (e) {
    error = e instanceof BlockedAddress ? e.message : `Couldn't reach it: ${e instanceof Error ? e.message : String(e)}`;
  }
  const next = afterTry(d.attempts, status);
  const tries = Math.min(d.max_attempts, HOOK_TRIES);
  const now = new Date().toISOString();
  if (!next.done && d.attempts < tries) {
    must(await db.from("webhook_deliveries").update({ run_after: new Date(Date.now() + next.waitMs).toISOString(), locked_at: null, status, error }).eq("id", d.id));
    must(await db.from("webhooks").update({ last_status: status, last_error: error }).eq("id", d.webhook_id));
    return;
  }
  const ok = next.done && next.ok;
  must(await db.from("webhook_deliveries").update({ done_at: now, locked_at: null, status, error }).eq("id", d.id));
  // A test ping says how the URL answered, without counting toward turning the webhook off.
  if (d.event === "ping") {
    must(await db.from("webhooks").update({ last_status: status, last_error: error, ...(ok ? { last_delivered_at: now } : {}) }).eq("id", d.webhook_id));
    return;
  }
  const f = afterDelivery(h.failures as number, ok);
  must(await db
    .from("webhooks")
    .update({ failures: f.failures, last_status: status, last_error: error, ...(ok ? { last_delivered_at: now } : {}), ...(f.off ? { enabled: false } : {}) })
    .eq("id", d.webhook_id));
}

const pool = newPool();
/** How long one call keeps filling free slots. Each try ends within HOOK_TIMEOUT_MS (a hard deadline in safeRequest). */
const FILL_MS = 25000;

/**
 * Claim due deliveries and send them side by side, up to n at once on this server. Returns how many were claimed.
 * It returns when nothing more is due (or after FILL_MS) without waiting for slow ones, which finish on their own.
 */
export async function deliverDue(n = 10): Promise<number> {
  return fillPool<Delivery>(pool, {
    slots: n,
    budgetMs: FILL_MS,
    claim: async (k) => {
      const { data, error } = await adminClient().rpc("claim_webhook_deliveries", { worker: WORKER, n: k });
      if (error) throw new Error(error.message);
      return (data ?? []) as Delivery[];
    },
    work: deliverOne,
    failed: (d, e) => console.error("[webhooks] delivery", d.id, e instanceof Error ? e.message : e),
  });
}

/** Finished deliveries are history: keep a week. */
export async function pruneDeliveries() {
  must(await adminClient().from("webhook_deliveries").delete().lt("done_at", new Date(Date.now() - 7 * 86400000).toISOString()));
}
