import { Tabs } from "expo-router";
import { useInbox, useMe } from "@/lib/api";
import { TabBar } from "@/ui/TabBar";
import { useColors } from "@/ui/theme";

export default function TabLayout() {
  const c = useColors();
  const me = useMe().data;
  const team = !!me && me.role !== "client";
  const open = useInbox(team).data?.open_count ?? 0;
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }} tabBar={(p) => <TabBar {...p} team={team} open={open} />}>
      <Tabs.Screen name="index" options={{ title: "Today" }} />
      <Tabs.Screen name="calendar" options={{ title: "Calendar" }} />
      <Tabs.Screen name="inbox" options={{ title: "Inbox", href: team ? undefined : null }} />
      <Tabs.Screen name="more" options={{ title: "More" }} />
    </Tabs>
  );
}
