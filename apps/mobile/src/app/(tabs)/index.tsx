import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, useWindowDimensions, View } from "react-native";
import { queries, say, useApprovals, useChannels, useInbox, useMe, usePlan, usePosts } from "@/lib/api";
import { useDecided } from "@/lib/decisions";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { alertState, turnOnAlerts } from "@/lib/push";
import { addDays, count, dayKey, longDay, picture, titleOf, today, when } from "@/lib/rules";
import { toast } from "@/lib/toast";
import type { Post } from "@/lib/types";
import { Head, useBrand } from "@/ui/BrandHead";
import { Figure } from "@/ui/Figure";
import { Icon } from "@/ui/icons";
import { Pixels, Rise } from "@/ui/pixels";
import { lift, radius, space, TAB_BAR, useColors } from "@/ui/theme";
import { Button, Group, Logos, NetworkLogos, Oops, PostRow, Press, Row, Screen, Section, Square, T, Waiting } from "@/ui/ui";

export default function Today() {
  const router = useRouter();
  const c = useColors();
  const me = useMe();
  const team = !!me.data && me.data.role !== "client";
  const tz = me.data?.workspace.timezone ?? "UTC";
  const brand = useBrand()?.id ?? null;
  const day = dayKey(new Date(), tz);
  const approvals = useApprovals(!!me.data?.can_approve);
  // A week back for posts that didn't go out, two ahead for what's next.
  const posts = usePosts(`${addDays(day, -7)}T00:00:00Z`, `${addDays(day, 14)}T00:00:00Z`);
  const channels = useChannels(team);
  const inbox = useInbox(team);
  const ended = !!usePlan(team).data?.plan.ended;
  const decided = useDecided();
  const t = useMemo(
    () => today({ approvals: (approvals.data ?? []).filter((p) => !decided.has(p.id)), posts: posts.data ?? [], channels: channels.data ?? [], inbox: inbox.data ?? null, canApprove: !!me.data?.can_approve, team, brand, now: new Date() }),
    [approvals.data, posts.data, channels.data, inbox.data, me.data, team, brand, decided],
  );
  const [pulling, setPulling] = useState(false);
  const pull = useCallback(async () => {
    setPulling(true);
    await queries.invalidateQueries();
    setPulling(false);
  }, []);
  const used = [me, posts, ...(me.data?.can_approve ? [approvals] : []), ...(team ? [channels, inbox] : [])];
  const broken = used.find((q) => q.isError && !q.data);
  const ready = !broken && !used.some((q) => q.isPending);
  const failedOne = t.failed.length === 1 ? t.failed[0] : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR + space.huge }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}>
        <Head over={longDay(day)} title="Today" />
        {broken ? (
          <Oops text={say(broken.error)} retry={pull} />
        ) : !ready ? (
          <Waiting />
        ) : (
          <>
            <Hero title={t.approve.length ? `${count(t.approve.length, "post")} to approve` : t.needs ? `${count(t.needs, "thing")} ${t.needs === 1 ? "needs" : "need"} you` : "You’re all caught up"} action={t.approve.length ? "Review" : undefined} onAction={() => router.push("/review")} />
            {t.approve.length ? (
              <Rise n={1} style={{ marginTop: space.lg }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.md }}>
                  {t.approve.slice(0, 8).map((p) => <Preview key={p.id} post={p} tz={tz} wide={t.approve.length === 1} onPress={() => router.push({ pathname: "/review", params: { first: p.id } })} />)}
                </ScrollView>
              </Rise>
            ) : null}
            {ended ? (
              <Rise n={1} style={{ marginTop: space.lg }}>
                <Group><Row hot icon={<Square><Icon name="card" /></Square>} title="Your trial has ended" onPress={() => router.push("/plans")} right={<T kind="label">See plans</T>} /></Group>
              </Rise>
            ) : null}
            {t.failed.length || t.reconnect.length || t.messages ? (
              <Rise n={2}>
                <Section>{t.approve.length ? "Also needs you" : "Needs you"}</Section>
                <Group>
                  {t.failed.length ? <Row icon={<Square><Icon name="warn" color={c.red} /></Square>} title={failedOne ? "1 post didn’t go out" : `${t.failed.length} posts didn’t go out`} right={<NetworkLogos networks={t.failed.flatMap((p) => p.channels.filter((x) => x.error).map((x) => x.network))} />} onPress={() => (failedOne ? router.push(`/post/${failedOne.id}`) : router.push("/calendar?failed=1"))} /> : null}
                  {t.reconnect.length ? <Row icon={<Square><Icon name="plug" color={c.red} /></Square>} title={`${count(t.reconnect.length, "account")} to reconnect`} right={<NetworkLogos networks={t.reconnect.map((x) => x.network)} />} onPress={() => router.push("/accounts")} /> : null}
                  {t.messages ? <Row icon={<Square><Icon name="inbox" /></Square>} title={count(t.messages, "new message")} right={<NetworkLogos networks={t.messageNetworks} />} onPress={() => router.push("/inbox")} /> : null}
                </Group>
              </Rise>
            ) : null}
            {t.next.length ? (
              <Rise n={3}>
                <Section action="Calendar" onAction={() => router.push("/calendar")}>Next up</Section>
                <Group>{t.next.map((p) => <PostRow key={p.id} post={p} tz={tz} onPress={() => router.push(`/post/${p.id}`)} />)}</Group>
              </Rise>
            ) : null}
            <AskAlerts />
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

/** What needs you first, on the yellow with the capybara. */
function Hero({ title, action, onAction }: { title: string; action?: string; onAction: () => void }) {
  const c = useColors();
  return (
    <Rise style={{ marginHorizontal: space.lg, borderRadius: radius.lg, overflow: "hidden", minHeight: 176, justifyContent: "center", backgroundColor: c.signal }}>
      <Pixels />
      <View style={{ position: "absolute", right: -18, bottom: -6 }}><Figure name="capybara" width={218} band /></View>
      <View style={{ width: "56%", padding: space.xl, paddingRight: 0, gap: space.lg, alignItems: "flex-start" }}>
        <T kind="title" color="onSignal" maxFontSizeMultiplier={1.3} style={{ fontSize: 32, lineHeight: 34 }}>{title}</T>
        {action ? <Press onPress={onAction} label={action} style={{ minHeight: 46, justifyContent: "center", paddingHorizontal: space.xxl, borderRadius: radius.pill, backgroundColor: c.onSignal }}><T kind="strong" style={{ color: "#FFFFFF" }}>{action}</T></Press> : null}
      </View>
    </Rise>
  );
}

/** One post waiting for a yes, as a card to look at. */
function Preview({ post, tz, wide, onPress }: { post: Post; tz: string; wide: boolean; onPress: () => void }) {
  const c = useColors();
  const room = useWindowDimensions().width - space.lg * 2;
  const src = picture(post.media[0]);
  const width = wide ? room : 176;
  return (
    <Press onPress={onPress} label={`Review ${titleOf(post)}`} style={[{ width, borderRadius: radius.lg, overflow: "hidden", backgroundColor: c.card }, lift]}>
      {src ? <Image source={src} style={{ width, height: wide ? 200 : 148, backgroundColor: c.well }} contentFit="cover" /> : <View style={{ width, height: 188, padding: space.md, paddingTop: 48 }}><T kind="medium" maxFontSizeMultiplier={1.4} numberOfLines={6}>{post.text}</T></View>}
      <View style={{ position: "absolute", right: space.sm, top: space.sm, padding: 6, borderRadius: radius.sm, backgroundColor: c.card }}><Logos post={post} max={2} /></View>
      <View style={{ padding: space.md, gap: 2 }}>
        {/* Without a picture, the words are the picture. */}
        {src ? <T kind="label" numberOfLines={2} style={{ minHeight: wide ? undefined : 40 }}>{titleOf(post)}</T> : null}
        <T kind="small" color="gray" numberOfLines={1}>{post.publish_at ? when(post.publish_at, tz) : "No time yet"}</T>
      </View>
    </Press>
  );
}

/** Asks for alerts once, in our own words, before the iPhone does. */
function AskAlerts() {
  const { askedAlerts } = usePrefs();
  const client = useMe().data?.role === "client";
  const [state, setState] = useState<"on" | "ask" | "off">("on");
  useEffect(() => void alertState().then(setState).catch(() => {}), []);
  if (askedAlerts || state === "on") return null;
  const yes = async () => {
    try {
      if (state === "off") await Linking.openSettings();
      else if ((await turnOnAlerts()) === "on") toast({ text: "Alerts are on" });
    } catch {
      toast({ text: "Couldn’t turn on alerts. Try again in More.", bad: true });
    }
    setPrefs({ askedAlerts: true });
  };
  return (
    <Group split={false} style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
        <Icon name="bell" />
        <T kind="strong" style={{ flex: 1 }}>{client ? "Get an alert when a post is ready for you?" : "Get an alert when something needs you?"}</T>
      </View>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Button style={{ flex: 1 }} onPress={() => setPrefs({ askedAlerts: true })}>Not now</Button>
        <Button style={{ flex: 1 }} onPress={yes}>Turn on</Button>
      </View>
    </Group>
  );
}
