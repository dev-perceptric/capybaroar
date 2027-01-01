import Svg, { Path, Rect } from "react-native-svg";
import { LOGOS } from "./logos";
import { useColors } from "./theme";

const PATHS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  plus: "M12 5v14M5 12h14",
  inbox: "M4 5h16v11H9l-5 4z",
  more: "M5 7h14M5 12h14M5 17h14",
  back: "M15 5l-7 7 7 7",
  next: "M9 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
  card: "M3 6h18v12H3zM3 10h18M7 14.5h3",
  check: "M5 12.5l5 5L19 7",
  close: "M6 6l12 12M18 6L6 18",
  warn: "M12 9v5M12 16.8v.2M12 4l9 16H3z",
  send: "M12 19V5M6 11l6-6 6 6",
  photo: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16.5a3 3 0 100-6 3 3 0 000 6z",
  again: "M19 12a7 7 0 11-2-5M19 4v4h-4",
  bell: "M6 17h12l-1.5-2.5V10a4.5 4.5 0 00-9 0v4.5zM10 20h4",
  heart: "M12 20l-7-7a4.5 4.5 0 016.4-6.4l.6.6.6-.6A4.5 4.5 0 0119 13z",
  out: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  plug: "M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4",
  swap: "M4 9h15l-4-4M20 15H5l4 4",
  help: "M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 115 0c0 1.700-2.500 2-2.500 3.700M12 16.500v.2",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3",
  page: "M6 3h8l4 4v14H6zM9 12h6M9 16h6",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM5 20a7 7 0 0114 0",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2",
  edit: "M5 19l1-4L16 5l3 3L9 18z",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, color, fill }: { name: IconName; size?: number; color?: string; fill?: string }) {
  const c = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill ?? "none"} stroke={color ?? c.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d={PATHS[name]} />
    </Svg>
  );
}

/** A network's own logo. A black one turns light in dark mode, or it would vanish. */
export function Logo({ network, size = 20 }: { network: string; size?: number }) {
  const c = useColors();
  if (network === "linkedin" || network === "linkedin-page")
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Rect width={24} height={24} fill="#0A66C2" />
        <Rect x={4.5} y={9.5} width={3.2} height={10} fill="#fff" />
        <Rect x={4.5} y={4.5} width={3.2} height={3.2} fill="#fff" />
        <Path d="M10.5 9.5h3v1.4c.5-.9 1.6-1.6 3.1-1.6 2.6 0 3.4 1.6 3.4 4.2v6h-3.2v-5.3c0-1.3-.3-2.2-1.5-2.2s-1.7.9-1.7 2.2v5.3h-3.1z" fill="#fff" />
      </Svg>
    );
  const l = LOGOS[network];
  if (!l) return null;
  // Black logos turn ink, so they show on a dark screen.
  const dark = [1, 3, 5].every((i) => parseInt(l.hex.slice(i, i + 2), 16) < 0x20);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={l.path} fill={dark ? c.ink : l.hex} />
    </Svg>
  );
}
