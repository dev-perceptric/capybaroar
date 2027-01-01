import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { ScrollView, useColorScheme, View } from "react-native";
import { signIn } from "@/lib/session";
import { space } from "@/ui/theme";
import { Button, Press, Screen, T } from "@/ui/ui";

export default function SignIn() {
  const dark = useColorScheme() === "dark";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(await signIn());
    setBusy(false);
  };
  return (
    <Screen bottom>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: space.xxl, justifyContent: "space-between", gap: space.huge }}>
        <Image source={dark ? require("../../assets/wordmark-dark.png") : require("../../assets/wordmark.png")} style={{ width: 170, height: 30 }} contentFit="contain" contentPosition="left" accessibilityLabel="Capybaroar" />
        <View style={{ gap: space.md }}>
          <T kind="title">Your posts, in your pocket</T>
          <T color="gray">Approve posts, answer comments and see what goes out next.</T>
        </View>
        <View style={{ gap: space.md }}>
          {error ? <T kind="small" color="red" accessibilityRole="alert">{error}</T> : null}
          <Button primary busy={busy} onPress={go}>Sign in</Button>
          <T kind="small" color="gray" style={{ textAlign: "center" }}>Use the same account as on the web.</T>
          <View style={{ flexDirection: "row", justifyContent: "center", gap: space.xl }}>
            {(["Privacy", "Terms"] as const).map((n) => (
              <Press key={n} role="link" onPress={() => void WebBrowser.openBrowserAsync(`https://capybaroar.com/${n.toLowerCase()}`)} style={{ minHeight: 44, justifyContent: "center" }}>
                <T kind="small">{n}</T>
              </Press>
            ))}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
