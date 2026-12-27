import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { adminClient } from "./supabase/server";
import { ANSWER_SCHEMA, AUTO_REPLY_NETWORKS, answerPrompt, cleanSettings, mayAutoReply, readAnswer, type Settings } from "./autoReplyRules";
import { answerOne, type Claim, type Comment, type Deps } from "./autoReplyRun";
import { kitPrompt } from "./brandKit";
import { itemOf, MODEL, replyContext, replyTo, type Item } from "./inbox";
import { networkOf, type NetworkId } from "./networks";
import { withCredits } from "./credits";
import { WRITE_CREDITS } from "./creditRules";
import { record } from "./auditActor";
import { auditLabel } from "./appOnly";

// Automatic replies to comments. A channel answers on its own only after someone turned it on, and only comments
// written since. Keyword rules answer first (no AI, no credits); AI answers the rest when it's on, from the brand's
// facts and posts, and leaves anything it isn't sure about. What it leaves stays open in the Inbox.
//
// Every 30 seconds the runner calls runAutoReplies. claim_auto_replies (migration 060) hands each comment to one
// server once and holds the limits; answerOne (autoReplyRun.ts) decides; replyTo (inbox.ts) sends.

export type AutoReply = Settings & { channelId: string; active: boolean; error: string | null };

type Row = { channel_id: string; active: boolean; rules: Settings["rules"]; ai: boolean; facts: string; error: string | null };
const COLS = "channel_id, active, rules, ai, facts, error";
const toAutoReply = (r: Row): AutoReply => ({ channelId: r.channel_id, active: r.active, rules: r.rules ?? [], ai: r.ai, facts: r.facts ?? "", error: r.error });
/** Before migration 060 runs, no channel has automatic replies. */
const notYet = (e: { code?: string } | null) => e?.code === "PGRST205" || e?.code === "PGRST202" || e?.code === "42P01";

/** The automatic replies set up on these channels. */
export async function listAutoReplies(workspaceId: string, channelIds: string[]): Promise<AutoReply[]> {
  if (!channelIds.length) return [];
  const { data, error } = await adminClient().from("auto_replies").select(COLS).eq("workspace_id", workspaceId).in("channel_id", channelIds).order("created_at");
  if (notYet(error)) return [];
  if (error) throw new Error(error.message);
  return ((data ?? []) as Row[]).map(toAutoReply);
}

async function channelFor(workspaceId: string, channelId: string, brandIds: string[] | null) {
  const { data: ch, error } = await adminClient().from("channels").select("id, name, network, brand_id").eq("id", channelId).eq("workspace_id", workspaceId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!ch || (brandIds && !brandIds.includes(ch.brand_id as string))) throw new Error("Channel not found");
  return { id: ch.id as string, name: ch.name as string, network: ch.network as NetworkId };
}

const log = (workspaceId: string, ch: { id: string; name: string; network: string }, to: string) =>
  record({ workspaceId, action: "channel.auto_replies_changed", target: { type: "channel", id: ch.id, label: auditLabel(ch.network, ch.name) }, meta: { to, network: ch.network } });

/** Save a channel's rules and turn it on. `since` starts now when it was off, so older comments are left alone. */
export async function saveAutoReply(workspaceId: string, userId: string, brandIds: string[] | null, channelId: string, input: { rules?: unknown; ai?: unknown; facts?: unknown }) {
  const ch = await channelFor(workspaceId, channelId, brandIds);
  const net = networkOf(ch.network);
  if (!mayAutoReply(ch.network)) throw new Error(`${net.name} doesn't take automatic replies`);
  const s = cleanSettings(input, net.limit);
  const db = adminClient();
  const { data: cur, error: e1 } = await db.from("auto_replies").select("active").eq("channel_id", ch.id).maybeSingle();
  if (notYet(e1)) throw new Error("Automatic replies aren't set up yet");
  if (e1) throw new Error(e1.message);
  const { error } = cur
    ? await db.from("auto_replies").update({ ...s, error: null }).eq("channel_id", ch.id)
    : await db.from("auto_replies").insert({ ...s, channel_id: ch.id, workspace_id: workspaceId, created_by: userId, active: true, since: new Date().toISOString() });
  if (error) throw new Error(error.message);
  await log(workspaceId, ch, cur ? "edited" : "on");
}

export async function setAutoReplyActive(workspaceId: string, brandIds: string[] | null, channelId: string, active: boolean) {
  const ch = await channelFor(workspaceId, channelId, brandIds);
  const { data, error } = await adminClient()
    .from("auto_replies")
    .update(active ? { active, since: new Date().toISOString(), error: null } : { active })
    .eq("channel_id", ch.id)
    .neq("active", active)
    .select("channel_id");
  if (error) throw new Error(error.message);
  if (data?.length) await log(workspaceId, ch, active ? "on" : "off");
}

export async function removeAutoReply(workspaceId: string, brandIds: string[] | null, channelId: string) {
  const ch = await channelFor(workspaceId, channelId, brandIds);
  const { data, error } = await adminClient().from("auto_replies").delete().eq("channel_id", ch.id).select("channel_id");
  if (error) throw new Error(error.message);
  if (data?.length) await log(workspaceId, ch, "removed");
}

