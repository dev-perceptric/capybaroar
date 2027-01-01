import "server-only";
import { randomBytes } from "node:crypto";
import type { NextResponse } from "next/server";
import { adminClient } from "./supabase/server";
import { redirectFor } from "./channels";
import { open, seal } from "./crypto";
import { PHONE_STATE, STATE_COOKIE, STATE_PATH, STATE_TTL_MS } from "./oauthState";
import type { Account, Provider } from "./providers/types";

// Starting and finishing a network's sign-in, shared by the Channels page (a signed-in member), connect links (a
// partner's customer, no account) and the iPhone app. All return to src/app/integrations/social/[network]; the phone's
// is finished by the app itself (src/lib/mobile/connect.ts).

type OAuth = NonNullable<Provider["oauth"]>;

/**
 * Remember who asked (and what they typed, like a Mastodon server) and return the network's sign-in address. The
 * values kept until the callback (a Mastodon app's client secret) are sealed, bound to the state.
 */
export async function beginSignIn(o: { oauth: OAuth; network: string; workspaceId: string; brandId: string | null; userId: string; connectLinkId?: string | null; phone?: boolean; input: Record<string, string> }): Promise<{ url: string; state: string }> {
  const input = { ...o.input };
  const state = (o.phone ? PHONE_STATE : "") + randomBytes(24).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const r = await o.oauth.authUrl({ state, verifier, redirect: redirectFor(o.network), input, owner: o.workspaceId });
  let url: string;
  if (typeof r === "string") url = r;
  else {
    url = r.url;
    Object.assign(input, r.keep);
  }
  const { error } = await adminClient()
    .from("oauth_states")
    .insert({ state, workspace_id: o.workspaceId, brand_id: o.brandId, user_id: o.userId, network: o.network, verifier, input: { sealed: seal(JSON.stringify(input), `oauth:${state}`) }, ...(o.connectLinkId ? { connect_link_id: o.connectLinkId } : {}) });
  if (error) throw new Error(error.message);
  return { url, state };
}

/** Trade the network's code for the accounts behind it. `row` is the sign-in's row in oauth_states, already used up. */
export function exchangeSignIn(o: { oauth: OAuth; network: string; state: string; code: string; row: { verifier: string | null; input: Record<string, string> | null } }): Promise<Account[]> {
  // Sealed by beginSignIn; rows from before sealing hold the values as they are.
  const kept = o.row.input ?? {};
  const input = typeof kept.sealed === "string" ? (JSON.parse(open(kept.sealed, `oauth:${o.state}`)) as Record<string, string>) : kept;
  return o.oauth.exchange({ code: o.code, verifier: o.row.verifier ?? "", redirect: redirectFor(o.network), input });
}

/** The callback checks this browser started it: a sign-in link sent to someone else can't finish in their browser. */
export function setStateCookie(res: NextResponse, state: string) {
  res.cookies.set(STATE_COOKIE, state, { httpOnly: true, secure: true, sameSite: "lax", path: STATE_PATH, maxAge: STATE_TTL_MS / 1000 });
  return res;
}
