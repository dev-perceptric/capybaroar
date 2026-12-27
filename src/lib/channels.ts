import "server-only";
import { open, seal } from "./crypto";
import { adminClient } from "./supabase/server";
import { assertCanAddChannel, newChannelCount } from "./billing";
import type { NetworkId } from "./networks";
import { AuthError, type Account, type Secret } from "./providers/types";
import { record } from "./auditActor";
import { partnerChannelEvent } from "./partnerHooks";
import { auditLabel } from "./appOnly";

/** A connected account: one LinkedIn profile, one Facebook Page, one TikTok account. */
export type Channel = { id: string; network: NetworkId; account_id: string; name: string; username: string | null; avatar: string | null; status: "active" | "reconnect"; brand_id: string | null; text_limit?: number | null };

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const redirectFor = (network: string) => `${appUrl()}/integrations/social/${network}`;

const COLUMNS = "id, network, account_id, name, username, avatar, status, brand_id";
/** Postgres "undefined column": text_limit before migration 055 runs. Channels then use their network's limit. */
const missingColumn = (e: { code?: string } | null) => e?.code === "42703";

/** The workspace's channels; `scope` keeps only these brands' (null: every channel). */
export async function listChannels(workspaceId: string, scope: string[] | null = null): Promise<Channel[]> {
  if (scope && !scope.length) return [];
  const read = (cols: string) => {
    let q = adminClient().from("channels").select(cols).eq("workspace_id", workspaceId);
    if (scope) q = q.in("brand_id", scope);
    return q.order("created_at");
  };
  let { data, error } = await read(`${COLUMNS}, text_limit`);
  if (missingColumn(error)) ({ data, error } = await read(COLUMNS));
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Channel[];
}

/** Save connected accounts into a brand. Reconnecting the same account updates it in place and keeps its brand.
 *  Returns the channels it saved. */
export async function saveAccounts(workspaceId: string, network: NetworkId, accounts: Account[], brandId: string | null = null): Promise<{ id: string; workspace_id: string; brand_id: string | null; network: string; name: string }[]> {
  await assertCanAddChannel(workspaceId, await newChannelCount(workspaceId, network, accounts.map((a) => a.accountId)), network);
  const db = adminClient();
  const { data: had } = accounts.length
    ? await db.from("channels").select("account_id").eq("workspace_id", workspaceId).eq("network", network).in("account_id", accounts.map((a) => a.accountId))
    : { data: [] };
  const known = new Set((had ?? []).map((r) => r.account_id as string));
  const connected: { id: string; workspace_id: string; brand_id: string | null; network: string; name: string }[] = [];
  for (const a of accounts) {
    const row = { workspace_id: workspaceId, network, account_id: a.accountId, name: a.name, username: a.username ?? null, avatar: a.avatar ?? null, status: "active" };
    const save = (r: Record<string, unknown>) => db.from("channels").upsert(r, { onConflict: "workspace_id,network,account_id" }).select("id, brand_id").single();
    let { data: ch, error } = await save({ ...row, text_limit: a.textLimit ?? null });
    if (missingColumn(error)) ({ data: ch, error } = await save(row));
    if (error || !ch) throw new Error(error?.message ?? "The channel wasn't saved");
    if (!ch.brand_id && brandId) await db.from("channels").update({ brand_id: brandId }).eq("id", ch.id).is("brand_id", null);
    connected.push({ id: ch.id as string, workspace_id: workspaceId, brand_id: (ch.brand_id as string | null) ?? brandId, network, name: a.name });
    const { error: e2 } = await db.from("channel_secrets").upsert({
      channel_id: ch.id,
      access_token: seal(a.accessToken),
      refresh_token: a.refreshToken ? seal(a.refreshToken) : null,
      expires_at: a.expiresAt?.toISOString() ?? null,
      extra: a.extra ?? {},
    });
    if (e2) throw new Error(e2.message);
    await record({ workspaceId, action: "channel.connected", target: { type: "channel", id: ch.id as string, label: auditLabel(network, a.name) }, meta: { network, ...(known.has(a.accountId) ? { reconnected: true } : {}) } });
  }
  // A partner brand's partner hears about it (channel.connected), reconnected ones too.
  await partnerChannelEvent("channel.connected", connected);
  return connected;
}

export async function readSecret(channelId: string): Promise<Secret> {
  const { data, error } = await adminClient().from("channel_secrets").select("access_token, refresh_token, expires_at, extra").eq("channel_id", channelId).maybeSingle();
  if (error) throw new Error(error.message);
  // No sign-in stored for this channel: the person has to connect it again.
  if (!data) throw new AuthError("Reconnect this channel");
  return {
    accessToken: open(data.access_token),
    refreshToken: data.refresh_token ? open(data.refresh_token) : null,
    expiresAt: data.expires_at ? new Date(data.expires_at) : null,
    extra: (data.extra ?? {}) as Record<string, unknown>,
  };
}

export async function writeSecret(channelId: string, s: { accessToken: string; refreshToken?: string | null; expiresAt?: Date | null }) {
  const { error } = await adminClient()
    .from("channel_secrets")
    .update({ access_token: seal(s.accessToken), refresh_token: s.refreshToken ? seal(s.refreshToken) : null, expires_at: s.expiresAt?.toISOString() ?? null })
    .eq("channel_id", channelId);
  if (error) throw new Error(error.message);
}
