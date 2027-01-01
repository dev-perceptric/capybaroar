import { useRouter } from "expo-router";
import { View } from "react-native";
import { aboutPlan } from "@/lib/rules";
import { Icon } from "./icons";
import { radius, space, useColors } from "./theme";
import { Button, T } from "./ui";

/** What went wrong, on its own card. When the plan is the reason, the way to the plans is right there. */
export function Problem({ text }: { text: string }) {
  const c = useColors();
  const router = useRouter();
  return (
    <View style={{ marginHorizontal: space.lg, marginTop: space.sm, marginBottom: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: c.card, gap: space.md }}>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        <Icon name="warn" size={20} color={c.red} />
        <T kind="small" accessibilityRole="alert" style={{ flex: 1 }}>{text}</T>
      </View>
      {aboutPlan(text) ? <Button primary onPress={() => router.push("/plans")}>See plans</Button> : null}
    </View>
  );
}
