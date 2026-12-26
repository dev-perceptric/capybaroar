import { redirect } from "next/navigation";
import { AutomationsView } from "@/components/AutomationsView";
import { getBrandCtx, homeBrand } from "@/lib/brands";
import { listChannels } from "@/lib/channels";
import { listAutomations, metaMessages } from "@/lib/automations";

export default async function AutomationsPage() {
  const b = await getBrandCtx();
  if (b.role === "client") redirect("/calendar");
  const [automations, channels] = await Promise.all([listAutomations(b.workspaceId, b.scope), listChannels(b.workspaceId, b.scope)]);
  return (
    <AutomationsView
      automations={automations}
      channels={channels.map((c) => ({ id: c.id, name: c.name, network: c.network, brand_id: c.brand_id }))}
      brands={b.brands.filter((x) => !b.scope || b.scope.includes(x.id)).map((x) => ({ id: x.id, name: x.name }))}
      brandId={homeBrand(b)}
      metaMessages={metaMessages()}
    />
  );
}
