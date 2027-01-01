import "server-only";
import { adminClient } from "../supabase/server";
import { ANY_WORKSPACE } from "../supabase/guard";
import { must } from "../must";
import { ApiError } from "../api/input";
import { ALERTS, QUIET_MS, WAIT_MS, alertKey, alertPeople, alertWords, cleanEvents, goneTokens, isAlert, isPushToken, type AlertData, type AlertType, type Member } from "./alertRules";
import type { MobileCtx } from "./http";

// Alerts on the phone (065_phone_app.sql). queueAlert only writes a row, and sendDueAlerts sends on its own loop
// (runner.ts), so nothing that publishes ever waits for Expo.

const EXPO = "https://exp.host/--/api/v2/push/send";
/** The most messages Expo takes at once. */
const BATCH = 100;

/** This phone wants alerts for this workspace. Asked each time the app opens, which also keeps it from being pruned. */
export async function saveDevice(ctx: MobileCtx, body: unknown): Promise<{ events: AlertType[] }> {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const events = cleanEvents(b.events);
  if (!isPushToken(b.token)) throw new ApiError(400, "invalid_request", "Send the phone's Expo push token");
  if (!events) throw new ApiError(400, "invalid_request", `events can hold ${ALERTS.join(", ")}`);
  must(await adminClient()
    .from("push_devices")
    .upsert({ workspace_id: ctx.workspaceId, user_id: ctx.userId, grant_id: ctx.grantId, token: b.token, events, seen_at: new Date().toISOString() }, { onConflict: "workspace_id,token" }));
  return { events };
}

/** Queue an alert for an event, when a phone in the workspace wants it. Never throws. */
export async function queueAlert(workspaceId: string, type: string, d: Record<string, unknown>) {
  if (!isAlert(type)) return;
  const key = alertKey(type, d);
  if (!key) return;
  try {
    const db = adminClient();
    const { data: any } = must(await db.from("push_devices").select("id").eq("workspace_id", workspaceId).contains("events", [type]).limit(1));
    if (!any?.length) return;
    const data: AlertData = { post_id: d.post_id as string, brand_id: d.brand_id as string, channel_id: d.channel_id as string };
    const { error } = await db.from("push_alerts").insert({ workspace_id: workspaceId, key, type, data, run_after: new Date(Date.now() + WAIT_MS).toISOString() });
    // One is waiting already and will count this one too.
    if (error && error.code !== "23505") throw new Error(error.message);
  } catch (e) {
    console.error(`[alerts] couldn't queue ${type}:`, e instanceof Error ? e.message : e);
  }
}

type Row = { id: string; workspace_id: string; key: string; type: AlertType; data: AlertData; created_at: string };

/** What the alert is about, looked up now: null when it's no longer true (approved meanwhile, reconnected). */
async function about(a: Row): Promise<{ brandId: string | null; author: string | null; n: number; channel: string | null } | null> {
  const db = adminClient();
  const ws = a.workspace_id;
  const brandId = a.data.brand_id ?? null;
  if (a.type === "post.in_review") {
    const q = db.from("posts").select("created_by, submitted_by").eq("workspace_id", ws).eq("status", "review");
    const { data } = must(await (brandId ? q.eq("brand_id", brandId) : q.is("brand_id", null)));
    const writers = [...new Set((data ?? []).map((p) => (p.submitted_by ?? p.created_by) as string | null))];
    return writers.length ? { brandId, author: writers.length === 1 ? writers[0] : null, n: data!.length, channel: null } : null;
  }
  if (a.type === "post.rejected") {
    const { data: p } = must(await db.from("posts").select("status, created_by, submitted_by").eq("workspace_id", ws).eq("id", a.data.post_id!).maybeSingle());
    return p?.status === "draft" ? { brandId, author: (p.submitted_by ?? p.created_by) as string | null, n: 1, channel: null } : null;
  }
  const { data: c } = must(await db.from("channels").select("name, status").eq("workspace_id", ws).eq("id", a.data.channel_id!).maybeSingle());
  if (!c) return null;
  if (a.type === "channel.reconnect") return c.status === "reconnect" ? { brandId, author: null, n: 1, channel: c.name as string } : null;
  // The same failure again within the hour: they know.
  const { data: told } = must(await db.from("push_alerts").select("id").eq("workspace_id", ws).eq("key", a.key).gt("done_at", new Date(Date.now() - QUIET_MS).toISOString()).limit(1));
  if (told?.length) return null;
  const since = new Date(Date.parse(a.created_at) - 60_000).toISOString();
  const { count } = must(await db.from("post_targets").select("id", { count: "exact", head: true }).eq("workspace_id", ws).eq("channel_id", a.data.channel_id!).eq("status", "failed").gte("failed_at", since));
  return count ? { brandId, author: null, n: count, channel: c.name as string } : null;
}

