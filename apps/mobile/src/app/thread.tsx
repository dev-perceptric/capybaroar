import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, View, type ScrollViewInstance } from "react-native";
import { api, queries, say, useChannels, useThread } from "@/lib/api";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { ago } from "@/lib/rules";
import { toast } from "@/lib/toast";
import { Icon, Logo } from "@/ui/icons";
import { radius, space, TOUCH, useColors } from "@/ui/theme";
import { Bar, Button, inputType, Oops, Press, Row, Screen, T, Waiting } from "@/ui/ui";

export default function Thread() {
  const router = useRouter();
  const c = useColors();
  const { channel, thread } = useLocalSearchParams<{ channel: string; thread: string }>();
  const q = useThread(channel, thread);
  const ch = useChannels(true).data?.find((x) => x.id === channel);
  const scroll = useRef<ScrollViewInstance>(null);
  const items = (q.data?.items ?? []).filter((i) => !i.hidden);
  const last = [...items].reverse().find((i) => !i.from_us);
  const fresh = () => Promise.all([queries.invalidateQueries({ queryKey: ["inbox"] }), q.refetch()]);
  const [marking, setMarking] = useState(false);
  const mark = async () => {
    setMarking(true);
    const status = last?.status === "done" ? "open" : "done";
    try {
      await api("/v1/inbox/status", { body: { channel_id: channel, thread_id: thread, status } });
      await fresh();
      if (status === "done") router.back();
    } catch (e) {
      toast({ text: say(e), bad: true });
    }
    setMarking(false);
  };
  const like = async () => {
    if (!last) return;
    try {
      await api(`/v1/inbox/items/${last.id}/like`, { body: { on: !last.liked } });
      await q.refetch();
    } catch (e) {
      toast({ text: say(e), bad: true });
    }
  };
  return (
    <Screen bottom>
      <Bar title={last?.author_name ?? ""} right={last ? <Press disabled={marking} onPress={mark} style={{ minHeight: TOUCH, justifyContent: "center", paddingHorizontal: space.md }}><T kind="label">{last.status === "done" ? "Open again" : "Mark done"}</T></Press> : null} />
      {q.isPending ? (
        <Waiting />
      ) : q.isError && !q.data ? (
        <Oops text={say(q.error)} retry={() => void q.refetch()} />
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.select({ ios: "padding", default: undefined })} keyboardVerticalOffset={48}>
          <View style={{ borderTopWidth: 1, borderColor: c.line }}>
            <Row icon={<Logo network={ch?.network ?? ""} size={24} />} title={q.data?.post.text?.split("\n")[0] || ch?.name || ""} sub={last?.kind === "dm" ? "Message" : last?.kind === "mention" ? "Mention" : "Comment on your post"} onPress={q.data?.post.url ? () => void WebBrowser.openBrowserAsync(q.data.post.url!) : undefined} />
          </View>
          <ScrollView ref={scroll} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end", padding: space.xl, gap: space.sm }}>
            {items.map((i) => (
              <View key={i.id} style={{ alignSelf: i.from_us ? "flex-end" : "flex-start", maxWidth: "84%", gap: 4 }}>
                <View style={{ backgroundColor: i.from_us ? c.ink : c.well, borderRadius: 18, borderBottomLeftRadius: i.from_us ? 18 : 5, borderBottomRightRadius: i.from_us ? 5 : 18, paddingHorizontal: 15, paddingVertical: 11 }}>
                  <T color={i.from_us ? "onInk" : "ink"} selectable>{i.text || "Sent a photo or video"}</T>
                </View>
                <T kind="small" color="gray" style={{ marginHorizontal: 4, textAlign: i.from_us ? "right" : "left" }}>{i.from_us ? "You" : i.author_name}, {ago(i.created_at).toLowerCase()}</T>
              </View>
            ))}
            {last ? (
              <Press role="switch" selected={last.liked} label={last.liked ? "Take back your like" : "Like the last message"} onPress={like} style={{ flexDirection: "row", gap: 6, alignItems: "center", minHeight: TOUCH, alignSelf: "flex-start" }}>
                <Icon name="heart" size={20} color={last.liked ? c.red : c.gray} fill={last.liked ? c.red : undefined} />
                <T kind="small" color="gray">{last.liked ? "Liked" : "Like"}</T>
              </Press>
            ) : null}
          </ScrollView>
          {last ? <Reply key={last.id} itemId={last.id} onSent={fresh} /> : null}
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}

/** One box for writing and for Claude's suggestion, so there's one place to edit and send. */
function Reply({ itemId, onSent }: { itemId: string; onSent: () => Promise<unknown> }) {
  const c = useColors();
  const { ai } = usePrefs();
  const [text, setText] = useState("");
  const [suggested, setSuggested] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState<"" | "suggest" | "send">("");
  const suggest = async () => {
    setAsking(false);
    setBusy("suggest");
    try {
      const r = await api<{ text: string }>(`/v1/inbox/items/${itemId}/suggest`, { method: "POST" });
      setText(r.text);
      setSuggested(true);
    } catch (e) {
      toast({ text: say(e), bad: true }, 6000);
    }
    setBusy("");
  };
  const send = async () => {
    setBusy("send");
    try {
      await api(`/v1/inbox/items/${itemId}/reply`, { body: { text: text.trim() } });
      setText("");
      setSuggested(false);
      toast({ text: "Reply sent" });
      await onSent();
    } catch (e) {
      // A lost answer may still have gone out, so look before anyone sends it twice.
      toast({ text: (e as { status?: number }).status ? say(e) : "We couldn’t tell if that went out. Check the thread before you send it again.", bad: true }, 8000);
      void onSent();
    }
    setBusy("");
  };
  if (asking)
    return (
      <View style={{ margin: space.lg, marginTop: 0, padding: space.lg, gap: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
        <T kind="strong">Suggested replies come from Claude</T>
        <T kind="small" color="gray">This thread and your brand’s voice go to Claude, an AI made by Anthropic, to write a draft. Nothing is sent to anyone until you press send. Each suggestion uses AI credits.</T>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <Button style={{ flex: 1 }} onPress={() => setAsking(false)}>Not now</Button>
          <Button style={{ flex: 1 }} primary onPress={() => { setPrefs({ ai: true }); void suggest(); }}>OK, suggest</Button>
        </View>
      </View>
    );
  const full = !!text.trim();
  return (
    <View style={{ margin: space.lg, marginTop: 0, padding: space.md, paddingLeft: space.lg, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }}>
      {suggested ? <View style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingTop: 2 }}><View style={{ width: 9, height: 9, backgroundColor: c.signal, borderWidth: 1, borderColor: c.mark }} /><T kind="small" color="gray">Suggested reply. Change anything you like.</T></View> : null}
      <TextInput multiline value={text} onChangeText={setText} editable={!busy} placeholder="Write a reply" placeholderTextColor={c.gray} accessibilityLabel="Your reply" selectionColor={c.mark} style={[inputType, { color: c.ink, minHeight: suggested ? 92 : 40, maxHeight: 170, paddingVertical: space.sm, paddingRight: space.xs, textAlignVertical: "top" }]} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Press disabled={!!busy} onPress={() => (ai ? void suggest() : setAsking(true))} style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: TOUCH }}>
          {busy === "suggest" ? <ActivityIndicator size="small" color={c.ink} /> : <Icon name="again" size={17} />}
          <T kind="label">{busy === "suggest" ? "Writing" : suggested ? "Try another" : "Suggest a reply"}</T>
        </Press>
        <Press label="Send reply" disabled={!full || !!busy} onPress={send} style={{ width: TOUCH, height: TOUCH, borderRadius: 22, backgroundColor: c.ink, alignItems: "center", justifyContent: "center" }}>
          {busy === "send" ? <ActivityIndicator color={c.onInk} /> : <Icon name="send" color={c.onInk} />}
        </Press>
      </View>
    </View>
  );
}
