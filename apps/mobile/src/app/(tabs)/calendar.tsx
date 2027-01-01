import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { say, useMe, usePosts } from "@/lib/api";
import { addDays, clock, count, dayKey, dayTitle, inBrand, monthName, shortDay, weekday, weekOf, when } from "@/lib/rules";
import type { Post } from "@/lib/types";
import { Head, useBrand } from "@/ui/BrandHead";
import { Pixels } from "@/ui/pixels";
import { radius, space, TAB_BAR, useColors } from "@/ui/theme";
import { Button, Group, IconButton, Oops, PostRow, Press, Screen, Section, T, Waiting , Empty } from "@/ui/ui";

export default function Calendar() {
  const router = useRouter();
  const c = useColors();
  const { failed } = useLocalSearchParams<{ failed?: string }>();
  const me = useMe();
  const tz = me.data?.workspace.timezone ?? "UTC";
  const now = dayKey(new Date(), tz);
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? now;
  const week = weekOf(day);
  const brand = useBrand()?.id ?? null;
  // A day more on each side, since the week starts at midnight in the workspace's time zone.
  const from = failed ? addDays(now, -7) : addDays(week[0]!, -1);
  const q = usePosts(`${from}T00:00:00Z`, `${failed ? addDays(now, 14) : addDays(week[6]!, 2)}T00:00:00Z`);
  const posts = q.data;
  const days = useMemo(() => {
    const m = new Map<string, NonNullable<typeof posts>>();
    for (const p of inBrand(posts ?? [], brand)) if (p.publish_at) m.set(dayKey(p.publish_at, tz), [...(m.get(dayKey(p.publish_at, tz)) ?? []), p]);
    return m;
  }, [posts, brand, tz]);
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await q.refetch();
    setPulling(false);
  };
  const list = failed ? inBrand(q.data ?? [], brand).filter((p) => p.status === "failed" || p.status === "partial") : (days.get(day) ?? []);
  const move = (n: number) => setPicked(addDays(day, n * 7));

  const row = (p: Post) => <PostRow key={p.id} post={p} tz={tz} state={p.publish_at ? (failed ? when(p.publish_at, tz) : clock(p.publish_at, tz)) : ""} onPress={() => router.push(`/post/${p.id}`)} />;
  // The picked day, then the rest of its week.
  const later = week.filter((d) => d > day && days.get(d)?.length);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR + space.huge }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}>
        <Head title={failed ? "Didn’t go out" : monthName(day, now)} />
        {failed ? (
          <Button style={{ alignSelf: "flex-start", marginLeft: space.lg, marginBottom: space.lg }} onPress={() => router.setParams({ failed: undefined })}>Show the calendar</Button>
        ) : (
          <Group split={false} style={{ paddingBottom: space.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: space.lg, paddingRight: space.xs }}>
              <T kind="label" color="gray" style={{ flex: 1 }}>{week.includes(now) ? "This week" : `Week of ${shortDay(week[0]!)}`}</T>
              {week.includes(now) && day === now ? null : <Press onPress={() => setPicked(null)} label="Go to today" style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: space.sm }}><T kind="label">Today</T></Press>}
              <IconButton name="back" label="Week before" onPress={() => move(-1)} />
              <IconButton name="next" label="Week after" onPress={() => move(1)} />
            </View>
            <View style={{ flexDirection: "row", paddingHorizontal: space.sm }}>
              {week.map((d) => {
                const n = days.get(d)?.length ?? 0;
                const on = d === day;
                const waits = days.get(d)?.some((p) => p.status === "review");
                return (
                  <Press key={d} selected={on} onPress={() => setPicked(d)} label={`${weekday(d)} ${Number(d.slice(8))}, ${count(n, "post")}${d === now ? ", today" : ""}`} style={{ flex: 1, alignItems: "center", paddingVertical: space.sm, borderRadius: radius.md, overflow: "hidden", minHeight: 72 }}>
                    {on ? <Pixels /> : null}
                    <T kind="small" maxFontSizeMultiplier={1.3} color={on ? "onSignal" : "gray"}>{weekday(d, "narrow")}</T>
                    <T kind={d === now ? "strong" : "medium"} maxFontSizeMultiplier={1.3} color={on ? "onSignal" : "ink"} style={{ fontSize: 18, lineHeight: 24 }}>{Number(d.slice(8))}</T>
                    <View style={{ width: 6, height: 6, marginTop: 4, backgroundColor: !n ? "transparent" : on ? c.onSignal : waits ? c.mark : c.idle }} />
                  </Press>
                );
              })}
            </View>
          </Group>
        )}
        {q.isPending ? (
          <Waiting />
        ) : q.isError && !q.data ? (
          <Oops text={say(q.error)} retry={pull} />
        ) : (
          <>
            {failed ? null : <Section>{dayTitle(day, now)}</Section>}
            <Group>{list.length ? list.map(row) : <Empty small figure={failed ? "relay" : "rail"} title={failed ? "Everything went out" : "Nothing planned"} />}</Group>
            {failed ? null : later.map((d) => <View key={d}><Section>{dayTitle(d, now)}</Section><Group>{days.get(d)!.map(row)}</Group></View>)}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
