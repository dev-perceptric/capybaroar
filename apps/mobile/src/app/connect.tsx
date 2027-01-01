import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Platform, ScrollView, TextInput, View } from "react-native";
import { queries, say, useMe, useNetworks } from "@/lib/api";
import { connect, connectOnWeb } from "@/lib/connect";
import type { Network } from "@/lib/types";
import { useBrand } from "@/ui/BrandHead";
import { Icon, Logo } from "@/ui/icons";
import { Loader, Pixels } from "@/ui/pixels";
import { radius, space, TOUCH, useColors } from "@/ui/theme";
import { Bar, Button, Group, IconButton, inputType, Oops, Press, Row, Screen, Square, T, Waiting } from "@/ui/ui";

/** Connect an account: pick the brand it's for, then the network. One with its own sign-in opens right away. */
export default function Connect() {
  const router = useRouter();
  const c = useColors();
  const q = useNetworks();
  const brands = useMe().data?.brands ?? [];
  const shown = useBrand()?.id ?? null;
  const [picked, setPicked] = useState<string | null>(null);
  const brand = picked ?? shown ?? brands[0]?.id ?? null;
  const [form, setForm] = useState<Network | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const go = async (n: Network, v: Record<string, string> = {}) => {
    setError("");
    setBusy(n.id);
    const problem = await connect(n.id, brand, v);
    setBusy(null);
    if (problem === null) router.back();
    else setError(problem);
  };
  const choose = (n: Network) => {
    setError("");
    if (n.kind === "web") return void connectOnWeb(n.id).then(() => queries.invalidateQueries({ queryKey: ["channels"] }));
    if (!n.fields.length) return void go(n);
    setValues({});
    setForm(n);
  };
  const close = () => {
    setError("");
    if (form) setForm(null);
    else router.back();
  };
  const problem = error ? <View style={{ marginHorizontal: space.lg, marginBottom: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: c.card, flexDirection: "row", gap: space.sm }}><Icon name="warn" size={20} color={c.red} /><T kind="small" accessibilityRole="alert" style={{ flex: 1 }}>{error}</T></View> : null;
  const ready = form?.fields.every((f) => f.optional || values[f.key]?.trim());

  return (
    <Screen bottom top={Platform.OS !== "ios"}>
      <View style={{ paddingTop: space.sm }}>
        <Bar title={form ? form.name : "Connect an account"} left={<IconButton name={form ? "back" : "close"} label={form ? "Back" : "Close"} onPress={close} />} />
      </View>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: space.sm, paddingBottom: space.huge }}>
        {problem}
        {form ? (
          <>
            <Group split={false} style={{ padding: space.lg, gap: space.md }}>
              {form.steps.map((s, i) => (
                <View key={s} style={{ flexDirection: "row", gap: space.md }}>
                  <View style={{ width: 24, height: 24, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" }}><Pixels /><T kind="mono" color="onSignal" maxFontSizeMultiplier={1.2}>{i + 1}</T></View>
                  <T kind="medium" style={{ flex: 1 }}>{s}</T>
                </View>
              ))}
              {form.open ? <Button onPress={() => void WebBrowser.openBrowserAsync(form.open!.href)}>{form.open.label}</Button> : null}
            </Group>
            <View style={{ paddingHorizontal: space.lg, paddingTop: space.xl, gap: space.lg }}>
              {form.fields.map((f) => (
                <View key={f.key} style={{ gap: space.xs }}>
                  <T kind="label">{f.optional ? `${f.label} (optional)` : f.label}</T>
                  <TextInput value={values[f.key] ?? ""} onChangeText={(v) => setValues((o) => ({ ...o, [f.key]: v }))} placeholder={f.placeholder ?? undefined} placeholderTextColor={c.gray} accessibilityLabel={f.label} secureTextEntry={f.secret} autoCapitalize="none" autoCorrect={false} spellCheck={false} selectionColor={c.mark} style={[inputType, { lineHeight: undefined, color: c.ink, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 52 }]} />
                </View>
              ))}
              <Button primary busy={busy === form.id} disabled={!ready || !!busy} onPress={() => void go(form, values)}>{form.kind === "sign_in" ? "Continue" : "Connect"}</Button>
            </View>
          </>
        ) : (
          <>
            {brands.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.sm }}>
                {brands.map((b) => (
                  <Press key={b.id} role="radio" selected={b.id === brand} label={`For ${b.name}`} onPress={() => setPicked(b.id)} style={{ minHeight: TOUCH, justifyContent: "center", paddingHorizontal: space.lg, borderRadius: radius.pill, overflow: "hidden", backgroundColor: c.card }}>
                    {b.id === brand ? <Pixels /> : null}
                    <T kind="label" color={b.id === brand ? "onSignal" : "ink"}>{b.name}</T>
                  </Press>
                ))}
              </ScrollView>
            ) : null}
            {q.isPending ? <Waiting /> : q.isError && !q.data ? <Oops text={say(q.error)} retry={() => void q.refetch()} /> : (
              <Group>
                {q.data.map((n) => <Row key={n.id} icon={<Square small><Logo network={n.id} size={20} /></Square>} title={n.name} onPress={busy ? undefined : () => choose(n)} right={busy === n.id ? <Loader size={6} label="Opening" /> : n.kind === "web" ? <Icon name="out" size={18} color={c.gray} /> : <Icon name="next" size={18} color={c.gray} />} />)}
              </Group>
            )}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
