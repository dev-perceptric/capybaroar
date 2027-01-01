import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { queries, say, useApprovals, useChannels, useInbox, useMe, usePosts } from "@/lib/api";
import { APP_URL } from "@/lib/config";
import { useDecided } from "@/lib/decisions";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { alertState, turnOnAlerts } from "@/lib/push";
import { addDays, count, dayKey, midSentence, names, today, when } from "@/lib/rules";
import { toast } from "@/lib/toast";
import { BrandHead, useBrand } from "@/ui/BrandHead";
import { Icon } from "@/ui/icons";
import { radius, space, useColors } from "@/ui/theme";
import { Button, Oops, PostRow, Row, Screen, Section, Square, T, Thumb, Waiting } from "@/ui/ui";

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
  const first = t.approve.find((p) => p.publish_at);
  const failedOne = t.failed.length === 1 ? t.failed[0] : null;

  return (
    <Screen>
      <BrandHead />
      <ScrollView contentContainerStyle={{ paddingBottom: space.huge }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}>
        {broken ? (
          <Oops text={say(broken.error)} retry={pull} />
        ) : used.some((q) => q.isPending) ? (
          <Waiting />
        ) : (
          <>
            <T kind="title" style={{ paddingHorizontal: space.xl, marginTop: space.xs, marginBottom: space.lg }}>{t.needs ? `${count(t.needs, "thing")} ${t.needs === 1 ? "needs" : "need"} you` : "You’re all caught up"}</T>
            {t.needs ? null : <T color="gray" style={{ paddingHorizontal: space.xl }}>Nothing needs you right now.</T>}
            {t.approve.length ? (
              <View style={{ marginHorizontal: space.xl, marginBottom: space.sm, padding: space.lg, borderRadius: radius.lg, backgroundColor: c.soft, borderWidth: 1, borderColor: c.softLine }}>
                <View style={{ flexDirection: "row", gap: space.sm, marginBottom: space.md }}>
                  {t.approve.slice(0, 3).map((p) => <Thumb key={p.id} post={p} size={62} />)}
                  {t.approve.length > 3 ? <View style={{ width: 62, height: 62, borderRadius: radius.sm, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: "center", justifyContent: "center" }}><T kind="mono" color="gray">+{t.approve.length - 3}</T></View> : null}
                </View>
                <T kind="head">{count(t.approve.length, "post")} to approve</T>
                {first ? <T kind="small" color="gray" style={{ marginBottom: space.md }}>{t.approve.length > 1 ? "The first is planned for" : "It’s planned for"} {midSentence(when(first.publish_at!, tz))}</T> : <View style={{ height: space.md }} />}
                <Button primary onPress={() => router.push("/review")}>{t.approve.length === 1 ? "Review post" : "Review posts"}</Button>
              </View>
            ) : null}
            {t.failed.length ? <Row icon={<Square><Icon name="warn" color={c.red} /></Square>} title={failedOne ? "1 post didn’t go out" : `${t.failed.length} posts didn’t go out`} sub={failedOne?.channels.find((x) => x.error)?.error ?? "Tap to see what happened"} onPress={() => (failedOne ? router.push(`/post/${failedOne.id}`) : router.push("/calendar?failed=1"))} /> : null}
            {t.reconnect.length ? <Row icon={<Square><Icon name="plug" color={c.red} /></Square>} title={`${count(t.reconnect.length, "account")} to reconnect`} sub={names(t.reconnect.map((x) => x.name))} onPress={() => void WebBrowser.openBrowserAsync(`${APP_URL}/channels`).then(() => queries.invalidateQueries({ queryKey: ["channels"] }))} /> : null}
            {t.messages ? <Row icon={<Square><Icon name="inbox" /></Square>} title={count(t.messages, "new message")} sub={names(t.messageNetworks)} onPress={() => router.push("/inbox")} /> : null}
            <AskAlerts />
            {t.next.length ? <Section>Next up</Section> : null}
            {t.next.map((p) => <PostRow key={p.id} post={p} tz={tz} onPress={() => router.push(`/post/${p.id}`)} />)}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

/** Asks for alerts once, in our own words, before the iPhone does. */
function AskAlerts() {
  const c = useColors();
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
    <View style={{ margin: space.xl, marginBottom: 0, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, gap: space.md }}>
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
        <Icon name="bell" />
        <T kind="strong" style={{ flex: 1 }}>{client ? "Get an alert when a post is ready for you?" : "Get an alert when something needs you?"}</T>
      </View>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Button style={{ flex: 1 }} onPress={() => setPrefs({ askedAlerts: true })}>Not now</Button>
        <Button style={{ flex: 1 }} onPress={yes}>Turn on</Button>
      </View>
    </View>
  );
}
