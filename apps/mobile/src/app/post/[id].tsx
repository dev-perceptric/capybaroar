import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { api, postsChanged, say, useMe, usePost } from "@/lib/api";
import { APP_URL } from "@/lib/config";
import { picture, when } from "@/lib/rules";
import { toast } from "@/lib/toast";
import { Icon, Logo } from "@/ui/icons";
import { radius, space, useColors } from "@/ui/theme";
import { Bar, Button, Group, Oops, Row, Screen, Section, State, T, Waiting } from "@/ui/ui";

export default function PostScreen() {
  const router = useRouter();
  const c = useColors();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = usePost(id);
  const me = useMe().data;
  const [busy, setBusy] = useState(false);
  const p = q.data;
  const team = !!me && me.role !== "client";
  const open = p && ["draft", "review", "scheduled"].includes(p.status);
  const bad = p && (p.status === "failed" || p.status === "partial");
  const web = () => void WebBrowser.openBrowserAsync(`${APP_URL}/calendar?post=${id}`).then(() => postsChanged());
  const retry = async () => {
    setBusy(true);
    try {
      await api(`/v1/posts/${id}/retry`, { body: {} });
      toast({ text: "Sending it again" });
    } catch (e) {
      toast({ text: say(e), bad: true }, 8000);
    }
    await postsChanged();
    setBusy(false);
  };
  return (
    <Screen bottom>
      <Bar title={p?.brand_name ?? "Post"} />
      {q.isPending ? (
        <Waiting />
      ) : !p ? (
        <Oops text={say(q.error)} retry={() => void q.refetch()} />
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
            {p.media.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm, paddingVertical: space.sm }}>
                {p.media.map((m) => {
                  const src = picture(m, true);
                  const box = { width: p.media.length > 1 ? 260 : width - space.lg * 2, height: p.media.length > 1 ? 260 : 340, borderRadius: radius.lg, backgroundColor: c.card };
                  return src ? <Image key={m.id} source={src} style={box} contentFit="contain" accessibilityLabel={m.alt ?? "The post’s picture"} /> : <View key={m.id} style={[box, { alignItems: "center", justifyContent: "center" }]}><Icon name="photo" color={c.gray} /></View>;
                })}
              </ScrollView>
            ) : null}
            <Group split={false} style={{ marginTop: space.sm, padding: space.lg, gap: space.md }}>
              <State status={p.status} after={p.publish_at ? when(p.publish_at, me?.workspace.timezone ?? "UTC") : undefined} />
              {[p.text, ...p.thread.map((t) => t.text)].filter((t) => t.trim()).map((t, i) => <T key={i} selectable>{t}</T>)}
              {p.web_only ? <T kind="small" color="gray">This post also goes to YouTube, so it’s changed on the web.</T> : null}
            </Group>
            {p.channels.length ? <Section>Accounts</Section> : null}
            <Group>{p.channels.map((ch) => <Row key={ch.channel_id} icon={<Logo network={ch.network} size={24} />} title={ch.name} sub={ch.error ? <T kind="small" color="red">{ch.error}</T> : ch.url ? "See it on the network" : undefined} onPress={ch.url ? () => void WebBrowser.openBrowserAsync(ch.url!) : undefined} />)}</Group>
          </ScrollView>
          {(team && (open || bad)) || (p.status === "review" && me?.can_approve) ? (
            <View style={{ flexDirection: "row", gap: space.md, paddingHorizontal: space.xl, paddingVertical: space.md, borderTopWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
              {team ? p.web_only || bad ? <Button style={{ flex: 1 }} onPress={web}>{bad ? "Fix on the web" : "Open on the web"}</Button> : <Button style={{ flex: 1 }} onPress={() => router.push({ pathname: "/new", params: { id } })}>Edit</Button> : null}
              {p.status === "review" && me?.can_approve && !p.web_only ? <Button primary style={{ flex: 1 }} onPress={() => router.push({ pathname: "/review", params: { first: id } })}>Review</Button> : null}
              {bad && !p.web_only ? <Button primary busy={busy} style={{ flex: 1 }} onPress={retry}>Try again</Button> : null}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}
