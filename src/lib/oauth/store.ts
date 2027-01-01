import "server-only";
import { randomUUID } from "node:crypto";
import { adminClient } from "../supabase/server";
import { must } from "../must";
import { setTenant } from "../supabase/tenant";
import { hashToken } from "../crypto";
import { ApiError } from "../api/input";
import type { ApiCtx } from "../api/types";
import { record } from "../auditActor";
import { authenticatorSince } from "../mfa";
import { phoneNeedsCode } from "../mfaRules";
import type { Role } from "../session";
import { ACCESS_SECONDS, CODE_MINUTES, REFRESH_DAYS, isAccessToken, isPhoneClient, scopeOf, newAccessToken, newClientId, newCode, newRefreshToken, pkceOk, redirectMatches } from "./rules";

// OAuth for the MCP server, the stored half (026_oauth.sql). Every code and token is kept only as a hash.

/** An error the token endpoint sends back as { error, error_description } (RFC 6749). */
export class OAuthError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

const busy = () => new OAuthError("temporarily_unavailable", "Try again in a moment", 503);

export async function registerClient(name: string, redirectUris: string[]): Promise<{ id: string; createdAt: number }> {
  const id = newClientId();
  const { error } = await adminClient().from("oauth_clients").insert({ id, name, redirect_uris: redirectUris });
  if (error) throw busy();
  return { id, createdAt: Math.floor(Date.now() / 1000) };
}

export async function getClient(id: string): Promise<{ id: string; name: string; redirectUris: string[] } | null> {
  if (!/^cbc_[A-Za-z0-9_-]{10,40}$/.test(id)) return null;
  const { data } = must(await adminClient().from("oauth_clients").select("id, name, redirect_uris").eq("id", id).maybeSingle());
  return data ? { id: data.id as string, name: data.name as string, redirectUris: data.redirect_uris as string[] } : null;
}

/** The workspaces this person may connect an app to: every one they're in. As a client, only to our iPhone app. */
export async function connectableWorkspaces(userId: string, clientId: string): Promise<{ id: string; name: string; requiresMfa: boolean }[]> {
  let q = adminClient().from("members").select("workspace_id, role, workspaces(name, require_mfa)").eq("user_id", userId);
  if (!isPhoneClient(clientId)) q = q.neq("role", "client");
  const { data } = must(await q.order("created_at"));
  return ((data ?? []) as unknown as { workspace_id: string; workspaces: { name: string; require_mfa: boolean | null } }[]).map((r) => ({ id: r.workspace_id, name: r.workspaces.name, requiresMfa: Boolean(r.workspaces.require_mfa) }));
}

export async function createCode(a: { clientId: string; workspaceId: string; userId: string; redirectUri: string; challenge: string; resource: string | null }): Promise<string> {
  const code = newCode();
  const { error } = await adminClient()
    .from("oauth_codes")
    .insert({ hash: hashToken(code), client_id: a.clientId, workspace_id: a.workspaceId, user_id: a.userId, redirect_uri: a.redirectUri, challenge: a.challenge, resource: a.resource, expires_at: new Date(Date.now() + CODE_MINUTES * 60000).toISOString() });
  if (error) throw new Error("Couldn't finish connecting. Try again.");
  return code;
}

type Pair = { access_token: string; token_type: "Bearer"; expires_in: number; refresh_token: string; scope: string };

async function issue(grantId: string, clientId: string): Promise<Pair> {
  const access = newAccessToken();
  const refresh = newRefreshToken();
  const now = Date.now();
  const { error } = await adminClient()
    .from("oauth_tokens")
    .insert({ grant_id: grantId, access_hash: hashToken(access), refresh_hash: hashToken(refresh), access_expires_at: new Date(now + ACCESS_SECONDS * 1000).toISOString(), refresh_expires_at: new Date(now + REFRESH_DAYS * 86400000).toISOString() });
  if (error) throw busy();
  return { access_token: access, token_type: "Bearer", expires_in: ACCESS_SECONDS, refresh_token: refresh, scope: scopeOf(clientId) };
}

