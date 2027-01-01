import { useRouter } from "expo-router";
import { View } from "react-native";
import { useMe } from "@/lib/api";
import { usePrefs } from "@/lib/prefs";
import { Icon } from "./icons";
import { space, TOUCH } from "./theme";
import { IconButton, Press, T } from "./ui";

/** The brand being shown (null: every brand). A brand someone lost falls back to all of them. */
export function useBrand() {
  const { brand } = usePrefs();
  const list = useMe().data?.brands ?? [];
  return list.find((b) => b.id === brand) ?? null;
}

/** The top of Today, Calendar and Inbox: which brand, and a new post. */
export function BrandHead() {
  const router = useRouter();
  const me = useMe().data;
  const brand = useBrand();
  const many = (me?.brands.length ?? 0) > 1;
  const name = brand?.name ?? (many ? "All brands" : (me?.brands[0]?.name ?? me?.workspace.name ?? ""));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48, paddingLeft: space.xl, paddingRight: space.lg }}>
      <Press disabled={!many} onPress={() => router.push("/brands")} label={`${name}${many ? ", change brand" : ""}`} style={{ flexDirection: "row", alignItems: "center", gap: space.xs, minHeight: TOUCH, flexShrink: 1, opacity: 1 }}>
        <T kind="strong" numberOfLines={1}>{name}</T>
        {many ? <Icon name="down" size={17} /> : null}
      </Press>
      {me && me.role !== "client" ? <IconButton name="plus" label="New post" filled onPress={() => router.push("/new")} /> : null}
    </View>
  );
}
