import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { say, useChannels, useInbox } from "@/lib/api";
import { ago, shortAgo } from "@/lib/rules";
import { Head, useBrand } from "@/ui/BrandHead";
import { radius, space, TAB_BAR, useColors } from "@/ui/theme";
import { Face, Group, Oops, Press, Screen, Segmented, T, Waiting } from "@/ui/ui";

export default function InboxTab() {
  const router = useRouter();
  const c = useColors();
  const [status, setStatus] = useState<"open" | "done">("open");
  const q = useInbox(true, status);
  const channels = useChannels(true).data ?? [];
  const brand = useBrand()?.id ?? null;
  const of = new Map(channels.map((x) => [x.id, x]));
  const list = (q.data?.threads ?? []).filter((t) => !brand || of.get(t.channel_id)?.brand_id === brand);
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await q.refetch();
    setPulling(false);
  };
  return (
    <Screen>
      <FlatList
        data={list}
        keyExtractor={(t) => `${t.channel_id}:${t.thread_id}`}
        contentContainerStyle={{ paddingBottom: TAB_BAR + space.huge }}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}
        ListHeaderComponent={
          <>
            <Head title="Inbox" />
            <View style={{ paddingHorizontal: space.lg, marginBottom: space.lg }}>
              <Segmented value={status} onChange={setStatus} options={[{ value: "open", label: "Open" }, { value: "done", label: "Done" }]} />
            </View>
          </>
        }
        ListEmptyComponent={q.isPending ? <Waiting /> : q.isError ? <Oops text={say(q.error)} retry={pull} /> : <Group><T color="gray" style={{ padding: space.lg }}>{status === "open" ? "No new messages. You’ve answered them all." : "Nothing here yet."}</T></Group>}
        renderItem={({ item: t, index: i }) => {
          const ch = of.get(t.channel_id);
          const end = i === list.length - 1;
          return (
            <View style={{ marginHorizontal: space.lg, backgroundColor: c.card, overflow: "hidden", borderTopLeftRadius: i ? 0 : radius.lg, borderTopRightRadius: i ? 0 : radius.lg, borderBottomLeftRadius: end ? radius.lg : 0, borderBottomRightRadius: end ? radius.lg : 0 }}>
              {i ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginLeft: 76, marginRight: space.lg }} /> : null}
              <Press onPress={() => router.push({ pathname: "/thread", params: { channel: t.channel_id, thread: t.thread_id } })} label={`${t.last.author_name}: ${t.last.text || "Sent a photo or video"}. ${ago(t.last.created_at)}, ${ch?.name ?? ""}`} style={{ flexDirection: "row", gap: space.lg, padding: space.lg }}>
                <Face name={t.last.author_name} network={ch?.network} round />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
                    <T kind="strong" numberOfLines={1} style={{ flex: 1 }}>{t.last.author_name}</T>
                    <T kind="small" color="gray">{shortAgo(t.last.created_at)}</T>
                  </View>
                  <T kind="body" numberOfLines={2} style={{ fontSize: 16, lineHeight: 22 }}>{t.last.text || "Sent a photo or video"}</T>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginTop: 2 }}>
                    <T kind="small" color="gray" numberOfLines={1} style={{ flex: 1 }}>{ch?.name ?? ""}</T>
                    {t.open_count > 1 ? <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: c.signal }}><T kind="mono" color="onSignal" maxFontSizeMultiplier={1.2}>{t.open_count}</T></View> : null}
                  </View>
                </View>
              </Press>
            </View>
          );
        }}
      />
    </Screen>
  );
}
