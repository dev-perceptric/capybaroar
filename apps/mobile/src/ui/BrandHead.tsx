import { useRouter } from "expo-router";
import { View } from "react-native";
import { useMe } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";
import { Icon } from "./icons";
import { lift, radius, space, TOUCH, useColors } from "./theme";
import { Press, T } from "./ui";

/** The brand being shown (null: every brand). A brand someone lost falls back to all of them. */
export function useBrand() {
  const { brand } = usePrefs();
  const list = useMe().data?.brands ?? [];
  return list.find((b) => b.id === brand) ?? null;
}

/** The top of a tab: its title, and which brand is showing. `over` is a line above a long title. */
export function Head({ title, over }: { title: string; over?: string }) {
  const c = useColors();
  const router = useRouter();
  const me = useMe().data;
  const brand = useBrand();
  const many = (me?.brands.length ?? 0) > 1;
  const name = brand?.name ?? (many ? "All brands" : (me?.brands[0]?.name ?? me?.workspace.name ?? ""));
  const words = <T kind="title" style={{ flexShrink: 1 }}>{title}</T>;
  return (
    <View style={{ paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.md, gap: space.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.md, minHeight: TOUCH }}>
        {over ? <T kind="medium" color="gray" style={{ flexShrink: 1 }}>{over}</T> : words}
        {many ? (
          <Press onPress={() => router.push("/brands")} label={`${name}, change brand`} style={[{ flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: TOUCH, maxWidth: 190, paddingLeft: space.lg, paddingRight: space.md, borderRadius: radius.pill, backgroundColor: c.card }, lift]}>
            <T kind="label" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T>
            <Icon name="down" size={17} color={c.gray} />
          </Press>
        ) : name && over ? (
          <T kind="medium" color="gray" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T>
        ) : null}
      </View>
      {over ? words : null}
    </View>
  );
}
