import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { useMe } from "@/lib/api";
import { APP_URL } from "@/lib/config";
import { signIn, signOut } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Icon, type IconName } from "@/ui/icons";
import { space, TAB_BAR, useColors } from "@/ui/theme";
import { Button, Face, Group, Row, Screen, Section, Square, T } from "@/ui/ui";

const ROLES = { owner: "Owner", admin: "Admin", editor: "Editor", client: "Client" } as const;
const open = (url: string) => void WebBrowser.openBrowserAsync(url);

export default function More() {
  const router = useRouter();
  const c = useColors();
  const me = useMe().data;
  const [busy, setBusy] = useState<"" | "switch" | "out">("");
  const another = async () => {
    setBusy("switch");
    const problem = await signIn();
    if (problem) toast({ text: problem, bad: true });
    setBusy("");
  };
  const out = async () => {
    setBusy("out");
    await signOut();
  };
  const tile = (name: IconName) => <Square small><Icon name={name} size={19} /></Square>;
  const away = <Icon name="out" size={18} color={c.gray} />;
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: space.lg, paddingBottom: TAB_BAR + space.xl }}>
        <T kind="title" style={{ paddingHorizontal: space.xl, paddingBottom: space.lg }}>More</T>
        <Group>
          <Row icon={<Face name={me?.workspace.name ?? ""} size={52} />} title={me?.workspace.name ?? ""} sub={me ? ROLES[me.role] : ""} />
          <Row icon={tile("swap")} title={busy === "switch" ? "Opening sign-in" : "Use another workspace"} sub="You’ll sign in again and pick it" onPress={busy ? undefined : another} />
        </Group>
        <Section>Settings</Section>
        <Group>
          <Row icon={tile("bell")} title="Alerts" onPress={() => router.push("/alerts")} />
          <Row icon={tile("user")} title="Account" sub="Password, two-step sign-in, delete account" onPress={() => open(`${APP_URL}/settings?tab=account`)} right={away} />
        </Group>
        <Section>Help</Section>
        <Group>
          <Row icon={tile("help")} title="Help guides" onPress={() => open("https://docs.capybaroar.com")} right={away} />
          <Row icon={tile("mail")} title="Email us" onPress={() => void Linking.openURL("mailto:hello@capybaroar.com").catch(() => toast({ text: "No mail app here. Write to hello@capybaroar.com", bad: true }))} right={away} />
          <Row icon={tile("lock")} title="Privacy" onPress={() => open("https://capybaroar.com/privacy")} right={away} />
          <Row icon={tile("page")} title="Terms" onPress={() => open("https://capybaroar.com/terms")} right={away} />
        </Group>
        <View style={{ padding: space.lg, paddingTop: space.xxl, gap: space.lg }}>
          <Button busy={busy === "out"} onPress={out}>Sign out</Button>
          <T kind="mono" color="gray" style={{ textAlign: "center" }}>Version {Constants.expoConfig?.version}</T>
        </View>
      </ScrollView>
    </Screen>
  );
}
