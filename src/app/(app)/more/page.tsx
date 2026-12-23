import { redirect } from "next/navigation";
import { MoreView } from "@/components/Perks";
import { planView } from "@/lib/billing";
import { canManage, teamCtx } from "@/lib/session";

// What the plans above this one add. The list comes from the layout (PerksProvider); on the top plan there's nothing
// to show, so an old link opens Billing instead.
export default async function MorePage() {
  const ctx = await teamCtx();
  const { ahead } = await planView(ctx.workspaceId);
  if (!ahead.length) redirect(canManage(ctx.role) ? "/settings?tab=billing" : "/calendar");
  return <MoreView />;
}
