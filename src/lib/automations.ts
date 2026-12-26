import "server-only";
import { adminClient } from "./supabase/server";
import { appUrl, listChannels } from "./channels";
import { providerOf } from "./providers";
import { AuthError } from "./providers/types";
import { networkOf, takesThread, type NetworkId } from "./networks";
import { replyTo, setHidden, setLiked, setThreadStatus } from "./inbox";
import { supabaseStore } from "./runner";
import { emailsOf, mailReady, sendAlert, sendEmail } from "./alerts";
import { FRESH_MS, HOURLY, advance, cleanBody, emptyBody, hasKeyword, personKey, problems, starts, worksOn, type Automation, type Body, type Entry, type RuleItem, type RunStatus, type Status, type Step, type TriggerKind } from "./automationRules";
import { find, walk } from "./automationTree";

// Automations (058_automations.sql). New inbox items, published posts and fresh results start runs of the published
// workflows; a loop in the runner moves each run from step to step and wakes the ones that wait. Anything that leaves
// for a network is written down first (automation_sends), so it never goes out twice, even after a crash. App only.

const COLS = "id, brand_id, name, status, draft, revision, live, runs, last_run_at, error";
const MAX = 50;
/** The tables aren't there yet: migration 058 is applied by hand (ops/README.md). */
const missing = (e: { code?: string } | null) => !!e && ["42P01", "PGRST202", "PGRST205"].includes(e.code ?? "");
const fail = (e: { code?: string; message: string }) => new Error(missing(e) ? "Automations aren't available yet" : e.message);

/** Facebook and Instagram messages are read only once Meta approved the app for them (providers/meta.ts). */
export const metaMessages = () => process.env.META_MESSAGING === "1";

const shaped = (r: Record<string, unknown>): Automation => {
  const { draft, live, ...rest } = r;
  return { ...rest, body: cleanBody(draft), live: live ? cleanBody(live) : null } as Automation;
};

