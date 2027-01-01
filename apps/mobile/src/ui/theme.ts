import { useColorScheme } from "react-native";

// The website's look on a phone: warm paper, near-black ink, hairlines and one yellow for what's waiting, chosen or next.
const light = { bg: "#F5F3F0", card: "#FFFFFF", well: "#F1F0EF", ink: "#130F0C", onInk: "#FFFFFF", gray: "#6B6560", line: "#E9E7E6", soft: "#FFFCED", softLine: "#F5CF2E", mark: "#E6B800", signal: "#FFD202", onSignal: "#262209", red: "#B3261E", green: "#2F8F5B", idle: "#8F8984" };
export type Colors = typeof light;
const dark: Colors = { bg: "#130F0C", card: "#1E1A17", well: "#2A2521", ink: "#F7F5F2", onInk: "#130F0C", gray: "#A8A19B", line: "#332E2A", soft: "#262209", softLine: "#8A7100", mark: "#E6B800", signal: "#FFD202", onSignal: "#262209", red: "#FF8A80", green: "#6CC495", idle: "#8F8984" };
export const useColors = (): Colors => (useColorScheme() === "dark" ? dark : light);

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, huge: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 18, pill: 999 } as const;
/** Cards sit just above the paper. */
export const lift = { boxShadow: "0 1px 3px rgba(19, 15, 12, 0.06)" } as const;
/** What the floating tab bar takes at the bottom, above the home bar. */
export const TAB_BAR = 92;
/** The smallest thing a thumb should have to hit. */
export const TOUCH = 44;
export const font = { title: "Newsreader_300Light", body: "Inter_400Regular", medium: "Inter_500Medium", strong: "Inter_600SemiBold", mono: "IBMPlexMono_500Medium" } as const;
