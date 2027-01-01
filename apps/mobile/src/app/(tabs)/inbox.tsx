import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { say, useChannels, useInbox } from "@/lib/api";
import { ago, count } from "@/lib/rules";
import { BrandHead, useBrand } from "@/ui/BrandHead";
import { Logo } from "@/ui/icons";
import { space, useColors } from "@/ui/theme";
import { Oops, Row, Screen, Segmented, T, Waiting } from "@/ui/ui";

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
      <BrandHead />
      <FlatList
        data={list}
        keyExtractor={(t) => `${t.channel_id}:${t.thread_id}`}
        contentContainerStyle={{ paddingBottom: space.huge }}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: space.xl, gap: space.lg, marginTop: space.xs, marginBottom: space.sm }}>
            <T kind="title">Inbox</T>
            <Segmented value={status} onChange={setStatus} options={[{ value: "open", label: "Open" }, { value: "done", label: "Done" }]} />
          </View>
        }
        ListEmptyComponent={q.isPending ? <Waiting /> : q.isError ? <Oops text={say(q.error)} retry={pull} /> : <T color="gray" style={{ padding: space.xl }}>{status === "open" ? "No new messages. You’ve answered them all." : "Nothing here yet."}</T>}
        renderItem={({ item: t }) => {
          const ch = of.get(t.channel_id);
          return (
            <Row
              title={t.last.author_name}
              icon={<View style={{ width: 32, alignItems: "center" }}><Logo network={ch?.network ?? ""} size={22} /></View>}
              sub={
                <>
                  <T kind="small" numberOfLines={2}>{t.last.text || "Sent a photo or video"}</T>
                  <T kind="small" color="gray" numberOfLines={1}>{[ago(t.last.created_at), ch?.name, t.open_count > 1 ? count(t.open_count, "message") : ""].filter(Boolean).join(", ")}</T>
                </>
              }
              onPress={() => router.push({ pathname: "/thread", params: { channel: t.channel_id, thread: t.thread_id } })}
            />
          );
        }}
      />
    </Screen>
  );
}
