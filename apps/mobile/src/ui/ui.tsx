import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Children, Fragment, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type AccessibilityRole, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { count, picture, STATUS, titleOf, when } from "@/lib/rules";
import type { Post } from "@/lib/types";
import { Figure, type FigureName } from "./Figure";
import { Icon, Logo, type IconName } from "./icons";
import { Loader, Pixels, Rise } from "./pixels";
import { font, lift, radius, space, TOUCH, useColors, type Colors } from "./theme";

const TYPE = {
  title: { fontFamily: font.title, fontSize: 34, lineHeight: 38, letterSpacing: -0.8 },
  head: { fontFamily: font.strong, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  section: { fontFamily: font.strong, fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  strong: { fontFamily: font.strong, fontSize: 16, lineHeight: 21 },
  medium: { fontFamily: font.medium, fontSize: 16, lineHeight: 21 },
  body: { fontFamily: font.body, fontSize: 17, lineHeight: 25 },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 19 },
  label: { fontFamily: font.strong, fontSize: 15, lineHeight: 20 },
  mono: { fontFamily: font.mono, fontSize: 13, lineHeight: 18 },
} satisfies Record<string, TextStyle>;

/** Words. They grow with the phone's text size. */
export function T({ kind = "body", color = "ink", style, ...p }: TextProps & { kind?: keyof typeof TYPE; color?: keyof Colors }) {
  const c = useColors();
  return <Text {...p} accessibilityRole={p.accessibilityRole ?? (kind === "title" ? "header" : undefined)} maxFontSizeMultiplier={kind === "title" ? 1.6 : 2.2} style={[TYPE[kind], { color: c[color] }, style]} />;
}
/** The same type for a TextInput. */
export const inputType = TYPE.body;

const Springy = Animated.createAnimatedComponent(Pressable);
/** Something to press: it shrinks a little on iPhone and ripples on Android. */
export function Press({ onPress, label, children, style, disabled, role = "button", selected, hint }: { onPress?: () => void; label?: string; children: ReactNode; style?: StyleProp<ViewStyle>; disabled?: boolean; role?: AccessibilityRole; selected?: boolean; hint?: string }) {
  const [down, setDown] = useState(false);
  const still = useReducedMotion();
  const small = down && !still && Platform.OS !== "android";
  return (
    <Springy
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: !!disabled, ...(selected === undefined ? {} : { selected, checked: selected }) }}
      android_ripple={{ color: "rgba(128,128,128,0.2)" }}
      style={[style, { opacity: disabled ? 0.45 : 1, transform: [{ scale: small ? 0.96 : 1 }], transitionProperty: "transform", transitionDuration: 120 }]}
    >
      {children}
    </Springy>
  );
}

export function Button({ children, onPress, primary, busy, disabled, style }: { children: string; onPress: () => void; primary?: boolean; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Press onPress={onPress} disabled={disabled || busy} label={children} style={[s.button, { backgroundColor: primary ? c.ink : c.card, borderColor: primary ? c.ink : c.line }, style]}>
      {busy ? <Loader size={7} color={primary ? c.onInk : c.ink} /> : <T kind="strong" color={primary ? "onInk" : "ink"} style={{ textAlign: "center" }}>{children}</T>}
    </Press>
  );
}

export function IconButton({ name, label, onPress, filled, color, disabled }: { name: IconName; label: string; onPress: () => void; filled?: boolean; color?: string; disabled?: boolean }) {
  const c = useColors();
  return (
    <Press onPress={onPress} label={label} disabled={disabled} style={[s.iconButton, filled && { backgroundColor: c.well }]}>
      <Icon name={name} color={color} />
    </Press>
  );
}

/** The top of a screen you went into: back, a title, and one thing on the right. */
export function Bar({ title, right, left, close }: { title?: string; right?: ReactNode; left?: ReactNode; close?: boolean }) {
  const router = useRouter();
  const go = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <View style={s.bar}>
      <View style={s.barSide}>{left ?? <IconButton name={close ? "close" : "back"} label={close ? "Close" : "Back"} onPress={go} />}</View>
      <T kind="strong" numberOfLines={1} accessibilityRole="header" style={{ flexShrink: 1, textAlign: "center" }}>{title}</T>
      <View style={[s.barSide, { alignItems: "flex-end" }]}>{right}</View>
    </View>
  );
}

