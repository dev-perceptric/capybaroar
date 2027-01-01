import { useRouter } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { say, useChannels, useMe } from "@/lib/api";
import { connect } from "@/lib/connect";
import { inBrand } from "@/lib/rules";
import { toast } from "@/lib/toast";
import type { Channel } from "@/lib/types";
import { useBrand } from "@/ui/BrandHead";
import { Logo } from "@/ui/icons";
import { space, useColors } from "@/ui/theme";
import { Bar, Button, Empty, Group, IconButton, Oops, Row, Screen, Section, Square, Waiting } from "@/ui/ui";

/** The social accounts posts go to: the ones to sign in to again first, and a way to add more. */
export default function Accounts() {
  const router = useRouter();
  const c = useColors();
  const q = useChannels(true);
  const brands = useMe().data?.brands ?? [];
  const brand = useBrand()?.id ?? null;
  const [busy, setBusy] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await q.refetch();
    setPulling(false);
  };
  const again = async (x: Channel) => {
    setBusy(x.id);
    const problem = await connect(x.network, x.brand_id);
    if (problem) toast({ text: problem, bad: true });
    setBusy(null);
  };
  const add = () => router.push("/connect");
  const all = inBrand(q.data ?? [], brand);
  const broken = all.filter((x) => x.status === "reconnect");
  const fine = all.filter((x) => x.status === "active");
  const groups = [...brands.map((b) => ({ id: b.id as string | null, name: b.name })), { id: null, name: "No brand" }].map((b) => ({ ...b, list: fine.filter((x) => x.brand_id === b.id) })).filter((g) => g.list.length);
  const row = (x: Channel) => (
    <Row key={x.id} icon={<Square small><Logo network={x.network} size={20} /></Square>} title={x.name} sub={x.network_name} right={x.status === "reconnect" ? <Button busy={busy === x.id} disabled={!!busy} onPress={() => void again(x)} style={{ minHeight: 44, paddingVertical: 0, paddingHorizontal: space.lg }}>Reconnect</Button> : <></>} />
  );
  return (
    <Screen>
      <Bar title="Connected accounts" right={<IconButton name="plus" label="Connect an account" onPress={add} />} />
      <ScrollView contentContainerStyle={{ paddingTop: space.sm, paddingBottom: space.huge }} refreshControl={<RefreshControl refreshing={pulling} onRefresh={pull} tintColor={c.gray} />}>
        {q.isPending ? (
          <Waiting />
        ) : q.isError && !q.data ? (
          <Oops text={say(q.error)} retry={() => void q.refetch()} />
        ) : !all.length ? (
          <Empty figure="plug" title="No accounts yet"><Button primary onPress={add}>Connect an account</Button></Empty>
        ) : (
          <>
            {broken.length ? <View><Section>Sign in again</Section><Group>{broken.map(row)}</Group></View> : null}
            {groups.map((g) => <View key={g.id ?? "none"}><Section>{groups.length > 1 || brands.length > 1 ? g.name : "Connected"}</Section><Group>{g.list.map(row)}</Group></View>)}
            <Button primary style={{ marginHorizontal: space.lg, marginTop: space.xxl }} onPress={add}>Connect an account</Button>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
