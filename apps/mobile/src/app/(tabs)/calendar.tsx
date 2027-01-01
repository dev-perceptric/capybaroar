import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { say, useMe, usePosts } from "@/lib/api";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { addDays, addMonths, clock, count, dayKey, dayTitle, inBrand, monthGrid, monthName, shortDay, weekday, weekOf, when } from "@/lib/rules";
import type { Post } from "@/lib/types";
import { Head, useBrand } from "@/ui/BrandHead";
import { Logo } from "@/ui/icons";
import { Pixels } from "@/ui/pixels";
import { radius, space, TAB_BAR, useColors } from "@/ui/theme";
import { Button, Empty, Group, IconButton, Oops, PostRow, Press, Screen, Section, Segmented, T, Waiting } from "@/ui/ui";

const VIEWS = [{ value: "month" as const, label: "Month" }, { value: "week" as const, label: "Week" }];

/** The month or the week, and the picked day's posts under it. ?failed=1 lists only what didn't go out. */
export default function Calendar() {
  const router = useRouter();
  const c = useColors();
  const { failed } = useLocalSearchParams<{ failed?: string }>();
  const { calendar: view } = usePrefs();
  const month = view === "month";
  const me = useMe();
  const team = !!me.data && me.data.role !== "client";
  const tz = me.data?.workspace.timezone ?? "UTC";
  const now = dayKey(new Date(), tz);
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? now;
  const weeks = month ? monthGrid(day) : [weekOf(day)];
  const first = weeks[0]![0]!;
  const last = weeks.at(-1)![6]!;
  const brand = useBrand()?.id ?? null;
  // A day more on each side, since a day starts at midnight in the workspace's time zone.
  const q = usePosts(`${failed ? addDays(now, -7) : addDays(first, -1)}T00:00:00Z`, `${failed ? addDays(now, 14) : addDays(last, 2)}T00:00:00Z`);
  const posts = q.data;
  const days = useMemo(() => {
    const m = new Map<string, Post[]>();
    for (const p of inBrand(posts ?? [], brand)) {
      if (!p.publish_at) continue;
      const k = dayKey(p.publish_at, tz);
      m.set(k, [...(m.get(k) ?? []), p]);
    }
    return m;
  }, [posts, brand, tz]);
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await q.refetch();
    setPulling(false);
  };
  // Another month opens on today when it's in it, and on its first day when it isn't.
  const move = (n: number) => {
    if (!month) return setPicked(addDays(day, n * 7));
    const to = addMonths(`${day.slice(0, 7)}-01`, n);
    setPicked(to.slice(0, 7) === now.slice(0, 7) ? now : to);
  };
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-20, 20])
    .failOffsetY([-12, 12])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 50) move(e.translationX < 0 ? 1 : -1);
    });

  const list = failed ? inBrand(posts ?? [], brand).filter((p) => p.status === "failed" || p.status === "partial") : (days.get(day) ?? []);
  const row = (p: Post) => <PostRow key={p.id} post={p} tz={tz} state={p.publish_at ? (failed ? when(p.publish_at, tz) : clock(p.publish_at, tz)) : ""} onPress={() => router.push(`/post/${p.id}`)} />;
  // The week view goes on with the rest of its week.
  const later = month ? [] : weeks[0]!.filter((d) => d > day && days.get(d)?.length);
  const what = month ? "month" : "week";

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR + space.huge }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}>
        <Head title={failed ? "Didn’t go out" : monthName(day, now)} />
        {failed ? (
          <Button style={{ alignSelf: "flex-start", marginLeft: space.lg, marginBottom: space.lg }} onPress={() => router.setParams({ failed: undefined })}>Show the calendar</Button>
        ) : (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: space.lg, paddingRight: space.sm, paddingBottom: space.md }}>
              <View style={{ width: 168 }}><Segmented options={VIEWS} value={view} onChange={(v) => setPrefs({ calendar: v })} /></View>
              <View style={{ flex: 1 }} />
              {day === now ? null : <Press onPress={() => setPicked(null)} label="Go to today" style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: space.sm }}><T kind="label">Today</T></Press>}
              <IconButton name="back" label={`The ${what} before`} onPress={() => move(-1)} />
              <IconButton name="next" label={`The ${what} after`} onPress={() => move(1)} />
            </View>
            <GestureDetector gesture={swipe}>
              <View>
                <Group split={false} style={{ padding: space.xs, paddingTop: space.md }}>
                  <View style={{ flexDirection: "row", paddingBottom: space.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {weeks[0]!.map((d) => <T key={d} kind="small" color="gray" maxFontSizeMultiplier={1.3} style={{ flex: 1, textAlign: "center" }}>{weekday(d, "narrow")}</T>)}
                  </View>
                  {weeks.map((w) => (
                    <View key={w[0]} style={{ flexDirection: "row" }}>
                      {w.map((d) => <Day key={d} day={d} posts={days.get(d) ?? []} on={d === day} today={d === now} dim={month && d.slice(0, 7) !== day.slice(0, 7)} onPress={() => setPicked(d)} />)}
                    </View>
                  ))}
                </Group>
              </View>
            </GestureDetector>
          </>
        )}
        {q.isPending ? (
          <Waiting />
        ) : q.isError && !q.data ? (
          <Oops text={say(q.error)} retry={pull} />
        ) : (
          <>
            {failed ? null : <Section>{dayTitle(day, now)}</Section>}
            <Group>
              {list.length ? list.map(row) : (
                <Empty small figure={failed ? "relay" : "rail"} title={failed ? "Everything went out" : "Nothing planned"}>
                  {failed || !team || day < now ? null : <Button onPress={() => router.push({ pathname: "/new", params: { day } })}>Plan a post</Button>}
                </Empty>
              )}
            </Group>
            {failed ? null : later.map((d) => <View key={d}><Section>{dayTitle(d, now)}</Section><Group>{days.get(d)!.map(row)}</Group></View>)}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

/** One day: its number, where its posts go, and a square in the corner when one waits for a yes or didn't go out. */
function Day({ day, posts, on, today, dim, onPress }: { day: string; posts: Post[]; on: boolean; today: boolean; dim: boolean; onPress: () => void }) {
  const c = useColors();
  const networks = [...new Set(posts.flatMap((p) => p.channels.map((x) => x.network)))].filter(Boolean);
  const bad = posts.some((p) => p.status === "failed" || p.status === "partial");
  const waits = posts.some((p) => p.status === "review");
  const more = networks.length - 2;
  const label = [`${weekday(day)}, ${shortDay(day)}`, today ? "today" : "", count(posts.length, "post"), waits ? "one to approve" : "", bad ? "one didn’t go out" : ""].filter(Boolean).join(", ");
  return (
    <Press selected={on} onPress={onPress} label={label} style={{ flex: 1, alignItems: "center", minHeight: 62, paddingTop: 6, gap: 3, borderRadius: radius.md, overflow: "hidden" }}>
      {on ? <Pixels /> : null}
      <T kind={today ? "strong" : "medium"} maxFontSizeMultiplier={1.3} color={on ? "onSignal" : dim ? "gray" : "ink"} style={{ fontSize: 17, lineHeight: 22, textDecorationLine: today && !on ? "underline" : "none" }}>{Number(day.slice(8))}</T>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 2, height: 16, opacity: dim ? 0.5 : 1 }}>
        {networks.slice(0, more > 0 ? 1 : 2).map((n) => <View key={n} style={on ? { backgroundColor: c.card, borderRadius: 4, padding: 1 } : undefined}><Logo network={n} size={on ? 14 : 15} /></View>)}
        {more > 0 ? <T kind="mono" color={on ? "onSignal" : "gray"} maxFontSizeMultiplier={1.1} style={{ fontSize: 11, lineHeight: 14 }}>+{networks.length - 1}</T> : null}
      </View>
      {bad || waits ? <View style={{ position: "absolute", top: 6, right: 6, width: 7, height: 7, backgroundColor: bad ? c.red : on ? c.onSignal : c.signal, borderWidth: bad || on ? 0 : 0.5, borderColor: c.mark }} /> : null}
    </Press>
  );
}
