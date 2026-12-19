import { Plug } from "lucide-react";
import { Page } from "@/components/ui";
import { AddChannel, ChannelsView } from "@/components/ChannelsView";
import { ChannelTabs } from "@/components/ChannelTabs";
import { listChannels } from "@/lib/channels";
import { getBrandCtx } from "@/lib/brands";
import { canManage } from "@/lib/session";
import { redirect } from "next/navigation";
import { PROVIDERS, isReady } from "@/lib/providers";
import { OFFERED, type NetworkId } from "@/lib/networks";
import { connectGuide, telegramBot } from "@/lib/connectGuides";
import type { Ask } from "@/components/ChannelsView";

export default async function ChannelsPage({ searchParams }: { searchParams: Promise<{ error?: string; connected?: string; connect?: string }> }) {
  const b = await getBrandCtx();
  if (b.role === "client") redirect("/calendar");
  const channels = await listChannels(b.workspaceId, b.scope);
  const q = await searchParams;
  const ready = OFFERED.filter((n) => isReady(PROVIDERS[n.id])).map((n) => n.id);
  // Every network connects through the same dialog: its steps, then a form (Bluesky, Telegram, Discord), fields before
  // sign-in (Mastodon, WordPress) or just the sign-in. WordPress also keeps its form, as the other way.
  const bot = telegramBot();
  const asks: Record<string, Ask> = Object.fromEntries(
    OFFERED.map((n) => {
      const p = PROVIDERS[n.id];
      const guide = connectGuide(n.id, { bot });
      const ask: Ask = p.oauth ? { kind: "oauth", fields: p.oauth.asks ?? [], guide, ...(p.form ? { alt: p.form.fields } : {}) } : { kind: "form", fields: p.form?.fields ?? [], guide };
      return [n.id, ask];
    }),
  );
  const start = q.connect && ready.includes(q.connect as NetworkId) ? (q.connect as NetworkId) : null;
  return (
    <Page icon={<Plug />} title="Channels" count={channels.length || undefined} tabs={<ChannelTabs />} actions={channels.length ? <AddChannel ready={ready} asks={asks} /> : undefined}>
      <ChannelsView channels={channels} ready={ready} asks={asks} error={q.error ?? null} start={start} brands={canManage(b.role) && b.brands.length > 1 ? b.brands.map((x) => ({ id: x.id, name: x.name })) : []} />
    </Page>
  );
}
