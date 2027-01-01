import { useEffect, useMemo, type ReactNode } from "react";
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { useColors } from "./theme";

// The web app's pixel look: the dithered yellow, the four-pixel loader and the burst when a post is approved. They move
// in steps, like the line figures.

/** Fills its parent with the dithered yellow. */
export const Pixels = () => <Image source={require("../../assets/pixels.png")} resizeMode="repeat" accessibilityElementsHidden importantForAccessibility="no" style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} />;

const ORDER = [0, 1, 3, 2];
function Dot({ t, n, size, color }: { t: SharedValue<number>; n: number; size: number; color: string }) {
  const blink = useAnimatedStyle(() => ({ opacity: (t.get() - n * 0.125 + 1) % 1 < 0.5 ? 1 : 0.2 }));
  return <Animated.View style={[{ width: size, height: size, backgroundColor: color }, blink]} />;
}
/** Four pixels blinking in turn. */
export function Loader({ size = 6, color, label }: { size?: number; color?: string; label?: string }) {
  const c = useColors();
  const t = useSharedValue(0);
  useEffect(() => t.set(withRepeat(withTiming(1, { duration: 1200, easing: Easing.linear, reduceMotion: ReduceMotion.Never }), -1, false, undefined, ReduceMotion.Never)), [t]);
  const gap = Math.round(size / 3);
  return (
    <View accessible={!!label} accessibilityRole={label ? "progressbar" : undefined} accessibilityLabel={label} style={{ width: size * 2 + gap, flexDirection: "row", flexWrap: "wrap", gap }}>
      {ORDER.map((n, i) => <Dot key={i} t={t} n={n} size={size} color={color ?? c.ink} />)}
    </View>
  );
}

type Bit = { x: number; y: number; size: number; ink: boolean };
function Piece({ t, bit }: { t: SharedValue<number>; bit: Bit }) {
  const fly = useAnimatedStyle(() => {
    const p = Math.round(t.get() * 12) / 12;
    return { opacity: p >= 1 ? 0 : 1 - p * p, transform: [{ translateX: bit.x * p }, { translateY: bit.y * p + 70 * p * p }] };
  });
  const c = useColors();
  return <Animated.View style={[{ position: "absolute", width: bit.size, height: bit.size, backgroundColor: bit.ink ? c.ink : c.signal }, fly]} />;
}
/** Pixels thrown from a point, once. Give it a new key to throw them again. */
export function Burst({ style }: { style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useSharedValue(0);
  const bits = useMemo(() => Array.from({ length: 30 }, (_, i): Bit => {
    const a = (i / 30) * Math.PI * 2;
    const far = 60 + ((i * 37) % 90);
    return { x: Math.cos(a) * far, y: Math.sin(a) * far - 50, size: 6 + (i % 3) * 3, ink: i % 5 === 0 };
  }), []);
  useEffect(() => t.set(withTiming(1, { duration: 720, easing: Easing.out(Easing.quad) })), [t]);
  if (still) return null;
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ position: "absolute" }, style]}>{bits.map((b, i) => <Piece key={i} t={t} bit={b} />)}</View>;
}

/** Comes up into place once, a little after the one before it. */
export function Rise({ children, n = 0, style }: { children: ReactNode; n?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const t = useSharedValue(still ? 1 : 0);
  useEffect(() => t.set(withDelay(n * 50, withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }))), [t, n]);
  const up = useAnimatedStyle(() => ({ opacity: t.get(), transform: [{ translateY: 14 * (1 - t.get()) }] }));
  return <Animated.View style={[style, up]}>{children}</Animated.View>;
}