export function Screen({ children, bottom, top = true }: { children: ReactNode; bottom?: boolean; top?: boolean }) {
  const c = useColors();
  const i = useSafeAreaInsets();
  return <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: top ? i.top : 0, paddingBottom: bottom ? i.bottom : 0 }}>{children}</View>;
}

/** Things that belong together, on one card with a hairline between them. */
export function Group({ children, style, split = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; split?: boolean }) {
  const c = useColors();
  const all = Children.toArray(children);
  return (
    <View style={[{ marginHorizontal: space.lg, borderRadius: radius.lg, backgroundColor: c.card, overflow: "hidden" }, lift, style]}>
      {split ? all.map((x, i) => <Fragment key={i}>{i ? <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line, marginHorizontal: space.lg }} /> : null}{x}</Fragment>) : children}
    </View>
  );
}

/** A name's first letter on a tile, with the network in its corner. */
export function Face({ name, network, size = 44, round }: { name: string; network?: string; size?: number; round?: boolean }) {
  const c = useColors();
  return (
    <View style={{ width: size, height: size }}>
      <View style={[s.center, { width: size, height: size, borderRadius: round ? size / 2 : radius.sm + 2, backgroundColor: c.well }]}>
        <T kind="strong" maxFontSizeMultiplier={1.2}>{(name.trim()[0] ?? "?").toUpperCase()}</T>
      </View>
      {network ? <View style={[s.center, { position: "absolute", right: -5, bottom: -5, width: 24, height: 24, borderRadius: 7, backgroundColor: c.card }]}><Logo network={network} size={16} /></View> : null}
    </View>
  );
}

/** A row that opens something, or only shows it. It lives in a Group. */
export function Row({ icon, title, sub, onPress, right, hot, lines = 1 }: { icon?: ReactNode; title: string; sub?: ReactNode; onPress?: () => void; right?: ReactNode; hot?: boolean; lines?: number }) {
  const c = useColors();
  const inside = (
    <>
      {icon}
      <View style={{ flex: 1, gap: 1 }}>
        <T kind="strong" numberOfLines={lines}>{title}</T>
        {typeof sub === "string" ? <T kind="small" color="gray" numberOfLines={2}>{sub}</T> : sub}
      </View>
      {right ?? (onPress ? <Icon name="next" size={18} color={c.gray} /> : null)}
    </>
  );
  const style = [s.row, hot && { backgroundColor: c.soft }];
  return onPress ? <Press onPress={onPress} style={style}>{inside}</Press> : <View style={style}>{inside}</View>;
}

/** The square a row's icon sits in. */
export const Square = ({ children, small }: { children: ReactNode; small?: boolean }) => {
  const c = useColors();
  return <View style={[s.thumb, s.center, small && { width: 36, height: 36 }, { backgroundColor: c.well }]}>{children}</View>;
};

export function Thumb({ post, size = 44 }: { post: Pick<Post, "media">; size?: number }) {
  const c = useColors();
  const m = post.media[0];
  const src = picture(m);
  return src ? (
    <Image source={src} style={{ width: size, height: size, borderRadius: radius.sm, backgroundColor: c.well }} contentFit="cover" accessibilityLabel={m?.alt ?? undefined} recyclingKey={m?.id} />
  ) : (
    <View style={[s.center, { width: size, height: size, borderRadius: radius.sm, backgroundColor: c.well }]}>
      <Icon name={m ? "photo" : "more"} size={20} color={c.gray} />
    </View>
  );
}

const networksOf = (p: Post) => [...new Set(p.channels.map((ch) => ch.network))];
export function Logos({ post, max = 3 }: { post: Post; max?: number }) {
  const all = networksOf(post);
  return (
    <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }} accessible accessibilityLabel={count(post.channels.length, "account")}>
      {all.slice(0, max).map((n) => <Logo key={n} network={n} />)}
      {all.length > max ? <T kind="mono" color="gray">+{all.length - max}</T> : null}
    </View>
  );
}

export const NetworkLogos = ({ networks }: { networks: string[] }) => <View style={{ flexDirection: "row", gap: 6 }}>{[...new Set(networks)].slice(0, 3).map((n) => <Logo key={n} network={n} />)}</View>;

