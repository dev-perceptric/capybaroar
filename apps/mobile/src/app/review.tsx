import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { say, useApprovals, useMe } from "@/lib/api";
import { APP_URL } from "@/lib/config";
import { approve, sendHeld, useDecided } from "@/lib/decisions";
import { count, inBrand, midSentence, picture, when } from "@/lib/rules";
import type { Post } from "@/lib/types";
import { useBrand } from "@/ui/BrandHead";
import { Icon } from "@/ui/icons";
import { SwipeCard } from "@/ui/SwipeCard";
import { radius, space, useColors } from "@/ui/theme";
import { ToastView } from "@/ui/ToastView";
import { Bar, Button, Logos, Oops, Screen, T, Waiting } from "@/ui/ui";

export default function Review() {
  const router = useRouter();
  const c = useColors();
  const tz = useMe().data?.workspace.timezone ?? "UTC";
  const brand = useBrand()?.id ?? null;
  const q = useApprovals();
  const decided = useDecided();
  // Opened from one post: that one comes first.
  const { first } = useLocalSearchParams<{ first?: string }>();
  const left = inBrand(q.data ?? [], first ? null : brand)
    .filter((p) => !decided.has(p.id))
    .sort((a, b) => Number(b.id === first) - Number(a.id === first));
  // Every post seen here, so the count goes 1 of 4, 2 of 4 while the list gets shorter, and back after Undo.
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  if (left.some((p) => !seen.has(p.id))) setSeen(new Set([...seen, ...left.map((p) => p.id)]));
  const total = seen.size;
  useEffect(() => sendHeld, []);
  const p = left[0];
  const at = total - left.length + 1;

  const yes = (post: Post) => {
    approve(post, post.publish_at && Date.parse(post.publish_at) > Date.now() ? `Approved for ${midSentence(when(post.publish_at, tz))}` : "Approved");
  };
  const no = (post: Post) => router.push({ pathname: "/changes", params: { id: post.id } });

  return (
    <Screen bottom>
      <Bar title={p ? `${at} of ${total}` : ""} />
      {p ? (
        <View style={{ flex: 1, paddingHorizontal: space.xl, paddingTop: space.xs }}>
          <View style={{ flex: 1, paddingBottom: space.md }}>
            {left.length > 1 ? <View style={{ position: "absolute", left: 14, right: 14, top: 20, bottom: 2, borderRadius: radius.lg, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }} /> : null}
            <SwipeCard key={p.id} off={p.web_only} onRight={() => yes(p)} onLeft={() => no(p)}>
              <Face post={p} tz={tz} />
            </SwipeCard>
          </View>
          <ToastView />
          {p.web_only ? (
            <View style={{ gap: space.sm, paddingBottom: space.md }}>
              <T kind="small" color="gray" style={{ textAlign: "center" }}>This post also goes to YouTube, so it’s approved on the web.</T>
              <Button primary onPress={() => void WebBrowser.openBrowserAsync(`${APP_URL}/calendar?post=${p.id}`).then(() => q.refetch())}>Open on the web</Button>
            </View>
          ) : (
            <View style={{ flexDirection: "row", gap: space.md, paddingBottom: space.md }}>
              <Button style={{ flex: 1, paddingHorizontal: space.md }} onPress={() => no(p)}>Ask for changes</Button>
              <Button style={{ flex: 1, paddingHorizontal: space.md }} primary onPress={() => yes(p)}>Approve</Button>
            </View>
          )}
        </View>
      ) : q.isPending ? (
        <Waiting />
      ) : q.isError && !q.data ? (
        <Oops text={say(q.error)} retry={() => void q.refetch()} />
      ) : (
        <View style={{ flex: 1, padding: space.xl, gap: space.md }}>
          <ToastView />
          <T kind="title">All done</T>
          <T color="gray">{total ? `You went through ${count(total, "post")}. Nothing else is waiting for you.` : "Nothing is waiting for you right now."}</T>
          <Button style={{ alignSelf: "flex-start" }} onPress={() => router.dismissTo("/")}>Back to Today</Button>
        </View>
      )}
    </Screen>
  );
}

/** The post itself. The picture keeps its shape and is never cropped; a long caption scrolls under it. */
function Face({ post: p, tz }: { post: Post; tz: string }) {
  const c = useColors();
  const [n, setN] = useState(0);
  const [card, setCard] = useState({ width: 0, height: 0 });
  const [ratio, setRatio] = useState(1);
  const m = p.media[n];
  const src = picture(m, true);
  const words = [p.text, ...p.thread.map((t) => t.text)].filter((t) => t.trim());
  const own = p.channels.filter((ch) => ch.text && ch.text !== p.text);
  return (
    <View style={{ flex: 1 }} onLayout={(e) => setCard(e.nativeEvent.layout)}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, paddingVertical: space.md }}>
        <View style={{ width: 38, height: 38, borderRadius: radius.sm, backgroundColor: c.well, alignItems: "center", justifyContent: "center" }}>
          <T kind="strong" maxFontSizeMultiplier={1.3}>{(p.brand_name ?? "?").slice(0, 1).toUpperCase()}</T>
        </View>
        <View style={{ flex: 1 }}>
          <T kind="strong" numberOfLines={1}>{p.brand_name ?? "No brand"}</T>
          <T kind="small" color="gray">{p.publish_at ? when(p.publish_at, tz) : "No time yet"}</T>
        </View>
        <Logos post={p} />
      </View>
      {m ? (
        <View style={{ height: Math.min(card.width / ratio, (card.height - 64) * 0.72), backgroundColor: c.well }}>
          {src ? <Image source={src} style={{ flex: 1 }} contentFit="contain" transition={120} onLoad={(e) => e.source.height && setRatio(e.source.width / e.source.height)} accessibilityLabel={m.alt ?? (m.mime.startsWith("video/") ? "The post’s video" : "The post’s picture")} /> : <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.sm }}><Icon name="photo" color={c.gray} /><T kind="small" color="gray">No preview for this file</T></View>}
          {p.media.length > 1 || m.mime.startsWith("video/") ? (
            <View style={{ position: "absolute", right: space.md, bottom: space.md, flexDirection: "row", gap: space.sm }}>
              {m.mime.startsWith("video/") ? <Tag>Video</Tag> : null}
              {p.media.length > 1 ? <Button style={{ minHeight: 44, paddingVertical: 0, paddingHorizontal: space.lg }} onPress={() => setN((n + 1) % p.media.length)}>{`${n + 1} of ${p.media.length}`}</Button> : null}
            </View>
          ) : null}
        </View>
      ) : null}
      <ScrollView style={{ flex: 1, minHeight: 84 }} contentContainerStyle={{ padding: space.lg, paddingTop: space.md, gap: space.md }}>
        {words.map((t, i) => <T key={i}>{t}</T>)}
        {own.map((ch) => <View key={ch.channel_id} style={{ gap: 2 }}><T kind="label">On {ch.name}</T><T>{ch.text}</T></View>)}
      </ScrollView>
    </View>
  );
}

const Tag = ({ children }: { children: string }) => <View style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: "#130F0C" }}><T kind="label" style={{ color: "#FFFFFF" }}>{children}</T></View>;
