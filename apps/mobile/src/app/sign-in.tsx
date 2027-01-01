import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { signIn } from "@/lib/session";
import { Figure } from "@/ui/Figure";
import { Loader, Rise } from "@/ui/pixels";
import { radius, space, useColors } from "@/ui/theme";
import { Press, T } from "@/ui/ui";

const INK = "#130F0C";
/** The yellow band from the website, filling the screen, with the capybara in its hot spring. It follows a finger. */
export default function SignIn() {
  const c = useColors();
  const inset = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(await signIn());
    setBusy(false);
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.signal }}>
      <StatusBar style="dark" />
      <View style={StyleSheet.absoluteFill}><Figure name="capybara" width="100%" height="100%" walk="loop" band field touch raise={28} /></View>
      {/* The words only take their own room, so a finger still reaches the capybara. */}
      <View pointerEvents="box-none" style={{ flex: 1, justifyContent: "space-between", paddingTop: inset.top + space.lg, paddingBottom: inset.bottom + space.sm, paddingHorizontal: space.xxl }}>
        <Image source={require("../../assets/wordmark-ink.png")} style={{ width: 160, height: 30 }} contentFit="contain" contentPosition="left" accessibilityLabel="Capybaroar" />
        <Rise style={{ gap: space.xxl }}>
          <T kind="title" color="onSignal" maxFontSizeMultiplier={1.3} style={{ fontSize: 46, lineHeight: 48, letterSpacing: -1.2 }}>Your posts, in your pocket</T>
          <View style={{ gap: space.sm }}>
            {error ? <View style={{ padding: space.md, borderRadius: radius.md, backgroundColor: "#FFFFFF" }}><T kind="small" accessibilityRole="alert" style={{ color: "#B3261E" }}>{error}</T></View> : null}
            <Press disabled={busy} onPress={go} label="Sign in" style={{ minHeight: 58, alignItems: "center", justifyContent: "center", borderRadius: radius.pill, backgroundColor: INK }}>
              {busy ? <Loader size={7} color="#FFFFFF" /> : <T kind="strong" style={{ color: "#FFFFFF", fontSize: 17 }}>Sign in</T>}
            </Press>
            <View style={{ flexDirection: "row", justifyContent: "center", gap: space.xl }}>
              {(["Privacy", "Terms"] as const).map((n) => (
                <Press key={n} role="link" onPress={() => void WebBrowser.openBrowserAsync(`https://capybaroar.com/${n.toLowerCase()}`)} style={{ minHeight: 44, justifyContent: "center" }}>
                  <T kind="small" color="onSignal">{n}</T>
                </Press>
              ))}
            </View>
          </View>
        </Rise>
      </View>
    </View>
  );
}
