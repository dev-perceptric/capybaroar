import { RailScript, Sidebar } from "@/components/Sidebar";
import { getBrandCtx } from "@/lib/brands";
import { openCount } from "@/lib/inbox";
import { bellFeed } from "@/lib/notifications";
import { pendingFor } from "@/lib/policies";
import { PolicyNotice } from "@/components/PolicyNotice";
import { PerksProvider } from "@/components/Perks";
import { planView } from "@/lib/billing";
import { canManage } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getBrandCtx();
  // The inbox count streams in after the page: started here, awaited by the sidebar's badge behind a Suspense boundary,
  // so no page waits on it.
  const inbox = ctx.role === "client" ? 0 : openCount(ctx.workspaceId, ctx.scope).catch(() => 0);
  // The bell streams the same way. It reads every brand this person may see, not only the picked one.
  const bell = bellFeed(ctx).then(
    ({ groups, unread }) => ({ groups, unread }),
    () => ({ groups: [], unread: 0 }),
  );
  // Clients never see plans: they're the agency's guests.
  const [policy, plan] = await Promise.all([pendingFor(ctx.userId), ctx.role === "client" ? null : planView(ctx.workspaceId).catch(() => null)]);
  return (
    <PerksProvider plan={plan} canUpgrade={canManage(ctx.role)}>
      <div className="flex h-dvh flex-col overflow-hidden bg-shell md:flex-row">
        <RailScript />
        <Sidebar
          name={ctx.name}
          email={ctx.email}
          workspace={ctx.workspaceName}
          inbox={inbox}
          bell={bell}
          switcher={{ role: ctx.role, brands: ctx.brands, brand: ctx.brand?.id ?? null, workspaces: ctx.workspaces, workspaceId: ctx.workspaceId }}
        />
        {/* The page: one white panel on the gray shell, 8px from its edges. Keyed by brand and workspace, so a switch
            starts every page fresh instead of keeping the last brand's lists. */}
        {policy.pending.length ? <PolicyNotice pending={policy.pending} first={policy.first} /> : null}
        <main key={`${ctx.workspaceId}:${ctx.brand?.id ?? "all"}`} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-paper md:my-2 md:mr-2 md:rounded-lg md:shadow-card">{children}</main>
      </div>
    </PerksProvider>
  );
}
