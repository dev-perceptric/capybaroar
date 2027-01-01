import { View } from "react-native";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { clearToast, useToast } from "@/lib/toast";
import { Icon } from "./icons";
import { radius, space, useColors } from "./theme";
import { Press, T } from "./ui";

/** A short note, always dark so it stands out on a photo. It floats at `bottom`, or takes its own place without one. */
export function ToastView({ bottom }: { bottom?: number }) {
  const c = useColors();
  const t = useToast();
  if (!t) return null;
  return (
    <Animated.View key={t.text} entering={FadeIn.duration(150).reduceMotion(ReduceMotion.System)} exiting={FadeOut.duration(150)} style={{ ...(bottom === undefined ? { marginBottom: space.md } : { position: "absolute", left: space.lg, right: space.lg, bottom }), backgroundColor: "#130F0C", borderRadius: radius.md, borderWidth: 1, borderColor: "#4A443F", flexDirection: "row", alignItems: "center", gap: space.sm, paddingLeft: space.lg, minHeight: 52 }}>
      <Icon name={t.bad ? "warn" : "check"} size={19} color={t.bad ? "#FF8A80" : "#FFFFFF"} />
      <View style={{ flex: 1, paddingVertical: space.sm }}><T kind="small" style={{ color: "#FFFFFF" }}>{t.text}</T></View>
      <Press onPress={t.action?.run ?? clearToast} label={t.action?.label ?? "Close"} style={{ minHeight: 52, minWidth: 52, paddingHorizontal: space.lg, justifyContent: "center", alignItems: "center" }}>
        {t.action ? <T kind="label" style={{ color: c.signal }}>{t.action.label}</T> : <Icon name="close" size={18} color="#FFFFFF" />}
      </Press>
    </Animated.View>
  );
}
