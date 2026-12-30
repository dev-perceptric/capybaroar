import "server-only";
import { open, seal } from "./crypto";
import { adminClient } from "./supabase/server";
import { said } from "./must";
import { assertCanAddChannel, limitsOf, newChannelCount } from "./billing";
import type { NetworkId } from "./networks";
import { AuthError, type Account, type Provider, type Secret } from "./providers/types";
import { record } from "./auditActor";
import { partnerChannelEvent } from "./partnerHooks";
import { auditLabel } from "./appOnly";

/** A connected account: one LinkedIn profile, one Facebook Page, one TikTok account. */
export type Channel = { id: string; network: NetworkId; account_id: string; name: string; username: string | null; avatar: string | null; status: "active" | "reconnect"; brand_id: string | null; text_limit?: number | null };

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export const redirectFor = (network: string) => `${appUrl()}/integrations/social/${network}`;

const COLUMNS = "id, network, account_id, name, username, avatar, status, brand_id, text_limit";

/** The workspace's channels; `scope` keeps only these brands' (null: every channel). */
export async function listChannels(workspaceId: string, scope: string[] | null = null): Promise<Channel[]> {
  if (scope && !scope.length) return [];
  let q = adminClient().from("channels").select(COLUMNS).eq("workspace_id", workspaceId);
  if (scope) q = q.in("brand_id", scope);
  const { data, error } = await q.order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Channel[];
}

type Saved = { id: string; workspace_id: string; brand_id: string | null; network: string; name: string };

/** Save connected accounts into a brand, with their sign-ins, in one step (save_channels in 062): all of them, or none
 *  when they'd pass the plan's limit, also when several people connect at once. Reconnecting the same account updates
 *  it in place and keeps its brand. Returns the channels it saved. */
export async function saveAccounts(workspaceId: string, network: NetworkId, accounts: Account[], brandId: string | null = null): Promise<Saved[]> {
  await assertCanAddChannel(workspaceId, await newChannelCount(workspaceId, network, accounts.map((a) => a.accountId)), network);
  if (!accounts.length) return [];
  const { data, error } = await adminClient().rpc("save_channels", {
    ws: workspaceId,
    net: network,
    brand: brandId,
    cap: (await limitsOf(workspaceId)).channels ?? null,
    accounts: accounts.map((a) => ({
      account_id: a.accountId,
      name: a.name,
      username: a.username ?? null,
      avatar: a.avatar ?? null,
      text_limit: a.textLimit ?? null,
      access_token: seal(a.accessToken),
      refresh_token: a.refreshToken ? seal(a.refreshToken) : null,
      expires_at: a.expiresAt?.toISOString() ?? null,
      extra: a.extra ?? {},
    })),
  });
  if (error) throw said(error);
  const rows = (data ?? []) as { id: string; brand_id: string | null; account_id: string; name: string; was_there: boolean }[];
  const connected = rows.map((r) => ({ id: r.id, workspace_id: workspaceId, brand_id: r.brand_id, network, name: r.name }));
  for (const r of rows) await record({ workspaceId, action: "channel.connected", target: { type: "channel", id: r.id, label: auditLabel(network, r.name) }, meta: { network, ...(r.was_there ? { reconnected: true } : {}) } });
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

const canRefresh = (p: Provider, s: Secret) => !!p.refresh && (p.refreshable ? p.refreshable(s) : Boolean(s.refreshToken));
const refreshing = new Map<string, Promise<Secret>>();

/**
 * A channel's sign-in, refreshed first when it ends within `withinMs`. The only way tokens are refreshed: most
 * networks let a refresh token be used once, so when sending and the Inbox ask together, one refreshes and the other
 * waits for it. If the refresh is refused but another server's newer one is saved by then, that one is used.
 */
export async function freshSecret(channelId: string, p: Provider, withinMs = 5 * 60000): Promise<Secret> {
  const stale = (s: Secret) => canRefresh(p, s) && !!s.expiresAt && s.expiresAt.getTime() < Date.now() + withinMs;
  const now = await readSecret(channelId);
  if (!stale(now)) return now;
  const going = refreshing.get(channelId);
  if (going) return going;
  const work = (async () => {
    const s = await readSecret(channelId);
    if (!stale(s)) return s;
    let next: Awaited<ReturnType<NonNullable<Provider["refresh"]>>>;
    try {
      next = await p.refresh!(s);
    } catch (e) {
      const other = await readSecret(channelId);
      if (other.accessToken !== s.accessToken) return other;
      throw e;
    }
    // The old refresh token is used up: losing the new one means signing in again, so try hard to keep it.
    for (let i = 1; ; i++) {
      try {
        await writeSecret(channelId, next);
        break;
      } catch (e) {
        if (i >= 6) throw e;
        await new Promise((r) => setTimeout(r, 300 * i));
      }
    }
    return { ...s, accessToken: next.accessToken, refreshToken: next.refreshToken ?? null, expiresAt: next.expiresAt ?? null };
  })().finally(() => refreshing.delete(channelId));
  refreshing.set(channelId, work);
  return work;
}