type Full = Comment & { item: Item; ctx: Awaited<ReturnType<typeof replyContext>> };

const deps: Deps<Full> = {
  async settings(c) {
    const { data, error } = await adminClient().from("auto_replies").select(COLS).eq("channel_id", c.channelId).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toAutoReply(data as Row) : null;
  },
  async comment(c) {
    const item = await itemOf(c.workspaceId, c.itemId);
    const ctx = await replyContext(c.workspaceId, item);
    const auto = new Set(ctx.thread.auto);
    const ours = ctx.thread.items.filter((i) => i.mine);
    return {
      item,
      ctx,
      open: item.status === "open",
      text: item.text,
      person: ours.some((i) => !auto.has(i.network_id)),
      author: item.author_handle,
      limit: ctx.channel?.network.limit ?? 0,
      avoid: ctx.kit?.avoid ?? [],
      sources: [ctx.thread.post.text ?? "", ...ctx.posts, ...ours.map((i) => i.text)],
    };
  },
  async still(c) {
    const db = adminClient();
    const [{ data: item }, { data: s }] = await Promise.all([db.from("inbox_items").select("status").eq("id", c.itemId).maybeSingle(), db.from("auto_replies").select("active").eq("channel_id", c.channelId).maybeSingle()]);
    return item?.status === "open" && s?.active === true;
  },
  async write(_, comment, s) {
    const { item, ctx } = comment;
    comment.sources.push(s.facts, ctx.kit?.voice ?? "");
    const { system, user } = answerPrompt({
      channel: ctx.channel?.name ?? "this account",
      network: ctx.channel?.network.name ?? "this network",
      limit: comment.limit,
      kit: kitPrompt(ctx.kit ? { ...ctx.kit, hashtags: [] } : null),
      facts: s.facts,
      posts: ctx.posts,
      post: ctx.thread.post.text,
      thread: ctx.thread.items.filter((i) => i.id !== item.id && i.created_at <= item.created_at).map((i) => ({ from: i.mine ? "brand" : i.author_id && i.author_id === item.author_id ? "author" : "someone", text: i.text })),
      text: item.text,
    });
    const res = await new Anthropic().beta.messages.create({
      model: MODEL,
      // Thinking is always on with this model and counts toward max_tokens; low effort suits a short reply.
      max_tokens: 4000,
      system,
      messages: [{ role: "user", content: user }],
      output_config: { effort: "low", format: { type: "json_schema", schema: ANSWER_SCHEMA } },
      betas: ["server-side-fallback-2026-07-01"],
      ...({ fallbacks: "default" } as object),
    } as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming);
    // Declined, cut short or off the schema: a person answers.
    if (res.stop_reason !== "end_turn") return null;
    return readAnswer(
      res.content
        .filter((b) => b.type === "text")
        .map((b) => (b as { text: string }).text)
        .join(""),
    );
  },
  async charged(c, run) {
    const { data: ch } = await adminClient().from("channels").select("brand_id").eq("id", c.channelId).maybeSingle();
    await withCredits({ workspaceId: c.workspaceId, userId: null, brandId: (ch?.brand_id as string | null | undefined) ?? null }, { tool: "auto_reply" }, WRITE_CREDITS, run);
  },
  async send(c, text) {
    await replyTo(c.workspaceId, null, c.itemId, text, async (id) => {
      const { error } = await adminClient().from("auto_reply_log").update({ status: "sent", reply_id: id }).eq("item_id", c.itemId);
      if (error) console.error("auto reply log:", error.message);
    });
  },
  async finish(c, o) {
    const { error } = await adminClient()
      .from("auto_reply_log")
      .update({ status: o.status, how: o.how ?? null, reason: o.reason?.slice(0, 500) ?? null })
      .eq("item_id", c.itemId);
    if (error) throw new Error(error.message);
  },
  async problem(c, message) {
    const q = adminClient().from("auto_replies").update({ error: message }).eq("channel_id", c.channelId);
    await (message ? q : q.not("error", "is", null));
  },
};

const BATCH = 10;
const AT_ONCE = 3;

/** Answer what waits, for up to a minute. Runs on every server; the claim gives each comment to one. */
export async function runAutoReplies() {
  const until = Date.now() + 60000;
  let claimed = 0;
  do {
    const { data, error } = await adminClient().rpc("claim_auto_replies", { p_networks: [...AUTO_REPLY_NETWORKS], n: BATCH });
    if (notYet(error)) return;
    if (error) throw new Error(error.message);
    const rows = ((data ?? []) as { item_id: string; workspace_id: string; channel_id: string }[]).map((r): Claim => ({ itemId: r.item_id, workspaceId: r.workspace_id, channelId: r.channel_id }));
    claimed = rows.length;
    let i = 0;
    const work = async () => {
      while (i < rows.length) await answerOne(deps, rows[i++]).catch((e) => console.error("auto reply:", e instanceof Error ? e.message : e));
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
  } while (claimed === BATCH && Date.now() < until);
}
