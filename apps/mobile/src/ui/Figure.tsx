import { useState } from "react";
import { useColorScheme } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from "react-native-reanimated";
import { FIGURE_DOC } from "./figureDoc";
import { Page } from "./Page";

export type FigureName = "basket" | "capybara" | "dish" | "plug" | "query" | "rail" | "relay" | "riffle" | "settle";

/**
 * `raise` keeps that much of the bottom free, in percent.
 * One of the web app's line figures, moving on its own. "once" goes round one time and rests, for screens people come
 * back to all day. `band` draws it for the yellow, `field` adds the field of plus marks behind it, and `touch` lets it
 * follow a finger. It's a picture next to words that say the same, so screen readers skip it.
 */
export function Figure({ name, width, height, walk = "once", band, field, touch, raise = 0 }: { name: FigureName; width: number | "100%"; height?: number | "100%"; walk?: "loop" | "once"; band?: boolean; field?: boolean; touch?: boolean; raise?: number }) {
  const dark = useColorScheme() === "dark";
  const still = useReducedMotion();
  const [ready, setReady] = useState(false);
  const show = useAnimatedStyle(() => ({ opacity: withTiming(ready ? 1 : 0, { duration: 280 }), transform: [{ scale: still ? 1 : withTiming(ready ? 1 : 0.97, { duration: 280 }) }] }));
  const look = band ? "band" : dark ? "dark" : "light";
  const html = FIGURE_DOC.replace("__CONFIG__", JSON.stringify({ name, walk, look, field: !!field, raise }));
  return (
    <Animated.View pointerEvents={touch ? "auto" : "none"} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ width, height: height ?? (typeof width === "number" ? width * 0.8 : 300) }, show]}>
      <Page key={look} html={html} onReady={() => setReady(true)} />
    </Animated.View>
  );
}
