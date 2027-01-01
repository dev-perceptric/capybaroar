import * as Haptics from "expo-haptics";
import { useRouter, type Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { ReduceMotion, ZoomIn } from "react-native-reanimated";
import { Icon, type IconName } from "./icons";
import { Pixels } from "./pixels";
import { lift, radius, space, useColors } from "./theme";
import { Press, T } from "./ui";

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
const ICONS: Record<string, { icon: IconName; label: string }> = { index: { icon: "home", label: "Today" }, calendar: { icon: "calendar", label: "Calendar" }, inbox: { icon: "inbox", label: "Inbox" }, more: { icon: "more", label: "More" } };

/** The floating bar: yellow marks the open tab, and the team's New post button sits in the middle. */
export function TabBar({ state, emitter, navigateToTab, team, open }: Props & { team: boolean; open: number }) {
  const c = useColors();
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const tabs = state.routes.filter((r) => ICONS[r.name] && (team || r.name !== "inbox"));
  const tab = (r: (typeof tabs)[number]) => {
    const on = state.routes[state.index]?.key === r.key;
    const { icon, label } = ICONS[r.name]!;
    const n = r.name === "inbox" ? open : 0;
    const go = () => {
      const e = emitter.emit({ type: "tabPress", target: r.key, canPreventDefault: true });
      if (!on && !e.defaultPrevented) navigateToTab(r.key);
    };
    return (
      <Press key={r.key} role="tab" selected={on} label={n ? `${label}, ${n} new` : label} onPress={go} style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 2, minHeight: 60 }}>
        <View style={{ width: 50, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" }}>
          {on ? <Animated.View entering={ZoomIn.duration(150).reduceMotion(ReduceMotion.System)} style={{ position: "absolute", width: 50, height: 30, borderRadius: 15, overflow: "hidden" }}><Pixels /></Animated.View> : null}
          <View><Icon name={icon} size={22} color={on ? c.onSignal : c.gray} /></View>
          {n ? <View style={{ position: "absolute", top: -4, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, alignItems: "center", justifyContent: "center", backgroundColor: c.ink }}><T kind="mono" color="onInk" maxFontSizeMultiplier={1} style={{ fontSize: 11, lineHeight: 15 }}>{n > 99 ? "99+" : n}</T></View> : null}
        </View>
        <T kind="small" color={on ? "ink" : "gray"} maxFontSizeMultiplier={1.2} style={{ fontSize: 11, lineHeight: 15 }}>{label}</T>
      </Press>
    );
  };
  const half = Math.ceil(tabs.length / 2);
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: space.lg, paddingBottom: Math.max(inset.bottom, space.md) }}>
      <View accessibilityRole="tablist" style={[{ flexDirection: "row", alignItems: "center", minHeight: 68, paddingHorizontal: space.xs, borderRadius: radius.pill, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }, lift, { boxShadow: "0 8px 24px rgba(19, 15, 12, 0.14)" }]}>
        {tabs.slice(0, team ? half : undefined).map(tab)}
        {team ? (
          <Press label="New post" onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); router.push("/new"); }} style={{ width: 52, height: 52, marginHorizontal: space.xs, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: c.ink }}>
            <Icon name="plus" color={c.onInk} />
          </Press>
        ) : null}
        {team ? tabs.slice(half).map(tab) : null}
      </View>
    </View>
  );
}
