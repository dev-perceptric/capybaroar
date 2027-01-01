import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Platform, ScrollView, TextInput, View } from "react-native";
import { api, postsChanged, say, useChannels, useMe, usePost } from "@/lib/api";
import { APP_URL } from "@/lib/config";
import { count, neededSettings, nextHour, past, problem, toBody, when, type PostForm } from "@/lib/rules";
import { toast } from "@/lib/toast";
import type { Channel, Post } from "@/lib/types";
import { put, sizeOf } from "@/lib/upload";
import { useBrand } from "@/ui/BrandHead";
import { Icon, Logo, type IconName } from "@/ui/icons";
import { Pixels } from "@/ui/pixels";
import { radius, space, TOUCH, useColors } from "@/ui/theme";
import { TimePicker } from "@/ui/TimePicker";
import { Bar, Button, Empty, Group, inputType, Oops, Press, Row, Screen, Segmented, Square, T, Waiting } from "@/ui/ui";

/** A new post, or ?id= to change one's words and time. */
export default function New() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const q = usePost(id);
  const me = useMe().data;
  if (id && !q.data) return <Screen bottom top={Platform.OS !== "ios"}><Bar close title="Edit post" />{q.isError ? <Oops text={say(q.error)} retry={() => void q.refetch()} /> : <Waiting />}</Screen>;
  return <Compose post={id ? q.data : undefined} tz={me?.workspace.timezone ?? "UTC"} />;
}

const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;
type File = { key: string; uri: string; video: boolean; id: string | null; progress: number; failed: string | null; asset: ImagePicker.ImagePickerAsset };