/** authorization_code: one use, unexpired, same app, same redirect address, and the PKCE verifier matches. */
export async function exchangeCode(f: Record<string, string>): Promise<Pair> {
  if (!f.code || !f.client_id || !f.redirect_uri) throw new OAuthError("invalid_request", "Send code, client_id, redirect_uri and code_verifier");
  const db = adminClient();
  const hash = hashToken(f.code);
  // Marks the code used in the same statement that finds it, so two requests can't both redeem it. The grant's id is
  // written with it, so a second use can revoke what the first one got.
  const grantId = randomUUID();
  const { data: c, error } = await db
    .from("oauth_codes")
    .update({ used_at: new Date().toISOString(), grant_id: grantId })
    .eq("hash", hash)
    .is("used_at", null)
    .gt("expires_at", new Date().toISOString())
    .select("client_id, workspace_id, user_id, redirect_uri, challenge")
    .maybeSingle();
  if (error) throw busy();
  if (!c) {
    await revokeReused(hash);
    throw new OAuthError("invalid_grant", "The code is wrong, used or expired");
  }
  if (c.client_id !== f.client_id) throw new OAuthError("invalid_grant", "The code was issued to another app");
  if (!redirectMatches([c.redirect_uri as string], f.redirect_uri)) throw new OAuthError("invalid_grant", "The redirect_uri doesn't match the one used to sign in");
  if (!pkceOk(f.code_verifier, c.challenge as string)) throw new OAuthError("invalid_grant", "The code_verifier doesn't match the code_challenge");
  const { error: e2 } = await db.from("oauth_grants").insert({ id: grantId, client_id: c.client_id, workspace_id: c.workspace_id, user_id: c.user_id });
  // A second use of the code got here first and wrote the grant as revoked.
  if (e2?.code === "23505") throw new OAuthError("invalid_grant", "The code is wrong, used or expired");
  if (e2) throw busy();
  const pair = await issue(grantId, c.client_id as string);
  // The token request comes from the app's server, so there's no browser IP to keep.
  await record(
    { workspaceId: c.workspace_id as string, action: "app.connected", target: { type: "app", id: grantId, label: (await getClient(c.client_id as string).catch(() => null))?.name ?? null } },
    { id: c.user_id as string, kind: "user", label: null, ip: null },
  );
  return pair;
}

/** A used code tried again means it leaked (RFC 6749 4.1.2): revoke the grant its first use made. When the first use
 * hasn't written that grant yet, it's written here already revoked, and the first use then fails. Never throws. */
async function revokeReused(hash: string) {
  try {
    const db = adminClient();
    const { data: k } = must(await db.from("oauth_codes").select("client_id, workspace_id, user_id, grant_id").eq("hash", hash).not("used_at", "is", null).maybeSingle());
    if (!k?.grant_id) return;
    must(await db
      .from("oauth_grants")
      .upsert({ id: k.grant_id, client_id: k.client_id, workspace_id: k.workspace_id, user_id: k.user_id, revoked_at: new Date().toISOString() }, { onConflict: "id" }));
  } catch (e) {
    console.error("oauth code reuse:", e instanceof Error ? e.message : e);
  }
}

/** refresh_token: works once. A second use of the same refresh token revokes the whole grant. */
export async function refreshTokens(f: Record<string, string>): Promise<Pair> {
  if (!f.refresh_token) throw new OAuthError("invalid_request", "Send refresh_token");
  const db = adminClient();
  const hash = hashToken(f.refresh_token);
  const { data: t, error } = await db.from("oauth_tokens").update({ rotated_at: new Date().toISOString() }).eq("refresh_hash", hash).is("rotated_at", null).select("grant_id, refresh_expires_at").maybeSingle();
  if (error) throw busy();
  if (!t) {
    const { data: old } = must(await db.from("oauth_tokens").select("grant_id").eq("refresh_hash", hash).maybeSingle());
    if (old) must(await db.from("oauth_grants").update({ revoked_at: new Date().toISOString() }).eq("id", old.grant_id).is("revoked_at", null));
    throw new OAuthError("invalid_grant", "The refresh token is wrong or was already used");
  }
  if (new Date(t.refresh_expires_at as string).getTime() < Date.now()) throw new OAuthError("invalid_grant", "The refresh token expired. Connect again.");
  const { data: g } = must(await db.from("oauth_grants").select("id, client_id, revoked_at").eq("id", t.grant_id).maybeSingle());
  if (!g || g.revoked_at) throw new OAuthError("invalid_grant", "This connection was removed. Connect again.");
  if (f.client_id && f.client_id !== g.client_id) throw new OAuthError("invalid_grant", "The refresh token was issued to another app");
  return issue(g.id as string, g.client_id as string);
}

/** RFC 7009: revoking an access or refresh token ends its grant. Unknown tokens are fine (always 200). */
export async function revokeToken(token: string) {
  if (!token) return;
  const db = adminClient();
  const h = hashToken(token);
  const { data } = must(await db.from("oauth_tokens").select("grant_id").or(`access_hash.eq.${h},refresh_hash.eq.${h}`).maybeSingle());
  if (!data) return;
  const { data: g } = must(await db.from("oauth_grants").update({ revoked_at: new Date().toISOString() }).eq("id", data.grant_id).is("revoked_at", null).select("workspace_id, user_id, oauth_clients(name)"));
  // The app asked to be disconnected itself.
  for (const r of g ?? [])
    await record(
      { workspaceId: r.workspace_id as string, action: "app.disconnected", target: { type: "app", id: data.grant_id as string, label: (r.oauth_clients as unknown as { name: string } | null)?.name ?? null } },
      { id: r.user_id as string, kind: "app", label: null, ip: null },
    );
}

