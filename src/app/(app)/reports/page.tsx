import { FileText } from "lucide-react";
import { Page } from "@/components/ui";
import { LockedTool } from "@/components/Perks";
import { ReportsView } from "@/components/ReportsView";
import { canManage, teamCtx } from "@/lib/session";
import { getBrandCtx } from "@/lib/brands";
import { PLANS, effectivePlan, getBilling, planView } from "@/lib/billing";
import { listReports } from "@/lib/reports";
import { listMedia } from "@/lib/media";

export default async function ReportsPage() {
  await teamCtx();
  const ctx = await getBrandCtx();
  const plan = PLANS[effectivePlan(await getBilling(ctx.workspaceId))];
  if (!plan.reports) {
    const perk = (await planView(ctx.workspaceId)).ahead.flatMap((p) => p.perks).find((p) => p.key === "reports")!;
    return (
      <Page icon={<FileText />} title="Reports">
        <LockedTool perk={perk} canUpgrade={canManage(ctx.role)} />
      </Page>
    );
  }
  const [reports, media] = await Promise.all([listReports(ctx.workspaceId, ctx.scope), plan.whiteLabel ? listMedia(ctx.workspaceId, { brandIds: ctx.brandIds, userId: ctx.userId }) : []]);
  return (
    <ReportsView
      reports={reports}
      brands={ctx.brands}
      brand={ctx.brand?.id ?? null}
      allBrands={ctx.scope === null}
      whiteLabel={plan.whiteLabel}
      images={media.flatMap((m) => (m.mime.startsWith("image/") && m.tile ? [{ id: m.id, name: m.name, thumb: m.tile }] : []))}
    />
  );
}