/** A yellow count. */
export const Count = ({ n }: { n: number }) => <View style={{ minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 6, overflow: "hidden", alignItems: "center", justifyContent: "center" }}><Pixels /><T kind="mono" color="onSignal" maxFontSizeMultiplier={1.2}>{n}</T></View>;

/** A square mark and a word. */
export function State({ status, after }: { status: Post["status"]; after?: string }) {
  const c = useColors();
  const { word, tone } = STATUS[status];
  const color = { gray: c.idle, yellow: c.signal, green: c.green, red: c.red }[tone];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
      <View style={{ width: 8, height: 8, backgroundColor: color, borderWidth: tone === "yellow" ? StyleSheet.hairlineWidth : 0, borderColor: c.mark }} />
      <T kind="small" color="gray" style={{ flexShrink: 1 }}>{after ? `${word}, ${after}` : word}</T>
    </View>
  );
}

export function PostRow({ post, tz, onPress, state }: { post: Post; tz: string; onPress: () => void; state?: string }) {
  return <Row icon={<Thumb post={post} size={52} />} title={titleOf(post)} sub={state === undefined ? (post.publish_at ? when(post.publish_at, tz) : "No time yet") : <State status={post.status} after={state} />} onPress={onPress} right={<Logos post={post} />} hot={post.status === "review"} />;
}

/** While reading, when it failed (with a way to try again), or nothing there. */
export function Waiting() {
  return <View style={[s.center, { paddingVertical: 48 }]}><Loader size={10} label="Loading" /></View>;
}
export function Oops({ text, retry }: { text: string; retry: () => void }) {
  return (
    <Empty figure="query" title={text} alert>
      <Button onPress={retry}>Try again</Button>
    </Empty>
  );
}
/** Nothing here: a figure, a few words, and the way on when there is one. */
export function Empty({ figure, title, children, small, alert }: { figure: FigureName; title: string; children?: ReactNode; small?: boolean; alert?: boolean }) {
  return (
    <Rise style={{ alignItems: "center", gap: space.lg, paddingHorizontal: space.xxl, paddingVertical: small ? space.lg : space.huge }}>
      <Figure name={figure} width={small ? 180 : 260} />
      <T kind={alert ? "strong" : small ? "strong" : "head"} accessibilityRole={alert ? "alert" : undefined} style={{ textAlign: "center" }}>{title}</T>
      {children}
    </Rise>
  );
}
export function Section({ children, action, onAction }: { children: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: TOUCH, marginTop: space.md, paddingHorizontal: space.xl }}>
      <T kind="section" accessibilityRole="header" style={{ flexShrink: 1 }}>{children}</T>
      {action && onAction ? <Press onPress={onAction} style={{ minHeight: TOUCH, justifyContent: "center", paddingLeft: space.md }}><T kind="label" color="gray">{action}</T></Press> : null}
    </View>
  );
}

/** Two or three choices side by side. */
export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", backgroundColor: c.well, borderRadius: radius.md, padding: 3 }} accessibilityRole="tablist">
      {options.map((o) => (
        <Press key={o.value} role="tab" selected={o.value === value} label={o.label} onPress={() => onChange(o.value)} style={[s.segment, o.value === value && { backgroundColor: c.card }]}>
          <T kind="label" color={o.value === value ? "ink" : "gray"}>{o.label}</T>
        </Press>
      ))}
    </View>
  );
}

export const s = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  button: { minHeight: 50, paddingVertical: space.md, paddingHorizontal: space.xl, borderRadius: radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  iconButton: { width: TOUCH, height: TOUCH, borderRadius: TOUCH / 2, alignItems: "center", justifyContent: "center" },
  bar: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingHorizontal: space.sm, gap: space.sm },
  barSide: { flex: 1, flexBasis: 0, minWidth: TOUCH, alignItems: "flex-start" },
  row: { flexDirection: "row", alignItems: "center", gap: space.md, minHeight: 62, paddingVertical: space.md, paddingHorizontal: space.lg },
  thumb: { width: TOUCH, height: TOUCH, borderRadius: radius.sm },
  segment: { flex: 1, minHeight: 38, alignItems: "center", justifyContent: "center", borderRadius: 9 },
});