export async function listAutomations(workspaceId: string, scope: string[] | null): Promise<Automation[]> {
  if (scope && !scope.length) return [];
  let q = adminClient().from("automations").select(COLS).eq("workspace_id", workspaceId);
  if (scope) q = q.in("brand_id", scope);
  const { data, error } = await q.order("created_at");
  if (missing(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []).map(shaped);
}

/** One automation, or null when it isn't there or belongs to a brand this person can't use. */
export async function getAutomation(workspaceId: string, id: string, brandIds: string[] | null): Promise<Automation | null> {
  const { data, error } = await adminClient().from("automations").select(COLS).eq("id", id).eq("workspace_id", workspaceId).maybeSingle();
  if (missing(error) || error?.code === "22P02") return null; // 22P02: the address isn't an id
  if (error) throw new Error(error.message);
  return data && (!brandIds || brandIds.includes(data.brand_id as string)) ? shaped(data) : null;
}
async function need(workspaceId: string, id: string, brandIds: string[] | null) {
  const a = await getAutomation(workspaceId, id, brandIds);
  if (!a) throw new Error("Automation not found");
  return a;
}

export async function createAutomation(workspaceId: string, userId: string, brandId: string): Promise<string> {
  const db = adminClient();
  // Not a HEAD request: those come back without the error's code.
  const { count, error: e } = await db.from("automations").select("id", { count: "exact" }).eq("workspace_id", workspaceId).limit(1);
  if (e) throw fail(e);
  if ((count ?? 0) >= MAX) throw new Error(`Up to ${MAX} automations`);
  const { data, error } = await db.from("automations").insert({ workspace_id: workspaceId, brand_id: brandId, created_by: userId, draft: emptyBody() }).select("id").single();
  if (error) throw fail(error);
  return data.id as string;
}

/** Saves the draft. `revision` is the one it was edited from. Returns the new one, or null when someone else saved in
 *  between: their draft is kept. */
export async function saveDraft(workspaceId: string, id: string, brandIds: string[] | null, name: string, body: unknown, revision: number): Promise<number | null> {
  await need(workspaceId, id, brandIds);
  const { data, error } = await adminClient()
    .from("automations")
    .update({ name: name.trim().slice(0, 80) || "Untitled automation", draft: cleanBody(body), revision: revision + 1, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .eq("revision", revision)
    .select("revision")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.revision as number | undefined) ?? null;
}

/** Puts the saved draft live. New runs follow it; runs under way finish on the version they started on. */
export async function publishAutomation(workspaceId: string, id: string, brandIds: string[] | null) {
  const a = await need(workspaceId, id, brandIds);
  const ids = a.body.trigger.channelIds;
  const channels = (await listChannels(workspaceId, [a.brand_id])).filter((c) => ids.includes(c.id));
  // A channel removed since it was picked is left out.
  const body: Body = { ...a.body, trigger: { ...a.body.trigger, channelIds: channels.map((c) => c.id) } };
  const wrong = problems(body, channels.map((c) => c.network), metaMessages());
  if (wrong.length) throw new Error(wrong[0].text);
  const db = adminClient();
  const { data: cur, error: e } = await db.from("automations").select("version").eq("id", id).single();
  if (e) throw new Error(e.message);
  const version = (cur.version as number) + 1;
  // The version first: two people publishing at once can't both write it.
  const { error: v } = await db.from("automation_versions").insert({ automation_id: id, version, workspace_id: workspaceId, body });
  if (v) throw new Error(v.code === "23505" ? "Someone else just published this automation" : v.message);
  // It starts from now: what the old version left alone isn't picked up by the new one.
  const { error } = await db.from("automations").update({ status: "live", live: body, version, trigger: body.trigger.kind, channel_ids: body.trigger.channelIds, enabled_at: new Date().toISOString(), error: null }).eq("id", id);
  if (error) throw new Error(error.message);
}

/** Pauses it, which stops the runs under way, or resumes the published version. */
export async function setAutomationStatus(workspaceId: string, id: string, brandIds: string[] | null, to: "live" | "paused") {
  const a = await need(workspaceId, id, brandIds);
  if (a.status === to) return;
  if (!a.live) throw new Error("Turn on the automation first");
  const db = adminClient();
  const { error } = await db.from("automations").update(to === "live" ? { status: to, enabled_at: new Date().toISOString(), error: null } : { status: to }).eq("id", id);
  if (error) throw new Error(error.message);
  if (to === "paused") {
    const { error: e } = await db.from("automation_runs").update({ status: "stopped", reason: "Automation paused", ended_at: new Date().toISOString() }).eq("automation_id", id).in("status", ["pending", "running", "waiting"]);
    if (e) throw new Error(e.message);
  }
}

export async function deleteAutomation(workspaceId: string, id: string, brandIds: string[] | null) {
  await need(workspaceId, id, brandIds);
  const { error } = await adminClient().from("automations").delete().eq("id", id).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
}

export type RunRow = { id: string; version: number; channel_id: string; label: string; status: RunStatus; step_id: string | null; log: Entry[]; wake_at: string; reason: string | null; created_at: string; ended_at: string | null };
/** Its last 100 runs, and the workflow each of their versions had. */
export async function listRuns(workspaceId: string, id: string): Promise<{ runs: RunRow[]; bodies: Record<number, Body> }> {
  const db = adminClient();
  const { data, error } = await db.from("automation_runs").select("id, version, channel_id, label, status, step_id, log, wake_at, reason, created_at, ended_at").eq("automation_id", id).eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  const runs = (data ?? []) as RunRow[];
  const versions = [...new Set(runs.map((r) => r.version))];
  if (!versions.length) return { runs, bodies: {} };
  const { data: v, error: e } = await db.from("automation_versions").select("version, body").eq("automation_id", id).in("version", versions);
  if (e) throw new Error(e.message);
  return { runs, bodies: Object.fromEntries((v ?? []).map((x) => [x.version as number, cleanBody(x.body)])) };
}

export async function stopRun(workspaceId: string, id: string, runId: string, brandIds: string[] | null) {
  await need(workspaceId, id, brandIds);
  const { error } = await adminClient().from("automation_runs").update({ status: "stopped", reason: "Stopped by the team", ended_at: new Date().toISOString() }).eq("id", runId).eq("automation_id", id).in("status", ["pending", "running", "waiting"]);
  if (error) throw new Error(error.message);
}

// Starting -----------------------------------------------------------------------------------------------------------

type Live = { id: string; workspace_id: string; version: number; body: Body; enabled_at: string };
async function liveOn(channelId: string, triggers: TriggerKind[]): Promise<Live[]> {
  const { data, error } = await adminClient().from("automations").select("id, workspace_id, version, live, enabled_at").eq("status", "live").in("trigger", triggers).contains("channel_ids", [channelId]).order("created_at");
  if (missing(error)) return [];
  if (error) throw new Error(error.message);
  return (data ?? []).map((a) => ({ id: a.id as string, workspace_id: a.workspace_id as string, version: a.version as number, body: cleanBody(a.live), enabled_at: a.enabled_at as string }));
}

/** Starts one run. The table's unique indexes turn down a second one for the same subject or person. */
async function start(a: Live, channelId: string, subject: string, person: string, label: string, delay = 0) {
  const { error } = await adminClient().from("automation_runs").insert({ automation_id: a.id, version: a.version, workspace_id: a.workspace_id, channel_id: channelId, subject, person, label: label.replace(/\s+/g, " ").trim().slice(0, 120), wake_at: new Date(Date.now() + delay).toISOString() });
  if (error && error.code !== "23505") throw new Error(error.message);
}
const hides = (b: Body) => {
  let yes = false;
  walk(b.steps, (s) => void (yes ||= s.kind === "hide"));
  return yes;
};

/** After an Inbox read: starts the channel's automations for the items that just arrived. */
export async function queueForItems(channelId: string, network: string, itemIds: string[]) {
  const live = await liveOn(channelId, ["comment", "mention", "message"]);
  if (!live.length) return;
  for (let i = 0; i < itemIds.length; i += 200) {
    const { data, error } = await adminClient().from("inbox_items").select("id, channel_id, kind, network_id, thread_id, post_remote_id, author_id, author_name, text, created_at, mine").in("id", itemIds.slice(i, i + 200)).order("created_at");
    if (error) throw new Error(error.message);
    for (const item of (data ?? []) as RuleItem[]) {
      const hits = live.filter((a) => starts(a.body.trigger, a.enabled_at, item, network, Date.now()));
      // Automations that may hide the comment go first: a hidden comment gets no answer.
      const hiding = hits.some((a) => hides(a.body));
      for (const a of hits) await start(a, channelId, item.id, personKey(a.body, item), `${item.author_name}: ${item.text}`, hiding && !hides(a.body) ? 60_000 : 0);
    }
  }
}

async function postOf(targetId: string) {
  const { data, error } = await adminClient().from("post_targets").select("published_at, deleted_at, posts(text), post_metrics(engagement)").eq("id", targetId).eq("status", "published").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.published_at || data.deleted_at) return null;
  const one = <T>(v: unknown) => (Array.isArray(v) ? v[0] : v) as T | null | undefined;
  return { at: Date.parse(data.published_at as string), text: one<{ text: string }>(data.posts)?.text || "Post", engagement: one<{ engagement: number }>(data.post_metrics)?.engagement ?? 0 };
}

/** After a post is published. */
export async function queueForPost(targetId: string, channelId: string) {
  const live = await liveOn(channelId, ["published"]);
  const post = live.length ? await postOf(targetId) : null;
  if (post) for (const a of live) await start(a, channelId, targetId, targetId, post.text);
}

/** After a post's results are read (1 hour, 1 day, 7 days and 30 days after it went out). */
export async function queueForResults(targetId: string, channelId: string) {
  const live = await liveOn(channelId, ["engagement"]);
  const post = live.length ? await postOf(targetId) : null;
  if (post) for (const a of live) if (post.engagement >= a.body.trigger.count && post.at >= Date.parse(a.enabled_at)) await start(a, channelId, targetId, targetId, post.text);
}

// Running ------------------------------------------------------------------------------------------------------------

type Run = { id: string; automation_id: string; version: number; workspace_id: string; channel_id: string; subject: string; label: string; step_id: string | null; log: Entry[]; tries: number; created_at: string };

/** Moves on the runs that are due. Returns how many it took. */
export async function runAutomations(n = 10): Promise<number> {
  const db = adminClient();
  const { data, error } = await db.rpc("claim_automation_runs", { n });
  if (missing(error)) return 0;
  if (error) throw new Error(error.message);
  const runs = (data ?? []) as Run[];
  for (const run of runs) {
    const save = async (status: RunStatus, step: string | null, log: Entry[], wake: string | null, why: string | null) => {
      const { data: ok, error: e } = await db.rpc("save_automation_run", { run: run.id, try: run.tries, to_status: status, step, entries: log, wake, why });
      if (e) throw new Error(e.message);
      return ok === true;
    };
    try {
      const { data: a } = await db.from("automations").select("name, status, automation_versions(version, body)").eq("id", run.automation_id).eq("automation_versions.version", run.version).maybeSingle();
      const body = (a?.automation_versions as { body: unknown }[] | undefined)?.[0]?.body;
      if (!a || !body || (a.status as Status) !== "live") {
        await save("stopped", run.step_id, run.log, null, "Automation paused");
        continue;
      }
      // Queued while the server was down: a late automatic reply is worse than none.
      if (!run.step_id && !run.log.length && Date.now() - Date.parse(run.created_at) > FRESH_MS) {
        await save("stopped", null, run.log, null, "Too late to run");
        continue;
      }
      const flow = cleanBody(body);
      const end = await advance(
        flow,
        { stepId: run.step_id, log: run.log },
        { act: (s) => act(run, s, a.name as string, flow), test: (s) => test(run, s), save: (step, log) => ((run.log = log), save("running", step, log, null, null)), now: Date.now },
      );
      if (end) await save(end.status, end.stepId, end.log, end.wakeAt, end.reason);
    } catch (e) {
      // The database, not a step: the run comes back in 10 minutes.
      console.error("automation run:", e instanceof Error ? e.message : e);
    }
  }
  return runs.length;
}

async function itemOf(run: Run) {
  const { data, error } = await adminClient().from("inbox_items").select("id, thread_id, status, reply_text, replied_by, hidden, liked, text, url, created_at, author_name").eq("id", run.subject).eq("workspace_id", run.workspace_id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as { id: string; thread_id: string; status: string; reply_text: string | null; replied_by: string | null; hidden: boolean; liked: boolean; text: string; url: string | null; created_at: string; author_name: string } | null;
}
/** Whether a person on the team answered: here, or on the network itself. Automatic replies don't count. */
async function answered(run: Run, item: NonNullable<Awaited<ReturnType<typeof itemOf>>>) {
  if (item.replied_by) return true;
  const { data, error } = await adminClient().from("inbox_items").select("text").eq("channel_id", run.channel_id).eq("thread_id", item.thread_id).eq("mine", true).gt("created_at", item.created_at).limit(20);
  if (error) throw new Error(error.message);
  const auto = item.reply_text?.trim();
  return (data ?? []).some((r) => (r.text as string).trim() !== auto);
}
async function networkOfChannel(run: Run) {
  const { data, error } = await adminClient().from("channels").select("name, network").eq("id", run.channel_id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as { name: string; network: NetworkId } | null;
}

async function test(run: Run, s: Extract<Step, { kind: "branch" }>): Promise<boolean> {
  if (s.test === "network") return s.networks.includes((await networkOfChannel(run))?.network ?? "");
  if (s.test === "engagement") return ((await postOf(run.subject))?.engagement ?? 0) >= s.count;
  const item = await itemOf(run);
  if (s.test === "answered") return !!item && answered(run, item);
  const text = item?.text ?? (await postOf(run.subject))?.text ?? "";
  return s.keywords.some((k) => hasKeyword(text, k));
}

/** Writes down that a step is about to send. Null when it may, or why not. */
async function claimSend(run: Run, s: Step): Promise<string | null> {
  const db = adminClient();
  const { error } = await db.from("automation_sends").insert({ run_id: run.id, step_id: s.id, workspace_id: run.workspace_id, channel_id: run.channel_id, kind: s.kind, subject: run.subject });
  if (error?.code === "23505") return error.message.includes("one_reply") ? "Already answered automatically" : "Already sent";
  if (error) throw new Error(error.message);
  const { count, error: e } = await db.from("automation_sends").select("run_id", { count: "exact", head: true }).eq("channel_id", run.channel_id).gt("created_at", new Date(Date.now() - 3600_000).toISOString());
  if (!e && (count ?? 0) <= HOURLY) return null;
  await db.from("automation_sends").delete().eq("run_id", run.id).eq("step_id", s.id);
  if (e) throw new Error(e.message);
  return `Limit of ${HOURLY} an hour reached`;
}

/** Does one step. Returns why it was skipped, or null when it was done. */
async function act(run: Run, s: Step, name: string, flow: Body): Promise<string | null> {
  if (s.kind === "comment") return comment(run, s, s.text);
  if (s.kind === "notify") return notify(run, s, s.text, name);
  const ch = await networkOfChannel(run);
  if (!ch) return "Channel removed";
  if (!worksOn(ch.network, s.kind)) return `Not supported on ${networkOf(ch.network).name}`;
  const item = await itemOf(run);
  if (!item) return "No longer in the Inbox";
  if (s.kind === "like") {
    if (item.liked) return "Already liked";
    await setLiked(run.workspace_id, item.id, true);
  } else if (s.kind === "hide") {
    if (item.hidden) return "Already hidden";
    await setHidden(run.workspace_id, item.id, true);
    await adminClient().from("inbox_items").update({ status: "done" }).eq("id", item.id);
  } else if (s.kind === "done") {
    await setThreadStatus(run.workspace_id, run.channel_id, item.thread_id, "done");
  } else if (s.kind === "reply") {
    if (item.hidden) return "Comment hidden";
    if (item.reply_text || (await answered(run, item))) return "Already answered";
    // Closed by a person, not by this run's own Mark as done.
    if (item.status !== "open" && !run.log.some((e) => e.status === "done" && find(flow.steps, e.id)?.step.kind === "done")) return "Closed by the team";
    const why = await claimSend(run, s);
    if (why) return why;
    await replyTo(run.workspace_id, null, item.id, s.text);
  }
  return null;
}

async function notify(run: Run, s: Step, text: string, name: string): Promise<string | null> {
  if (!mailReady()) return "Email isn't set up";
  const why = await claimSend(run, s);
  if (why) return why;
  const db = adminClient();
  const [{ data: members }, item, ch] = await Promise.all([db.from("members").select("user_id").eq("workspace_id", run.workspace_id).in("role", ["owner", "admin"]), itemOf(run), networkOfChannel(run)]);
  const to = await emailsOf((members ?? []).map((m) => m.user_id as string));
  const about = item ? `${item.author_name}: ${item.text}` : run.label;
  const sent = await sendEmail(to, name, { title: name, body: `${text.trim()}\n\n${ch ? `${ch.name} (${networkOf(ch.network).name})\n` : ""}${about.slice(0, 600)}`, button: item ? "Open the Inbox" : "Open the calendar", href: `${appUrl()}${item ? "/inbox" : "/calendar"}` });
  if (!sent) throw new Error("The email couldn't be sent");
  return null;
}

/** A comment by the channel under its own post. */
async function comment(run: Run, s: Step, text: string): Promise<string | null> {
  const t = await supabaseStore.target(run.subject);
  if (!t || t.status !== "published" || !t.remoteId || t.deletedAt || t.workspaceId !== run.workspace_id) return "Post deleted";
  if (t.channelStatus === "reconnect") throw new Error(`Reconnect ${t.channelName} first`);
  const p = providerOf(t.network as NetworkId);
  if (!p || (!p.inbox?.comment && !takesThread(t.network))) return `Not supported on ${networkOf(t.network as NetworkId).name}`;
  const why = await claimSend(run, s);
  if (why) return why;
  try {
    const secret = await supabaseStore.secret(t.channelId, p);
    if (p.inbox?.comment) await p.inbox.comment(secret, t.accountId, t.remoteId, text.trim());
    else await p.publish(secret, t.accountId, { text: text.trim(), media: [], settings: {}, cover: null, reply: { parent: t.remoteId, root: t.remoteId } });
    return null;
  } catch (e) {
    if (e instanceof AuthError) {
      await supabaseStore.reconnect(t.channelId);
      await sendAlert("reconnect", { channelId: t.channelId, workspaceId: t.workspaceId, channelName: t.channelName, network: t.network }, e.message);
      throw new Error(`Reconnect ${t.channelName}: ${e.message}`);
    }
    throw e;
  }
}
