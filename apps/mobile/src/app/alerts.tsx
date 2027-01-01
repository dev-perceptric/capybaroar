import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import { AppState, ScrollView, Switch } from "react-native";
import { say, useMe } from "@/lib/api";
import { getPrefs, setPrefs, usePrefs } from "@/lib/prefs";
import { alertState, syncAlerts, turnOnAlerts } from "@/lib/push";
import { ALERT_NAMES, alertsFor } from "@/lib/rules";
import { toast } from "@/lib/toast";
import type { AlertType } from "@/lib/types";
import { space, useColors } from "@/ui/theme";
import { Bar, Button, Group, Row, Screen, T } from "@/ui/ui";

export default function Alerts() {
  const c = useColors();
  const me = useMe().data;
  const { alerts } = usePrefs();
  const [state, setState] = useState<"on" | "ask" | "off" | null>(null);
  useEffect(() => {
    const look = () => void alertState().then(setState).catch(() => {});
    look();
    // Coming back from the iPhone's Settings.
    const sub = AppState.addEventListener("change", (s) => s === "active" && look());
    return () => sub.remove();
  }, []);
  const turnOn = async () => {
    try {
      if (state === "off") return void (await Linking.openSettings());
      setState(await turnOnAlerts());
    } catch (e) {
      toast({ text: say(e), bad: true });
    }
  };
  const flip = async (a: AlertType, on: boolean) => {
    const before = getPrefs().alerts;
    setPrefs({ alerts: on ? [...before, a] : before.filter((x) => x !== a) });
    try {
      await syncAlerts();
    } catch (e) {
      setPrefs({ alerts: before });
      toast({ text: say(e), bad: true });
    }
  };
  return (
    <Screen>
      <Bar title="Alerts" />
      <ScrollView contentContainerStyle={{ paddingTop: space.sm, paddingBottom: space.huge }}>
        {state === "ask" || state === "off" ? (
          <Group split={false} style={{ padding: space.lg, gap: space.md, marginBottom: space.lg }}>
            <T>{state === "off" ? "Alerts are off for Capybaroar in your iPhone’s Settings." : "Alerts are off on this phone."}</T>
            <Button primary onPress={turnOn}>{state === "off" ? "Open Settings" : "Turn on alerts"}</Button>
          </Group>
        ) : null}
        {me ? <Group>{alertsFor(me).map((a) => <Row key={a} title={ALERT_NAMES[a]} right={<Switch accessibilityLabel={ALERT_NAMES[a]} value={state === "on" && alerts.includes(a)} disabled={state !== "on"} onValueChange={(on) => void flip(a, on)} trackColor={{ true: c.signal, false: c.line }} ios_backgroundColor={c.line} thumbColor="#FFFFFF" />} />)}</Group> : null}
        <T kind="small" color="gray" style={{ padding: space.xl }}>Alerts never show a post’s words, so they’re safe on a locked screen.</T>
      </ScrollView>
    </Screen>
  );
}
