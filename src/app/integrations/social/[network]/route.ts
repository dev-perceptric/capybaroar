import { NextResponse, type NextRequest } from "next/server";
import { adminClient } from "@/lib/supabase/server";
import { must } from "@/lib/must";
import { providerOf } from "@/lib/providers";
import { appUrl, saveAccounts } from "@/lib/channels";
import { exchangeSignIn } from "@/lib/oauthStart";
import { userClient } from "@/lib/supabase/server";
import { PHONE_CONNECTED, STATE_COOKIE, STATE_PATH, callbackProblem, isPhoneState, linkCallbackProblem, networkError } from "@/lib/oauthState";
import { seal } from "@/lib/crypto";
import { linkSession } from "@/lib/partner";
import { CONNECT_COOKIE, readConnectCookie } from "@/lib/partnerRules";
import type { NetworkId } from "@/lib/networks";
import { connectStore, partnerFinish } from "@/lib/partnerConnect";
import { partnerCallback } from "@/lib/partnerConnectRules";

const ROW = "workspace_id, brand_id, user_id, verifier, input, created_at";
type Row = { workspace_id: string; brand_id: string | null; user_id: string; verifier: string | null; input: Record<string, string> | null; created_at: string };

// The network sends people back here after they approve. The state ties it to the workspace that asked. A sign-in
// started from a connect link (a partner's customer, no account) finishes here too, back to the link's page. A
// partner's white-label sign-in (partnerConnectRules.ts) finishes first, back to the partner's own page.
export async function GET(request: NextRequest, { params }: { params: Promise<{ network: string }> }) {
  const { network } = await params;
  const q = request.nextUrl.searchParams;
  const oauth = providerOf(network)?.oauth;
  const codeParam = oauth?.codeFrom?.(q) ?? q.get("code");
  const partner = await partnerCallback(connectStore, { network, state: q.get("state"), code: codeParam, error: q.get("error") }, partnerFinish).catch((e: unknown) => {
    console.error("[partner-connect] callback:", e instanceof Error ? e.message : e);
    return null;
  });
  if (partner) {
    const res = NextResponse.redirect(partner, 302);
    res.headers.set("cache-control", "no-store");
    res.headers.set("referrer-policy", "no-referrer");
    return res;
  }
  const backTo = (page: string) => (error?: string) => {
    const res = NextResponse.redirect(`${appUrl()}${page}${error ? `?error=${encodeURIComponent(error)}` : `?connected=${network}`}`);
    res.cookies.set(STATE_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: STATE_PATH, maxAge: 0 });
    return res;
  };
  const code = codeParam;
  const cookieState = request.cookies.get(STATE_COOKIE)?.value ?? null;
  const state = q.get("state") ?? (oauth?.stateless?.() ? cookieState : null);
  const failed = oauth?.problem?.(q) ?? (q.get("error") ? networkError(q.get("error")) : null);

  // Started in our iPhone app, which finishes it itself (src/lib/mobile/connect.ts).
  const phoneState = q.get("state");
  if (isPhoneState(phoneState)) {
    const answer: Record<string, string> = failed ? { error: failed } : code ? { code: seal(code, `phone:${phoneState}`) } : { error: "Sign-in didn't finish" };
    return new NextResponse(null, { status: 302, headers: { location: `${PHONE_CONNECTED}?${new URLSearchParams({ state: phoneState, ...answer })}`, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  }
  const db = adminClient();

  // A connect link in this browser that started this sign-in.
  const linkCookie = readConnectCookie(request.cookies.get(CONNECT_COOKIE)?.value);
  const session = linkCookie && state ? await linkSession(linkCookie) : null;
  if (session && "link" in session) {
    const link = session.link;
    const { data: started } = must(await db.from("oauth_states").select("created_at").eq("state", state!).eq("network", network).eq("connect_link_id", link.id).maybeSingle());
    if (started) {
      const back = backTo("/connect");
      if (failed) return back(failed);
      if (!code) return back("Sign-in didn't finish");
      // Checked before the state is used up.
      const early = linkCallbackProblem({ state: state!, cookieState, createdAt: started.created_at as string });
      if (early) return back(early);
      const { data: row } = must(await db.from("oauth_states").delete().eq("state", state!).eq("connect_link_id", link.id).select(ROW).maybeSingle());
      if (!row) return back("Sign-in expired, try again");
      return finish(row as Row, state!, code, link.brand_id, back, true);
    }
  }

  const back = backTo("/channels");
  if (failed) return back(failed);
  if (!state || !code) return back("Sign-in didn't finish");
  const { data: claims } = await (await userClient()).auth.getClaims();
  const sessionUserId = (claims?.claims?.sub as string | undefined) ?? null;
  // Only the person who started it, in the browser that started it, can finish it. Checked before the state is used up.
  if (!sessionUserId || cookieState !== state) return back(callbackProblem({ state, cookieState, rowUserId: null, sessionUserId, createdAt: new Date() }) ?? "Sign-in didn't finish");
  const { data: row } = must(await db.from("oauth_states").delete().eq("state", state).eq("network", network).eq("user_id", sessionUserId).is("connect_link_id", null).select(ROW).maybeSingle());
  if (!row) return back("Sign-in expired, try again");
  const problem = callbackProblem({ state, cookieState, rowUserId: row.user_id as string | null, sessionUserId, createdAt: row.created_at as string });
  if (problem) return back(problem);
  return finish(row as Row, state, code, (row.brand_id as string | null) ?? null, back, false);

  async function finish(row: Row, st: string, c: string, brandId: string | null, done: (error?: string) => NextResponse, fromLink: boolean) {
    const p = providerOf(network);
    if (!p?.oauth) return done("This network isn't set up");
    try {
      const accounts = await exchangeSignIn({ oauth: p.oauth, network, state: st, code: c, row });
      if (fromLink && accounts.length) {
        // A connect link only adds to its own brand: an account already in another brand of the workspace stays there.
        const { data: taken } = must(await db.from("channels").select("brand_id").eq("workspace_id", row.workspace_id).eq("network", network).in("account_id", accounts.map((a) => a.accountId)));
        if ((taken ?? []).some((t) => t.brand_id !== brandId)) return done("This account is already connected somewhere else");
      }
      await saveAccounts(row.workspace_id, network as NetworkId, accounts, brandId);
    } catch (e) {
      return done(e instanceof Error ? e.message : String(e));
    }
    return done();
  }
}
