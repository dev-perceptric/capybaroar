import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useInbox, useMe } from "@/lib/api";
import { Icon, type IconName } from "@/ui/icons";
import { font, useColors } from "@/ui/theme";

/** The icon, with the yellow mark above the tab that's open. */
const icon = (name: IconName) =>
  function TabIcon({ focused, color }: { focused: boolean; color: unknown }) {
    const c = useColors();
    return (
      <View>
        {focused ? <View style={{ position: "absolute", top: -6, alignSelf: "center", width: 24, height: 4, backgroundColor: c.signal }} /> : null}
        <Icon name={name} color={color as string} />
      </View>
    );
  };

export default function TabLayout() {
  const c = useColors();
  const inset = useSafeAreaInsets();
  const me = useMe().data;
  const team = !!me && me.role !== "client";
  const open = useInbox(team).data?.open_count ?? 0;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.gray,
        tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line, height: 58 + inset.bottom, paddingTop: 5 },
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11, lineHeight: 15 },
        tabBarBadgeStyle: { backgroundColor: c.signal, color: c.onSignal, fontFamily: font.strong, fontSize: 11 },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Today", tabBarIcon: icon("home") }} />
      <Tabs.Screen name="calendar" options={{ title: "Calendar", tabBarIcon: icon("calendar") }} />
      <Tabs.Screen name="inbox" options={{ title: "Inbox", href: team ? undefined : null, tabBarIcon: icon("inbox"), tabBarBadge: open ? (open > 99 ? "99+" : open) : undefined }} />
      <Tabs.Screen name="more" options={{ title: "More", tabBarIcon: icon("more") }} />
    </Tabs>
  );
}
