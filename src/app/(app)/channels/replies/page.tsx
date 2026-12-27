import { redirect } from "next/navigation";
import { Plug } from "lucide-react";
import { Page } from "@/components/ui";
import { ChannelTabs } from "@/components/ChannelTabs";
import { AutoRepliesView } from "@/components/AutoRepliesView";
import { getBrandCtx } from "@/lib/brands";
import { listChannels } from "@/lib/channels";
import { listAutoReplies } from "@/lib/autoReply";
import { mayAutoReply } from "@/lib/autoReplyRules";

export default async function AutoRepliesPage() {
  const b = await getBrandCtx();
  if (b.role === "client") redirect("/calendar");
  const channels = (await listChannels(b.workspaceId, b.scope)).filter((c) => mayAutoReply(c.network));
  const list = await listAutoReplies(b.workspaceId, channels.map((c) => c.id));
  return (
    <Page icon={<Plug />} title="Channels" tabs={<ChannelTabs />}>
      <AutoRepliesView list={list} channels={channels} />
    </Page>
  );
}