/** The phones of these people that want this alert and are still signed in. */
async function phonesOf(ws: string, type: AlertType, people: string[]): Promise<string[]> {
  if (!people.length) return [];
  const { data } = must(await adminClient().from("push_devices").select("token, oauth_grants!inner(revoked_at)").eq("workspace_id", ws).in("user_id", people).contains("events", [type]).is("oauth_grants.revoked_at", null));
  return (data ?? []).map((d) => d.token as string);
}

async function push(messages: object[]): Promise<unknown> {
  const res = await fetch(EXPO, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}) },
    body: JSON.stringify(messages),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Expo answered ${res.status}`);
  return ((await res.json()) as { data?: unknown }).data;
}

async function send(a: Row) {
  const db = adminClient();
  const it = await about(a);
  if (!it) return;
  const { data: members } = must(await db.from("members").select("user_id, role, brand_ids").eq("workspace_id", a.workspace_id));
  const phones = await phonesOf(a.workspace_id, a.type, alertPeople(a.type, (members ?? []) as Member[], it.brandId, it.author));
  if (!phones.length) return;
  const { data: brand } = it.brandId ? must(await db.from("brands").select("name").eq("workspace_id", a.workspace_id).eq("id", it.brandId).maybeSingle()) : { data: null };
  const words = alertWords(a.type, { brand: (brand?.name as string | undefined) ?? null, channel: it.channel, n: it.n });
  // What the app opens on a tap.
  const data = { type: a.type, workspace_id: a.workspace_id, ...a.data };
  for (let i = 0; i < phones.length; i += BATCH) {
    const to = phones.slice(i, i + BATCH);
    const tickets = await push(to.map((t) => ({ to: t, ...words, data, sound: "default" })));
    const gone = goneTokens(to, tickets);
    if (gone.length) must(await db.from("push_devices").delete().setHeader(ANY_WORKSPACE, "the phone is gone for every workspace").in("token", gone));
  }
}

/** Send the alerts that are due. One that fails is taken again in 2 minutes, 5 times at most. Returns how many it took. */
export async function sendDueAlerts(n = 20): Promise<number> {
  const db = adminClient();
  const { data } = must(await db.rpc("claim_push_alerts", { n }));
  const rows = (data ?? []) as Row[];
  await Promise.all(
    rows.map(async (a) => {
      try {
        await send(a);
        must(await db.from("push_alerts").update({ done_at: new Date().toISOString() }).eq("workspace_id", a.workspace_id).eq("id", a.id));
      } catch (e) {
        console.error(`[alerts] ${a.type}:`, e instanceof Error ? e.message : e);
      }
    }),
  );
  return rows.length;
}

/** Hourly upkeep: alerts older than 2 days, and phones that haven't opened the app in 60 (their sign-in ended too). */
export async function pruneAlerts() {
  const before = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
  const db = adminClient();
  must(await db.from("push_alerts").delete().lt("created_at", before(2)));
  must(await db.from("push_devices").delete().lt("seen_at", before(60)));
}
