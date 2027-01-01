import { redirect } from "next/navigation";
import { PublicCard } from "@/components/PublicCard";
import { Button } from "@/components/ui";
import { getCtx } from "@/lib/session";
import { appUrl } from "@/lib/channels";
import { backTo, cleanAuthorize, isPhoneClient, mcpUrlOf } from "@/lib/oauth/rules";
import { connectableWorkspaces, getClient } from "@/lib/oauth/store";
import { decide } from "./actions";

export const dynamic = "force-dynamic";

const FIELDS = ["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "state", "resource"] as const;

// The OAuth sign-in page: an app (Claude, an MCP client) asks to use Capybaroar, and the person picks the workspace
// it may act in. Signed-out visitors are sent to /login and come back here (src/proxy.ts).
export default async function Authorize({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const client = await getClient(q.client_id ?? "");
  const c = cleanAuthorize(q, client?.redirectUris ?? null, mcpUrlOf(appUrl()));
  if (!c.ok) {
    if (c.redirect) redirect(backTo(q.redirect_uri!, { error: c.error, error_description: c.description, state: q.state ?? "" }));
    return <PublicCard title="Can’t connect this app" line={c.description} />;
  }
  const ctx = await getCtx();
  const workspaces = await connectableWorkspaces(ctx.userId, c.ask.clientId);
  const host = new URL(c.ask.redirectUri).host;
  const phone = isPhoneClient(c.ask.clientId);
  // `pick`: back from setting up two-factor sign-in for the workspace they chose.
  const picked = (workspaces.find((w) => w.id === q.pick) ?? workspaces.find((w) => w.id === ctx.workspaceId))?.id ?? workspaces[0]?.id;
  return (
    <PublicCard wide title={phone ? "Sign in on your iPhone" : `${client!.name} wants to use Capybaroar`} line={phone ? `Signed in as ${ctx.email}.` : `Signed in as ${ctx.email}. It will send you back to ${host}.`}>
      <form action={decide} className="mt-6 flex flex-col gap-4">
        {FIELDS.map((k) => (q[k] ? <input key={k} type="hidden" name={k} value={q[k]} /> : null))}
        {workspaces.length ? (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-[13px] font-medium text-body">Workspace</legend>
            {workspaces.map((w) => (
              <label key={w.id} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-[14px] shadow-rest has-checked:bg-signal-pale has-checked:shadow-picked has-focus-visible:shadow-focus">
                <input type="radio" name="workspace" value={w.id} defaultChecked={w.id === picked} className="size-4 shrink-0 accent-signal focus-visible:outline-none" />
                <span className="min-w-0 wrap-anywhere">{w.name}</span>
              </label>
            ))}
          </fieldset>
        ) : (
          <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-[14px] text-danger">
            Connecting an app takes a member role in a workspace. Clients can&rsquo;t connect apps.
          </p>
        )}
        {phone ? null : (
          <div className="rounded-md bg-shell-deep px-3.5 py-3 text-[13px] text-body">
            It can see your channels, posts, media and results, and create, change, schedule and delete posts in this workspace, with your role and brands. You can remove it any time in Settings, API and MCP.
          </div>
        )}
        <div className="flex gap-2">
          <Button type="submit" name="decision" value="cancel" variant="ghost" className="flex-1 max-sm:h-11">
            Cancel
          </Button>
          <Button type="submit" name="decision" value="allow" disabled={!workspaces.length} className="flex-1 max-sm:h-11">
            {phone ? "Sign in" : "Allow"}
          </Button>
        </div>
      </form>
    </PublicCard>
  );
}