function Compose({ post, tz }: { post?: Post; tz: string }) {
  const router = useRouter();
  const c = useColors();
  const channelsQ = useChannels(true);
  const brandNames = new Map((useMe().data?.brands ?? []).map((b) => [b.id, b.name]));
  const shown = useBrand()?.id ?? null;
  const [text, setText] = useState(post?.text ?? "");
  const [at, setAt] = useState(() => (post?.publish_at ? new Date(post.publish_at) : nextHour()));
  const [first] = useState(at.getTime());
  const [queue, setQueue] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [settings, setSettings] = useState<Record<string, Record<string, string>>>({});
  const [open, setOpen] = useState<"" | "accounts" | "when" | "custom">("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"" | "send" | "draft">("");

  const all = (channelsQ.data ?? []).filter((x) => x.status === "active" && (!shown || x.brand_id === shown));
  const chosen = picked.flatMap((id) => all.find((x) => x.id === id) ?? []);
  // A post belongs to one brand, so the first account decides which.
  const groupOf = (x: Channel) => x.brand_id ?? "";
  const groups = [...new Set(all.map(groupOf))].filter((g) => !chosen[0] || groupOf(chosen[0]) === g);
  const limit = chosen.length ? Math.min(...chosen.map((x) => x.character_limit)) : null;
  const form = (mode: PostForm["mode"]): PostForm => ({ text, media: files, channels: chosen, custom, settings, mode, at });
  const dirty = post ? text !== post.text || at.getTime() !== first : !!text.trim() || files.length > 0;

  const set = (key: string, f: Partial<File>) => setFiles((l) => l.map((x) => (x.key === key ? { ...x, ...f } : x)));
  const upload = async (f: File) => {
    set(f.key, { failed: null, progress: 0 });
    try {
      const type = f.asset.mimeType ?? (f.video ? "video/mp4" : "image/jpeg");
      const claim = { name: f.asset.fileName ?? (f.video ? "video.mp4" : "photo.jpg"), type, size: f.asset.fileSize || sizeOf(f.uri) };
      const { path, url } = await api<{ path: string; url: string }>("/mobile/uploads", { body: claim });
      if (!(await put(f.uri, url, type, (progress) => set(f.key, { progress })))) throw new Error("refused");
      const { media_id } = await api<{ media_id: string }>("/mobile/uploads/finish", { body: { ...claim, path } });
      set(f.key, { id: media_id, progress: 1 });
    } catch (e) {
      set(f.key, { failed: say(e) });
    }
  };
  const add = async (from: "library" | "camera") => {
    setError(null);
    const o: ImagePicker.ImagePickerOptions = { mediaTypes: ["images", "videos"], quality: 0.9, allowsMultipleSelection: from === "library", selectionLimit: Math.max(1, 20 - files.length), preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible };
    try {
      if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return setError("Turn on the camera for Capybaroar in your iPhone’s Settings");
      const r = from === "library" ? await ImagePicker.launchImageLibraryAsync(o) : await ImagePicker.launchCameraAsync(o);
      if (r.canceled) return;
      const more = r.assets.map((asset, i): File => ({ key: `${Date.now()}-${i}`, uri: asset.uri, video: asset.type === "video", id: null, progress: 0, failed: null, asset }));
      setFiles((l) => [...l, ...more]);
      for (const f of more) void upload(f);
    } catch {
      setError("Couldn’t open your photos. Please try again.");
    }
  };

  const save = async (draft: boolean) => {
    setError(null);
    if (post) {
      // A time nobody touched stays as it is.
      const moved = at.getTime() !== first;
      if (moved && post.status !== "draft" && past(at)) return setError("Pick a time that’s still ahead");
      setBusy("send");
      try {
        await api(`/v1/posts/${post.id}`, { method: "PATCH", body: { text, ...(moved ? { publish_at: at.toISOString() } : {}) } });
        toast({ text: "Saved" });
        void postsChanged();
        router.back();
      } catch (e) {
        setError(say(e));
      }
      return setBusy("");
    }
    const f = form(draft ? "draft" : queue ? "queue" : "schedule");
    const wrong = problem(f);
    if (wrong) {
      if (/account|needs:/.test(wrong)) setOpen("accounts");
      if (/time/.test(wrong)) setOpen("when");
      return setError(wrong);
    }
    setBusy(draft ? "draft" : "send");
    try {
      const { post: made } = await api<{ post: { status: Post["status"]; publish_at: string | null } }>("/v1/posts", { body: toBody(f) });
      toast({ text: made.status === "review" ? "Sent for approval" : made.status === "draft" ? "Saved as a draft" : `Scheduled: ${made.publish_at ? when(made.publish_at, tz) : ""}` });
      void postsChanged();
      router.back();
    } catch (e) {
      setError(say(e));
    }
    setBusy("");
  };
  const leave = () => {
    if (!dirty || Platform.OS === "web") return router.back();
    Alert.alert(post ? "Leave without saving?" : "Delete this post?", undefined, [{ text: "Keep writing", style: "cancel" }, { text: post ? "Leave" : "Delete", style: "destructive", onPress: () => router.back() }]);
  };
  // Changing anything takes the last problem away.
  const [shownFor, setShownFor] = useState<unknown[]>([]);
  const now = [text, files.length, picked, custom, settings, queue, at];
  if (now.some((v, i) => v !== shownFor[i])) {
    setShownFor(now);
    if (error) setError(null);
  }
  const toggle = (k: typeof open) => setOpen(open === k ? "" : k);
  const tile = (name: IconName) => <Square small><Icon name={name} size={19} /></Square>;
  const field = [inputType, { color: c.ink, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, borderRadius: radius.md, padding: space.md, minHeight: TOUCH }];

  return (
    <Screen bottom top={Platform.OS !== "ios"}>
      <View style={{ paddingTop: space.sm }}>
        <Bar title={post ? "Edit post" : "New post"} left={<Press onPress={leave} style={{ minHeight: TOUCH, justifyContent: "center", paddingHorizontal: space.md }}><T kind="medium">Cancel</T></Press>} right={<Button primary busy={busy === "send"} disabled={!!busy || (!!post && !dirty)} onPress={() => void save(false)} style={{ minHeight: TOUCH, paddingVertical: 0, paddingHorizontal: space.lg, marginRight: space.sm }}>{post ? "Save" : queue ? "Add" : "Schedule"}</Button>} />
      </View>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={{ paddingBottom: space.huge }}>
        {error ? <View style={{ marginHorizontal: space.lg, marginTop: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: c.card, flexDirection: "row", gap: space.sm }}><Icon name="warn" size={20} color={c.red} /><T kind="small" accessibilityRole="alert" style={{ flex: 1 }}>{error}</T></View> : null}
        <Group split={false} style={{ marginTop: space.sm, marginBottom: space.lg }}>
        {post ? null : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: space.lg, paddingBottom: space.sm, gap: space.sm }}>
            {files.map((f) => (
              <View key={f.key} style={{ width: 120, height: 120, borderRadius: radius.md, overflow: "hidden", backgroundColor: c.well }}>
                {f.video ? <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><T kind="label">Video</T></View> : <Image source={f.uri} style={{ flex: 1 }} contentFit="cover" accessibilityLabel="Your photo" />}
                {f.failed ? (
                  <Press onPress={() => void upload(f)} label={`${f.failed}. Try again`} style={{ position: "absolute", left: 0, right: 0, bottom: 0, minHeight: TOUCH, backgroundColor: "#130F0C", justifyContent: "center", padding: space.xs }}><T kind="small" maxFontSizeMultiplier={1.2} style={{ color: "#FFFFFF", textAlign: "center" }}>Try again</T></Press>
                ) : f.id ? null : (
                  <View accessibilityRole="progressbar" accessibilityLabel="Uploading" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 6, backgroundColor: c.line }}><View style={{ width: `${Math.max(4, Math.round(f.progress * 100))}%`, height: 6, overflow: "hidden" }}><Pixels /></View></View>
                )}
                <Press label="Remove" onPress={() => setFiles((l) => l.filter((x) => x.key !== f.key))} style={{ position: "absolute", right: 0, top: 0, width: TOUCH, height: TOUCH, alignItems: "flex-end", padding: 6 }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: "#130F0C", alignItems: "center", justifyContent: "center" }}><Icon name="close" size={14} color="#FFFFFF" /></View></Press>
              </View>
            ))}
            {files.length < 20 ? (["library", "camera"] as const).map((k) => (
              <Press key={k} onPress={() => void add(k)} label={k === "library" ? "Add photos or videos" : "Take a photo or video"} style={{ width: files.length ? 64 : 120, height: 120, borderRadius: radius.md, backgroundColor: c.well, alignItems: "center", justifyContent: "center", gap: space.xs }}>
                <Icon name={k === "library" ? "photo" : "camera"} color={c.gray} />
                {files.length ? null : <T kind="small" color="gray" maxFontSizeMultiplier={1.4}>{k === "library" ? "Photos" : "Camera"}</T>}
              </Press>
            )) : null}
          </ScrollView>
        )}
        <TextInput multiline autoFocus={!!post} value={text} onChangeText={setText} placeholder="What do you want to say?" placeholderTextColor={c.gray} accessibilityLabel="The post’s words" selectionColor={c.mark} style={[inputType, { color: c.ink, minHeight: 150, textAlignVertical: "top", paddingHorizontal: space.lg, paddingVertical: space.md }]} />
        {limit && text.length > limit * 0.8 ? <T kind="mono" color={text.length > limit ? "red" : "gray"} style={{ textAlign: "right", paddingHorizontal: space.lg, paddingBottom: space.sm }}>{limit - text.length}</T> : null}
        </Group>
        <Group>
          {post ? null : (
            <>
              <Row icon={tile("user")} title="Accounts" onPress={() => toggle("accounts")} right={<View style={{ flexDirection: "row", gap: 7, alignItems: "center" }}>{chosen.length ? [...new Set(chosen.map((x) => x.network))].slice(0, 4).map((n) => <Logo key={n} network={n} />) : null}<Icon name={open === "accounts" ? "down" : "next"} size={18} color={c.gray} /></View>} />
              {open === "accounts" ? (
                <View style={{ backgroundColor: c.card, paddingBottom: space.sm }}>
                  {channelsQ.isPending ? <Waiting /> : channelsQ.isError && !channelsQ.data ? <Oops text={say(channelsQ.error)} retry={() => void channelsQ.refetch()} /> : all.length ? null : <Empty small figure="plug" title="No accounts yet"><Button onPress={() => void WebBrowser.openBrowserAsync(`${APP_URL}/channels`).then(() => channelsQ.refetch())}>Connect on the web</Button></Empty>}
                  {groups.map((g) => (
                    <View key={g || "none"}>
                      {all.some((x) => groupOf(x) !== g) ? <T kind="label" color="gray" style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>{brandNames.get(g) ?? "No brand"}</T> : null}
                      {all.filter((x) => groupOf(x) === g).map((x) => {
                        const on = picked.includes(x.id);
                        return (
                          <View key={x.id}>
                            <Press role="checkbox" selected={on} label={`${x.name}, ${x.network_name}`} onPress={() => setPicked((l) => (on ? l.filter((i) => i !== x.id) : [...l, x.id]))} style={{ flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 52, paddingHorizontal: space.lg }}>
                              <Logo network={x.network} size={22} />
                              <T kind="medium" numberOfLines={1} style={{ flex: 1 }}>{x.name}</T>
                              <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: on ? 0 : 1.5, borderColor: c.idle, overflow: "hidden", alignItems: "center", justifyContent: "center" }}>{on ? <Pixels /> : null}{on ? <View><Icon name="check" size={17} color={c.onSignal} /></View> : null}</View>
                            </Press>
                            {on ? neededSettings(x, settings[x.id]).map((s) => {
                              const value = settings[x.id]?.[s.key] ?? "";
                              const change = (v: string) => setSettings((o) => ({ ...o, [x.id]: { ...o[x.id], [s.key]: v } }));
                              return (
                                <View key={s.key} style={{ paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.xs }}>
                                  <T kind="small" color="gray">{s.label}</T>
                                  {s.options ? s.options.map((o) => <Press key={o} role="radio" selected={value === o} label={o} onPress={() => change(o)} style={{ flexDirection: "row", alignItems: "center", minHeight: TOUCH, gap: space.sm }}><View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: value === o ? 6 : 1.5, borderColor: value === o ? c.ink : c.idle }} /><T kind="medium" style={{ flex: 1 }}>{o}</T></Press>) : <TextInput value={value} onChangeText={change} accessibilityLabel={`${s.label} for ${x.name}`} multiline={s.kind === "textarea"} style={field} />}
                                </View>
                              );
                            }) : null}
                          </View>
                        );
                      })}
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          )}
          <Row icon={tile("clock")} title="When" onPress={() => toggle("when")} right={<View style={{ flexDirection: "row", gap: 7, alignItems: "center", flexShrink: 1 }}><T kind="small" color="gray">{queue ? "Next free slot" : when(at, tz)}</T><Icon name={open === "when" ? "down" : "next"} size={18} color={c.gray} /></View>} />
          {open === "when" ? (
            <View style={{ backgroundColor: c.card, padding: space.lg, gap: space.md }}>
              {post ? null : <Segmented value={queue ? "queue" : "time"} onChange={(v) => setQueue(v === "queue")} options={[{ value: "time", label: "Pick a time" }, { value: "queue", label: "Next free slot" }]} />}
              {queue ? null : <><TimePicker value={at} tz={tz} onChange={setAt} />{/* Only when it isn't the phone's own, so nobody posts at the wrong hour. */}{tz === HERE ? null : <T kind="small" color="gray">{tz.replace(/_/g, " ")} time</T>}</>}
            </View>
          ) : null}
          {chosen.length > 1 ? <Row icon={tile("edit")} title="Change it per account" onPress={() => toggle("custom")} right={<View style={{ flexDirection: "row", gap: 7, alignItems: "center" }}><T kind="small" color="gray">{chosen.some((x) => custom[x.id]?.trim()) ? count(chosen.filter((x) => custom[x.id]?.trim()).length, "account") : ""}</T><Icon name={open === "custom" ? "down" : "next"} size={18} color={c.gray} /></View>} /> : null}
          {open === "custom" && chosen.length > 1 ? <View style={{ backgroundColor: c.card, padding: space.lg, gap: space.lg }}>{chosen.map((x) => <View key={x.id} style={{ gap: space.sm }}><View style={{ flexDirection: "row", gap: space.sm, alignItems: "center" }}><Logo network={x.network} size={18} /><T kind="label" style={{ flex: 1 }}>{x.name}</T></View><TextInput multiline value={custom[x.id] ?? ""} onChangeText={(v) => setCustom((o) => ({ ...o, [x.id]: v }))} placeholder={text || "Same as above"} placeholderTextColor={c.gray} accessibilityLabel={`Words for ${x.name}`} style={[...field, { minHeight: 80, textAlignVertical: "top" }]} /></View>)}</View> : null}
        </Group>
        {post ? null : <Press disabled={!!busy} onPress={() => void save(true)} style={{ alignSelf: "center", minHeight: 52, justifyContent: "center", paddingHorizontal: space.lg, marginTop: space.md }}><T kind="medium">{busy === "draft" ? "Saving" : "Save as draft"}</T></Press>}
      </ScrollView>
    </Screen>
  );
}
