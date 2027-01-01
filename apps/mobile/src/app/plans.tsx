import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { say, useMe, usePlan } from "@/lib/api";
import { planLine } from "@/lib/rules";
import { buy, managePlan, prices, restore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { PlanInfo } from "@/lib/types";
import { Figure } from "@/ui/Figure";
import { Icon } from "@/ui/icons";
import { Burst, Pixels, Rise } from "@/ui/pixels";
import { Problem } from "@/ui/Problem";
import { lift, radius, space, TOUCH, useColors } from "@/ui/theme";
import { Bar, Button, Group, Oops, Press, Screen, T, Waiting } from "@/ui/ui";

const open = (url: string) => void WebBrowser.openBrowserAsync(url);

/** The workspace's plan. Without one, the plans to buy through the App Store; with one, what it has. */
export default function Plans() {
  const router = useRouter();
  const tz = useMe().data?.workspace.timezone ?? "UTC";
  const q = usePlan();
  const info = q.data;
  const sells = !!info?.can_buy;
  const cost = useQuery({ queryKey: ["prices"], queryFn: () => prices(info!.plans.map((p) => p.product_id)), enabled: sells, staleTime: 3600000, retry: 1 });
  const [picked, setPicked] = useState("pro");
  const [busy, setBusy] = useState<"" | "buy" | "restore" | "manage">("");
  const [error, setError] = useState("");
  const [won, setWon] = useState(false);
  // Only what the App Store has a price for can be bought.
  const shown = sells && cost.data ? info.plans.filter((p) => cost.data[p.product_id]) : [];
  const plan = shown.find((p) => p.id === picked) ?? shown[0];

  const get = async () => {
    if (!info || !plan) return;
    if (plan.problem) return setError(plan.problem);
    setError("");
    setBusy("buy");
    const problem = await buy(plan.product_id, info.account_token);
    const now = problem ? null : (await q.refetch()).data;
    setBusy("");
    if (problem) setError(problem);
    else if (now?.plan.billed_by === "apple") setWon(true);
  };
  const back = async () => {
    setBusy("restore");
    const said = await restore();
    setBusy("");
    if (said) toast(said);
  };
  const manage = async () => {
    setBusy("manage");
    await managePlan().catch(() => toast({ text: "Couldn’t open your subscriptions. They’re in Settings, under your name.", bad: true }));
    setBusy("");
  };

  const line = info ? planLine(info.plan, tz) : null;
  return (
    <Screen bottom top={Platform.OS !== "ios"}>
      <View style={{ paddingTop: space.sm }}><Bar close title="Plan" /></View>
      {!info || !line ? (
        q.isError ? <Oops text={say(q.error)} retry={() => void q.refetch()} /> : <Waiting />
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingTop: space.sm, paddingBottom: space.xl, gap: space.md }}>
            <Hero title={line.title} line={line.line} />
            {won ? <Burst key="won" style={{ left: "50%", top: 120 }} /> : null}
            {error ? <Problem text={error} /> : null}
            {!sells ? (
              <>
                {info.plan.facts.length ? <Group split={false} style={{ padding: space.lg }}><Facts list={info.plan.facts} /></Group> : null}
                {info.can_manage ? null : info.plan.ended || info.plan.trial_days ? <T kind="medium" style={{ textAlign: "center", paddingHorizontal: space.xxl, paddingTop: space.sm }}>An owner or admin can pick a plan</T> : null}
              </>
            ) : cost.isPending ? (
              <Waiting />
            ) : !shown.length ? (
              <Oops text="Couldn’t load prices from the App Store" retry={() => void cost.refetch()} />
            ) : (
              <View accessibilityRole="radiogroup" style={{ gap: space.md }}>
                {shown.map((p) => <Choice key={p.id} plan={p} price={cost.data![p.product_id]!} on={p.id === plan?.id} onPress={busy ? undefined : () => (setPicked(p.id), setError(""))} />)}
              </View>
            )}
          </ScrollView>
          <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.xs }}>
            {sells && plan ? <Button primary busy={busy === "buy"} disabled={!!busy} onPress={() => void get()}>{`Get ${plan.name}`}</Button> : null}
            {info.plan.billed_by === "apple" && info.can_manage ? <Button primary={!won} busy={busy === "manage"} disabled={!!busy} onPress={() => void manage()}>Change or cancel</Button> : null}
            {won ? <Button primary onPress={() => router.back()}>Done</Button> : null}
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: space.xl }}>
              {sells ? <Small label={busy === "restore" ? "Looking" : "Restore purchases"} onPress={busy ? undefined : () => void back()} /> : null}
              <Small label="Terms" onPress={() => open("https://capybaroar.com/terms")} />
              <Small label="Privacy" onPress={() => open("https://capybaroar.com/privacy")} />
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

const Small = ({ label, onPress }: { label: string; onPress?: () => void }) => <Press onPress={onPress} label={label} role={label === "Restore purchases" || label === "Looking" ? "button" : "link"} style={{ minHeight: TOUCH, justifyContent: "center" }}><T kind="small" color="gray">{label}</T></Press>;

/** Where they stand, on the yellow with the capybara. */
function Hero({ title, line }: { title: string; line: string | null }) {
  const c = useColors();
  return (
    <Rise style={{ marginHorizontal: space.lg, borderRadius: radius.lg, overflow: "hidden", minHeight: 132, justifyContent: "center", backgroundColor: c.signal }}>
      <Pixels />
      <View style={{ position: "absolute", right: -14, bottom: -6 }}><Figure name="capybara" width={164} band /></View>
      <View style={{ width: "60%", padding: space.xl, paddingRight: 0, gap: space.sm }}>
        <T kind="title" color="onSignal" maxFontSizeMultiplier={1.3} style={{ fontSize: 28, lineHeight: 31 }}>{title}</T>
        {line ? <T kind="small" color="onSignal" maxFontSizeMultiplier={1.6}>{line}</T> : null}
      </View>
    </Rise>
  );
}

const Facts = ({ list }: { list: string[] }) => (
  <View style={{ gap: space.sm }}>
    {list.map((f) => <View key={f} style={{ flexDirection: "row", gap: space.sm }}><Icon name="check" size={18} /><T kind="small" style={{ flex: 1 }}>{f}</T></View>)}
  </View>
);

/** One plan to pick: its name, what the App Store charges, and what comes with it once it's picked. */
function Choice({ plan, price, on, onPress }: { plan: PlanInfo["plans"][number]; price: string; on: boolean; onPress?: () => void }) {
  const c = useColors();
  return (
    <Press onPress={onPress} role="radio" selected={on} label={`${plan.name}, ${price} a month. ${plan.facts.join(", ")}`} style={[{ marginHorizontal: space.lg, padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: on ? c.soft : c.card, borderWidth: 1.5, borderColor: on ? c.softLine : c.card }, lift]}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: space.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View style={{ width: 22, height: 22, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: on ? 0 : 1.5, borderColor: c.idle }}>{on ? <><Pixels /><View><Icon name="check" size={16} color={c.onSignal} /></View></> : null}</View>
          <T kind="strong">{plan.name}</T>
        </View>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: space.xs }}>
          <T kind="title" accessibilityRole="text" style={{ fontSize: 28, lineHeight: 34 }}>{price}</T>
          <T kind="small" color="gray">/ month</T>
        </View>
      </View>
      {on ? <Facts list={plan.facts} /> : <T kind="small" color="gray">{plan.facts.slice(0, 3).map((f, i) => (i ? f.toLowerCase() : f)).join(", ")}</T>}
    </Press>
  );
}
