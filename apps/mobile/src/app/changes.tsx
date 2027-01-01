import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, TextInput } from "react-native";
import { say } from "@/lib/api";
import { askForChanges } from "@/lib/decisions";
import { radius, space, useColors } from "@/ui/theme";
import { Button, inputType, Screen, T } from "@/ui/ui";

export default function Changes() {
  const router = useRouter();
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await askForChanges(id, text.trim());
      router.back();
    } catch (e) {
      setError(say(e));
      setBusy(false);
    }
  };
  return (
    <Screen top={false} bottom>
      <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.xl, paddingTop: space.xxl, gap: space.lg }}>
        <T kind="head" accessibilityRole="header">What should change?</T>
        <TextInput autoFocus multiline value={text} onChangeText={setText} placeholder="For example: use the photo with the new cups" placeholderTextColor={c.gray} accessibilityLabel="What should change" maxLength={2000} style={[inputType, { color: c.ink, minHeight: 120, textAlignVertical: "top", padding: space.lg, borderRadius: radius.md, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }]} />
        {error ? <T kind="small" color="red" accessibilityRole="alert">{error}</T> : null}
        <Button primary busy={busy} disabled={!text.trim()} onPress={send}>Send back</Button>
        <Button onPress={() => router.back()}>Cancel</Button>
      </ScrollView>
    </Screen>
  );
}
