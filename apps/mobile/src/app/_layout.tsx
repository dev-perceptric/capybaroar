import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Newsreader_300Light } from "@expo-google-fonts/newsreader/300Light";
import { focusManager, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { queries, useMe } from "@/lib/api";
import { loadPrefs } from "@/lib/prefs";
import { onAlertTap, syncAlerts } from "@/lib/push";
import { alertRoute } from "@/lib/rules";
import { watchStore } from "@/lib/store";
import { loadSession, useSignedIn } from "@/lib/session";
import { useUpdates } from "@/lib/updates";
import { TAB_BAR, useColors } from "@/ui/theme";
import { ToastView } from "@/ui/ToastView";

void SplashScreen.preventAutoHideAsync();
// Coming back to the app reads what's old again.
AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));

export default function Root() {
  const [fonts, fontError] = useFonts({ Newsreader_300Light, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, IBMPlexMono_500Medium });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    void Promise.all([loadPrefs(), loadSession()]).finally(() => setReady(true));
  }, []);
  const show = ready && (fonts || !!fontError);
  useEffect(() => {
    if (show) void SplashScreen.hideAsync();
  }, [show]);
  if (!show) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queries}>
          <Screens />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const c = useColors();
  const signedIn = !!useSignedIn();
  const inset = useSafeAreaInsets();
  const at = useSegments()[0] as string | undefined;
  useUpdates(at);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="auto" />
      {signedIn ? <Alerts /> : null}
      {signedIn ? <Store /> : null}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="review" />
          <Stack.Screen name="thread" />
          <Stack.Screen name="post/[id]" />
          <Stack.Screen name="alerts" />
          <Stack.Screen name="accounts" />
          <Stack.Screen name="connect" options={{ presentation: "modal" }} />
          <Stack.Screen name="plans" options={{ presentation: "modal" }} />
          <Stack.Screen name="new" options={{ presentation: "modal" }} />
          <Stack.Screen name="brands" options={{ presentation: "formSheet", sheetAllowedDetents: [0.5, 1], sheetGrabberVisible: true }} />
          <Stack.Screen name="changes" options={{ presentation: "formSheet", sheetAllowedDetents: [0.6, 1], sheetGrabberVisible: true }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" options={{ animation: "fade" }} />
        </Stack.Protected>
      </Stack>
      {/* Above the tab bar, a post's buttons and the reply box. Approve shows it in its own place, over nothing. */}
      {at === "review" || at === "changes" ? null : <ToastView bottom={inset.bottom + (at === "(tabs)" ? TAB_BAR : at === "post" ? 88 : at === "thread" ? 150 : 24)} />}
    </View>
  );
}

/** Takes purchases that finish while no screen waits for them. Clients never see plans. */
function Store() {
  const role = useMe().data?.role;
  const team = !!role && role !== "client";
  useEffect(() => (team ? watchStore() : undefined), [team]);
  return null;
}

/** Keeps this phone on the alert list, and opens the right screen when an alert is tapped. */
function Alerts() {
  const router = useRouter();
  const workspace = useMe().data?.workspace.id;
  useEffect(() => {
    if (!workspace) return;
    syncAlerts().catch((e) => console.warn("[alerts]", e instanceof Error ? e.message : e));
    return onAlertTap((data) => {
      void queries.invalidateQueries();
      router.push(alertRoute(data, workspace) as never);
    });
  }, [workspace, router]);
  return null;
}