const unauthorized = (message: string) => new ApiError(401, "unauthorized", message);

/** Who an access token belongs to. role can be "client"; phone: signed in with our iPhone app. */
export type TokenCtx = Omit<ApiCtx, "role" | "via"> & { role: Role; grantId: string; phone: boolean };

/** The workspace and person behind an access token, checked like an API key: still a member, current role and brands. */
export async function tokenCtx(token: string): Promise<TokenCtx> {
  if (!isAccessToken(token)) throw unauthorized("Connect again");
  const db = adminClient();
  const { data: t, error } = await db.from("oauth_tokens").select("grant_id, access_expires_at, oauth_grants(client_id, workspace_id, user_id, created_at, revoked_at, last_used_at)").eq("access_hash", hashToken(token)).maybeSingle();
  if (error) throw new ApiError(503, "unavailable", "Couldn't check the sign-in just now. Try again in a moment.");
  const g = t?.oauth_grants as unknown as { client_id: string; workspace_id: string; user_id: string; created_at: string; revoked_at: string | null; last_used_at: string | null } | null;
  if (!t || !g || g.revoked_at) throw unauthorized("This connection was removed. Connect again.");
  if (new Date(t.access_expires_at as string).getTime() < Date.now()) throw unauthorized("The access token expired");
  const { data: m, error: e2 } = await db.from("members").select("role, brand_ids, workspaces(name, timezone, require_mfa)").eq("workspace_id", g.workspace_id).eq("user_id", g.user_id).maybeSingle();
  if (e2) throw new ApiError(503, "unavailable", "Couldn't check the sign-in just now. Try again in a moment.");
  if (!m) throw unauthorized("You're no longer in this workspace");
  const role = m.role as Role;
  const ws = m.workspaces as unknown as { name: string; timezone: string; require_mfa: boolean | null };
  // The phone is a person's own session, so a workspace's two-factor rule holds there as it does on the web.
  if (isPhoneClient(g.client_id) && ws.require_mfa) {
    const since = await authenticatorSince(g.user_id).catch(() => {
      throw new ApiError(503, "unavailable", "Couldn't check the sign-in just now. Try again in a moment.");
    });
    if (phoneNeedsCode(g.created_at, since)) throw unauthorized(`${ws.name} requires two-factor sign-in. Sign in again.`);
  }
  if (!g.last_used_at || Date.now() - new Date(g.last_used_at).getTime() > 60000) {
    void db.from("oauth_grants").update({ last_used_at: new Date().toISOString() }).eq("id", t.grant_id).then(() => undefined, () => undefined);
  }
  setTenant(g.workspace_id);
  return {
    keyId: `oauth:${t.grant_id}`,
    workspaceId: g.workspace_id,
    workspaceName: ws.name,
    timezone: ws.timezone,
    userId: g.user_id,
    role,
    brandIds: role === "owner" || role === "admin" ? null : ((m.brand_ids as string[] | null) ?? null),
    grantId: t.grant_id as string,
    phone: isPhoneClient(g.client_id),
  };
}

/** The same for the API and the MCP server, which clients can't use. */
export async function oauthCtx(token: string): Promise<ApiCtx> {
  const t = await tokenCtx(token);
  if (t.role === "client") throw new ApiError(403, "forbidden", "Clients can't use the API or the MCP server");
  return { ...t, role: t.role, via: t.phone ? "phone" : "oauth" };
}

export type ConnectedApp = { id: string; name: string; created_at: string; last_used_at: string | null; user_id: string };

/** Apps connected to this workspace with OAuth and not revoked, for Settings. */
export async function listConnectedApps(workspaceId: string): Promise<ConnectedApp[]> {
  const { data, error } = await adminClient().from("oauth_grants").select("id, created_at, last_used_at, user_id, oauth_clients(name)").eq("workspace_id", workspaceId).is("revoked_at", null).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as (Omit<ConnectedApp, "name"> & { oauth_clients: { name: string } })[]).map((r) => ({ id: r.id, name: r.oauth_clients?.name ?? "MCP app", created_at: r.created_at, last_used_at: r.last_used_at, user_id: r.user_id }));
}

export async function revokeConnectedApp(workspaceId: string, id: string) {
  const { data, error } = await adminClient().from("oauth_grants").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("workspace_id", workspaceId).is("revoked_at", null).select("oauth_clients(name)");
  if (error) throw new Error(error.message);
  for (const r of data ?? []) await record({ workspaceId, action: "app.disconnected", target: { type: "app", id, label: (r.oauth_clients as unknown as { name: string } | null)?.name ?? null } });
}
