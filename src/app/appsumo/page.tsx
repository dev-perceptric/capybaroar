import type { Metadata } from "next";
import { AppsumoCard, CleanAddress } from "@/components/AppsumoCard";
import { InviteCard } from "@/components/InviteCard";
import { LinkButton } from "@/components/ui";
import { keyOfTicket, licenseNow, licenseOfCode, ticketFor } from "@/lib/appsumo";
import { trackError } from "@/lib/opsdb";
import { LIFETIME } from "@/lib/plans";
import { canManage, getCtx, managedWorkspaces } from "@/lib/session";
import { userClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your AppSumo plan", referrer: "no-referrer", robots: { index: false } };

// Where AppSumo sends a buyer after Activate, with a code that works once. The code becomes a ticket in this page's own
// address, so the license survives a refresh, signing up and an email link opened somewhere else. It always answers
// 200 and never redirects a signed-out visitor: AppSumo checks that.
export default async function AppsumoPage({ searchParams }: { searchParams: Promise<{ code?: string; t?: string }> }) {
  const q = await searchParams;
  let ticket = typeof q.t === "string" ? q.t : null;
  let key = ticket ? keyOfTicket(ticket) : null;
  if (!key && typeof q.code === "string") {
    try {
      key = await licenseOfCode(q.code);
      if (key) ticket = ticketFor(key);
    } catch (e) {
      await trackError(e, "appsumo sign-in");
      return <InviteCard title="We couldn't reach AppSumo" line="Your purchase is safe. Open Capybaroar from your AppSumo products again in a minute." />;
    }
  }
  if (!key || !ticket)
    return (
      <InviteCard title="Activate your plan on AppSumo" line="Open your AppSumo products, find Capybaroar and pick Activate. That brings you back here with your license.">
        <LinkButton href="https://appsumo.com/account/products/">Open AppSumo</LinkButton>
      </InviteCard>
    );
  const license = await licenseNow(key);
  const clean = <CleanAddress ticket={ticket} />;
  const next = encodeURIComponent(`/appsumo?t=${encodeURIComponent(ticket)}`);
  const name = license.tier ? LIFETIME[license.tier].name : "Your AppSumo plan";
  if (license.ended) return <InviteCard title="This license has ended" line="It was refunded or canceled on AppSumo." />;
  const { data } = await (await userClient()).auth.getClaims();
  const email = (data?.claims?.email as string | undefined) ?? null;
  if (!data?.claims?.sub)
    return (
      <InviteCard title={`${name} is yours`} line={license.workspaceId ? "Sign in to open your workspace." : "Create an account to start, or sign in to add it to a workspace you have."}>
        {clean}
        {license.workspaceId ? null : <LinkButton href={`/signup?next=${next}`}>Create an account</LinkButton>}
        <LinkButton href={`/login?next=${next}`} variant={license.workspaceId ? undefined : "ghost"}>
          Sign in
        </LinkButton>
      </InviteCard>
    );
  // Makes the workspace on a first visit, and asks for the second sign-in step when there is one.
  const ctx = await getCtx();
  const mine = await managedWorkspaces(ctx.userId);
  if (license.workspaceId) {
    const own = ctx.workspaces.find((w) => w.id === license.workspaceId);
    return own ? (
      <AppsumoCard title={`${name} is on`} line={own.name} ticket={ticket} done={own.id} />
    ) : (
      <InviteCard title="This license is already in use" line={`It's in a workspace that ${email ?? "this account"} isn't part of. Sign in with the account you used before.`}>
        {clean}
        <LinkButton href="/calendar" variant="ghost">
          Open Capybaroar
        </LinkButton>
      </InviteCard>
    );
  }
  if (!mine.length) return <InviteCard title="Ask an owner to add this plan" line="Only an owner or admin can add a plan to a workspace." />;
  const first = canManage(ctx.role) ? ctx.workspaceId : mine[0].id;
  return <AppsumoCard title={`${name} is yours`} line={`Signed in as ${email}`} ticket={ticket} workspaces={mine} first={first} />;
}
