import "server-only";
import { adminClient } from "./supabase/server";
import { listChannels } from "./channels";
import { providerOf } from "./providers";
import { AuthError } from "./providers/types";
import { takesThread, type NetworkId } from "./networks";
import { replyTo, setHidden, setThreadStatus } from "./inbox";
import { supabaseStore } from "./runner";
import { sendAlert } from "./alerts";
import { FRESH_MS, HOURLY, applies, cleanAutomation, personKey, type Action, type Automation, type AutomationInput, type Rule, type RuleItem } from "./automationRules";

// Automations (058_automations.sql). New inbox items and fresh results queue runs here; a loop in the runner acts on
// them. A run is taken once, so nothing is ever answered twice; one that fails shows its error on the automation and
// leaves the comment open in the Inbox. App only, not in the REST API or MCP.

const COLS = "id, brand_id, trigger, keywords, threshold, channel_ids, action, text, active, runs, last_run_at, error";
const MAX = 50;
/** The tables aren't there yet: migration 058 is applied by hand (ops/README.md). */
const missing = (e: { code?: string } | null) => !!e && ["42P01", "PGRST202", "PGRST205"].includes(e.code ?? "");
const fail = (e: { code?: string; message: string }) => new Error(missing(e) ? "Automations aren't available yet" : e.message);

/** Facebook and Instagram messages are read only once Meta approved the app for them (providers/meta.ts). */
export const metaMessages = () => process.env.META_MESSAGING === "1";

