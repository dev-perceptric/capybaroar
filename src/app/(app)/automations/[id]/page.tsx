import { redirect } from "next/navigation";
import { AutomationEditor } from "@/components/automation/AutomationEditor";
import { getCtx } from "@/lib/session";
import { listChannels } from "@/lib/channels";
import { getAutomation, metaMessages } from "@/lib/automations";

export default async function AutomationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const [{ id }, { tab }, ctx] = await Promise.all([params, searchParams, getCtx()]);
  if (ctx.role === "client") redirect("/calendar");
  const automation = await getAutomation(ctx.workspaceId, id, ctx.brandIds);
  // Deleted, or another workspace's.
  if (!automation) redirect("/automations");
  const channels = await listChannels(ctx.workspaceId, [automation.brand_id]);
  return <AutomationEditor key={automation.id} automation={automation} channels={channels.map((c) => ({ id: c.id, name: c.name, network: c.network, brand_id: c.brand_id }))} metaMessages={metaMessages()} runs={tab === "runs"} />;
}
