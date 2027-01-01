import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { ScrollView } from "react-native";
import { useMe } from "@/lib/api";
import { setPrefs } from "@/lib/prefs";
import { useBrand } from "@/ui/BrandHead";
import { Icon } from "@/ui/icons";
import { space } from "@/ui/theme";
import { Face, Group, Row, Screen, Square, T } from "@/ui/ui";

export default function Brands() {
  const router = useRouter();
  const on = useBrand()?.id ?? null;
  const list = useMe().data?.brands ?? [];
  const pick = (brand: string | null) => {
    void Haptics.selectionAsync().catch(() => {});
    setPrefs({ brand });
    router.back();
  };
  return (
    <Screen top={false}>
      <ScrollView contentContainerStyle={{ paddingTop: space.xxl, paddingBottom: space.huge }}>
        <T kind="head" accessibilityRole="header" style={{ paddingHorizontal: space.xl, paddingBottom: space.lg }}>Which brand?</T>
        <Group>{[{ id: null, name: "All brands" }, ...list].map((b) => <Row key={b.id ?? "all"} icon={b.id ? <Face name={b.name} size={36} /> : <Square small><Icon name="grid" size={19} /></Square>} title={b.name} onPress={() => pick(b.id)} right={on === b.id ? <Icon name="check" /> : <></>} />)}</Group>
      </ScrollView>
    </Screen>
  );
}
