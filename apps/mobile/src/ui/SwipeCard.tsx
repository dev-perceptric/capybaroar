import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Icon } from "./icons";
import { Pixels } from "./pixels";
import { radius, space, useColors } from "./theme";
import { T } from "./ui";

/** A card that goes right for yes and left for changes. The buttons under it do the same, for anyone who can't swipe. */
export function SwipeCard({ children, onRight, onLeft, off }: { children: ReactNode; onRight: () => void; onLeft: () => void; off?: boolean }) {
  const c = useColors();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  const x = useSharedValue(0);
  const far = width * 0.3;
  const pan = Gesture.Pan()
    .enabled(!off)
    // Sideways only, so the caption still scrolls. The left edge stays the iPhone's own swipe back.
    .activeOffsetX([-18, 18])
    .failOffsetY([-14, 14])
    .hitSlop({ left: -24 })
    .onUpdate((e) => {
      x.set(e.translationX);
    })
    .onEnd((e) => {
      const fast = Math.abs(e.velocityX) > 900 && Math.sign(e.velocityX) === Math.sign(e.translationX) && Math.abs(e.translationX) > 50;
      if (e.translationX > far || (fast && e.translationX > 0)) {
        x.set(withTiming(width * 1.3, { duration: 180 }, () => scheduleOnRN(onRight)));
      } else {
        x.set(withSpring(0, { damping: 18, stiffness: 220 }));
        if (e.translationX < -far || (fast && e.translationX < 0)) scheduleOnRN(onLeft);
      }
    });
  const card = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { rotate: still ? "0deg" : `${interpolate(x.get(), [-width, width], [-7, 7])}deg` }] }));
  const yes = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [20, far], [0, 1], Extrapolation.CLAMP) }));
  const no = useAnimatedStyle(() => ({ opacity: interpolate(x.get(), [-far, -20], [1, 0], Extrapolation.CLAMP) }));
  const stamp = { position: "absolute" as const, top: 84, flexDirection: "row" as const, gap: 6, alignItems: "center" as const, paddingHorizontal: space.md, paddingVertical: space.sm };
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[st.card, { backgroundColor: c.card, borderColor: c.line }, card]}>
        {children}
        <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Animated.View style={[stamp, { left: space.lg, overflow: "hidden" }, yes]}><Pixels /><View><Icon name="check" size={18} color={c.onSignal} /></View><T kind="strong" color="onSignal">Approve</T></Animated.View>
          <Animated.View style={[stamp, { right: space.lg, backgroundColor: c.ink }, no]}><T kind="strong" color="onInk">Ask for changes</T></Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
const st = StyleSheet.create({ card: { flexShrink: 1, borderWidth: 1, borderRadius: radius.lg, overflow: "hidden" } });
