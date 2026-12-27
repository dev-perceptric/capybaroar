"use client";

import { usePathname, useRouter } from "next/navigation";
import { MessageSquareReply, Plug, Rss } from "lucide-react";
import { TabNav } from "./ui";

const TABS = [
  { value: "/channels", label: "Channels", icon: <Plug /> },
  { value: "/channels/feeds", label: "Feeds", icon: <Rss /> },
  { value: "/channels/replies", label: "Auto-replies", icon: <MessageSquareReply /> },
];

/** The Channels page's tabs, each its own address. */
export function ChannelTabs() {
  const path = usePathname();
  const router = useRouter();
  const value = TABS.find((t) => t.value !== "/channels" && path.startsWith(t.value))?.value ?? "/channels";
  return <TabNav label="Channels" value={value} tabs={TABS} onChange={(v) => router.push(v)} />;
}