export async function listAutomations(workspaceId: string, scope: string[] | null): Promise<Automation[]> {
  if (scope && !scope.length) return [];
  let q = adminClient().from("automations").select(COLS).eq("workspace_id", workspaceId);
  if (scope) q = q.in("brand_id", scope);
  const { data, error } = await q.order("created_at");
  if (missing(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []) as Automation[];
}

async function checked(workspaceId: string, brandId: string, input: AutomationInput) {
  const ids = [...new Set(Array.isArray(input.channelIds) ? input.channelIds : [])];
  const channels = (await listChannels(workspaceId, [brandId])).filter((c) => ids.includes(c.id));
  if (channels.length !== ids.length) throw new Error("Select channels from this brand");
  return { ...cleanAutomation(input, channels.map((c) => c.network), metaMessages()), channel_ids: ids };
}

export async function addAutomation(workspaceId: string, userId: string, brandId: string, input: AutomationInput): Promise<string> {
  const row = await checked(workspaceId, brandId, input);
  const db = adminClient();
  // Not a HEAD request: those come back without the error's code.
  const { count, error: e } = await db.from("automations").select("id", { count: "exact" }).eq("workspace_id", workspaceId).limit(1);
  if (e) throw fail(e);
  if ((count ?? 0) >= MAX) throw new Error(`Up to ${MAX} automations`);
  const { data, error } = await db.from("automations").insert({ ...row, workspace_id: workspaceId, brand_id: brandId, created_by: userId }).select("id").single();
  if (error) throw fail(error);
  return data.id as string;
}

async function find(workspaceId: string, id: string, brandIds: string[] | null) {
  const { data, error } = await adminClient().from("automations").select("brand_id, active").eq("id", id).eq("workspace_id", workspaceId).maybeSingle();
  if (error) throw fail(error);
  if (!data || (brandIds && !brandIds.includes(data.brand_id as string))) throw new Error("Automation not found");
  return data as { brand_id: string; active: boolean };
}

export async function updateAutomation(workspaceId: string, id: string, brandIds: string[] | null, input: AutomationInput) {
  const cur = await find(workspaceId, id, brandIds);
  // Changed rules start from now: a comment the old ones left alone isn't answered by the new ones.
  const { error } = await adminClient().from("automations").update({ ...(await checked(workspaceId, cur.brand_id, input)), enabled_at: new Date().toISOString(), error: null }).eq("id", id).eq("workspace_id", workspaceId);
  if (error) throw fail(error);
}

export async function switchAutomation(workspaceId: string, id: string, brandIds: string[] | null, on: boolean) {
  const cur = await find(workspaceId, id, brandIds);
  if (cur.active === on) return;
  const { error } = await adminClient().from("automations").update(on ? { active: true, enabled_at: new Date().toISOString(), error: null } : { active: false }).eq("id", id).eq("workspace_id", workspaceId);
  if (error) throw fail(error);
}

export async function deleteAutomation(workspaceId: string, id: string, brandIds: string[] | null) {
  await find(workspaceId, id, brandIds);
  const { error } = await adminClient().from("automations").delete().eq("id", id).eq("workspace_id", workspaceId);
  if (error) throw fail(error);
}

type Live = Rule & { id: string; workspace_id: string; threshold: number | null };

async function liveOn(channelId: string, milestone: boolean): Promise<Live[]> {
  let q = adminClient().from("automations").select("id, workspace_id, trigger, keywords, threshold, action, enabled_at").eq("active", true).contains("channel_ids", [channelId]);
  q = milestone ? q.eq("trigger", "engagement") : q.neq("trigger", "engagement");
  const { data, error } = await q.order("created_at");
  if (missing(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []) as Live[];
}

/** Queues one run. The table's unique indexes turn down a second one for the same comment or person. */
async function queue(a: Live, channelId: string, subject: string, person: string): Promise<boolean> {
  const db = adminClient();
  if (a.action === "reply" || a.action === "comment") {
    const { count, error } = await db.from("automation_runs").select("id", { count: "exact", head: true }).eq("channel_id", channelId).in("action", ["reply", "comment"]).neq("status", "skipped").gt("created_at", new Date(Date.now() - 3600_000).toISOString());
    if (error) throw new Error(error.message);
    if ((count ?? 0) >= HOURLY) return false;
  }
  const { error } = await db.from("automation_runs").insert({ automation_id: a.id, workspace_id: a.workspace_id, channel_id: channelId, action: a.action, subject, person });
  if (error && error.code !== "23505") throw new Error(error.message);
  return !error;
}

/** After an Inbox read: queue what the channel's automations do with the items that just arrived. */
export async function queueForItems(channelId: string, network: string, itemIds: string[]) {
  const rules = await liveOn(channelId, false);
  if (!rules.length) return;
  for (let i = 0; i < itemIds.length; i += 200) {
    const { data, error } = await adminClient().from("inbox_items").select("id, channel_id, kind, network_id, thread_id, post_remote_id, author_id, text, created_at, mine").in("id", itemIds.slice(i, i + 200)).order("created_at");
    if (error) throw new Error(error.message);
    for (const item of (data ?? []) as RuleItem[]) {
      const hits = rules.filter((a) => applies(a, item, network, Date.now()));
      // A comment that gets hidden gets no answer.
      const hide = hits.some((a) => a.action === "hide");
      for (const a of hits) if (!hide || a.action !== "reply") await queue(a, channelId, item.id, personKey(a.action, item));
    }
  }
}

/** After a post's results are read (1 hour, 1 day, 7 days and 30 days after it went out). */
export async function queueForResults(targetId: string, channelId: string) {
  const rules = await liveOn(channelId, true);
  if (!rules.length) return;
  const { data, error } = await adminClient().from("post_targets").select("published_at, deleted_at, post_metrics(engagement)").eq("id", targetId).eq("status", "published").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.published_at || data.deleted_at) return;
  const m = data.post_metrics as unknown as { engagement: number } | { engagement: number }[] | null;
  const engagement = (Array.isArray(m) ? m[0] : m)?.engagement ?? 0;
  for (const a of rules) if (a.threshold != null && engagement >= a.threshold && Date.parse(data.published_at as string) >= Date.parse(a.enabled_at)) await queue(a, channelId, targetId, targetId);
}

type Run = { id: string; automation_id: string; workspace_id: string; channel_id: string; action: Action; subject: string; created_at: string };

/** Acts on queued runs. Returns how many it took. */
export async function runAutomations(n = 10): Promise<number> {
  const db = adminClient();
  const { data, error } = await db.rpc("claim_automation_runs", { n });
  if (missing(error)) return 0;
  if (error) throw new Error(error.message);
  const runs = (data ?? []) as Run[];
  for (const run of runs) {
    let result: "done" | "skipped" | "failed" = "failed";
    let why: string | null = null;
    try {
      result = (await act(run)) ? "done" : "skipped";
    } catch (e) {
      why = e instanceof Error ? e.message : String(e);
    }
    const { error: e } = await db.rpc("finish_automation_run", { run: run.id, result, why });
    if (e) console.error("automation finish:", e.message);
  }
  return runs.length;
}

/** Does one run. False when there's nothing to do any more: switched off, too late, or a person got there first. */
async function act(run: Run): Promise<boolean> {
  if (Date.now() - Date.parse(run.created_at) > FRESH_MS) return false;
  const db = adminClient();
  const { data: a } = await db.from("automations").select("active, action, text").eq("id", run.automation_id).maybeSingle();
  // Changed to do something else since it was queued: the person's newer choice counts.
  if (!a?.active || a.action !== run.action) return false;
  if (run.action === "comment") return comment(run, a.text as string);
  const { data: item } = await db.from("inbox_items").select("id, thread_id, status, reply_text, hidden").eq("id", run.subject).eq("workspace_id", run.workspace_id).maybeSingle();
  if (!item) return false;
  if (run.action === "hide") {
    if (item.hidden) return false;
    await setHidden(run.workspace_id, item.id as string, true);
    await db.from("inbox_items").update({ status: "done" }).eq("id", item.id);
    return true;
  }
  if (item.status !== "open" || item.reply_text) return false;
  if (run.action === "reply") await replyTo(run.workspace_id, null, item.id as string, a.text as string);
  else await setThreadStatus(run.workspace_id, run.channel_id, item.thread_id as string, "done");
  return true;
}

/** A comment by the channel under its own post. */
async function comment(run: Run, text: string): Promise<boolean> {
  const t = await supabaseStore.target(run.subject);
  if (!t || t.status !== "published" || !t.remoteId || t.deletedAt || t.workspaceId !== run.workspace_id) return false;
  if (t.channelStatus === "reconnect") throw new Error(`Reconnect ${t.channelName} first`);
  const p = providerOf(t.network as NetworkId);
  if (!p) return false;
  try {
    const secret = await supabaseStore.secret(t.channelId, p);
    if (p.inbox?.comment) await p.inbox.comment(secret, t.accountId, t.remoteId, text);
    else if (takesThread(t.network)) await p.publish(secret, t.accountId, { text, media: [], settings: {}, cover: null, reply: { parent: t.remoteId, root: t.remoteId } });
    else return false;
    return true;
  } catch (e) {
    if (e instanceof AuthError) {
      await supabaseStore.reconnect(t.channelId);
      await sendAlert("reconnect", { channelId: t.channelId, workspaceId: t.workspaceId, channelName: t.channelName, network: t.network }, e.message);
      throw new Error(`Reconnect ${t.channelName}: ${e.message}`);
    }
    throw e;
  }
}
