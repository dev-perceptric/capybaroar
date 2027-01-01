import { NextResponse, type NextRequest } from "next/server";
import { userClient } from "@/lib/supabase/server";
import { safeNext } from "@/proxy";
import { audit } from "@/lib/audit";
import { trustedIp } from "@/lib/clientIp";
import { noteSignIn } from "@/lib/devices";
import { firstWorkspaceId } from "@/lib/mfa";
import { mfaGate, mfaNext, verifiedTotp } from "@/lib/mfaRules";
import { publicUrl } from "@/lib/publicUrl";
import { linkTrouble, troubleUrl } from "@/lib/emailLink";

// Email links and Google sign-in come back here with a code to swap for a session. Someone with an authenticator app
// goes on to /mfa first: the code swap only reaches aal1. A link that can't sign in here (opened in another browser,
// expired) goes to /login, or /reset, with one line on what to do (linkTrouble in src/lib/emailLink.ts).
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const code = q.get("code");
  // `next` brings people back to where they started, like an invite.
  const next = safeNext(q.get("next"));
  // Built on the public address: request.url is the container's own (http://[::]:3000).
  const to = publicUrl(next, request.headers);
  const said = { error: q.get("error"), errorCode: q.get("error_code"), errorDescription: q.get("error_description"), from: q.get("from") };
  const before = linkTrouble(said);
  if (before) return NextResponse.redirect(publicUrl(troubleUrl(before, next), request.headers));
  if (code) {
    const sb = await userClient();
    const { data, error } = await sb.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      const kind = linkTrouble({ ...said, exchange: error?.code ?? error?.name ?? "no_user" }) ?? "failed";
      return NextResponse.redirect(publicUrl(troubleUrl(kind, next), request.headers));
    } else {
      const { data: claims } = await sb.auth.getClaims();
      const c = claims?.claims;
      const gate = mfaGate({ aal: (c?.aal as string | undefined) ?? null, verified: verifiedTotp(data.user.factors).length > 0, required: false, next: mfaNext(next, safeNext) });
      if (gate) return NextResponse.redirect(publicUrl(gate, request.headers));
      const amr = Array.isArray(c?.amr) ? (c.amr as ({ method?: string } | string)[]) : [];
      const method = amr.map((a) => (typeof a === "string" ? a : a.method)).find(Boolean) ?? "link";
      // Google or Apple: the one this person used last.
      const used = [...(data.user.identities ?? [])].filter((i) => i.provider !== "email").sort((a, b) => (b.last_sign_in_at ?? "").localeCompare(a.last_sign_in_at ?? ""))[0]?.provider ?? "google";
      await audit({ workspaceId: await firstWorkspaceId(data.user.id), actorId: data.user.id, actorLabel: data.user.email ?? null, action: "auth.sign_in", meta: { method: method === "oauth" ? used : method }, ip: trustedIp(request.headers) });
      // A password reset link isn't a new sign-in to warn about: the reset itself sends its own email.
      if (!next.startsWith("/reset")) await noteSignIn({ userId: data.user.id, email: data.user.email ?? null, ip: trustedIp(request.headers) });
    }
  }
  return NextResponse.redirect(to);
}
