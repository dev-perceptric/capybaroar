import { useSyncExternalStore } from "react";
import { AccessibilityInfo } from "react-native";

export type Toast = { text: string; bad?: boolean; action?: { label: string; run: () => void } };
let now: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const put = (t: Toast | null) => {
  now = t;
  listeners.forEach((l) => l());
};
export function toast(t: Toast, ms = 4000) {
  clearTimeout(timer);
  put(t);
  AccessibilityInfo.announceForAccessibility(t.text);
  timer = setTimeout(() => put(null), ms);
}
export const clearToast = () => (clearTimeout(timer), put(null));
export const useToast = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => now, () => null);
