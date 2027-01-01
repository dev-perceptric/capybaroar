import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { onSignOut } from "./session";
import { ALERTS, type AlertType } from "./types";

// Small choices kept on the phone. brand: null shows every brand. calendar: a whole month, or one week. ai: they said yes to messages going to Claude.
type Prefs = { brand: string | null; alerts: AlertType[]; ai: boolean; askedAlerts: boolean; calendar: "month" | "week" };
const START: Prefs = { brand: null, alerts: [...ALERTS], ai: false, askedAlerts: false, calendar: "month" };
let prefs = START;
const listeners = new Set<() => void>();

export async function loadPrefs() {
  const v = await AsyncStorage.getItem("prefs").catch(() => null);
  if (v) prefs = { ...START, ...(JSON.parse(v) as Partial<Prefs>) };
}
export function setPrefs(p: Partial<Prefs>) {
  prefs = { ...prefs, ...p };
  listeners.forEach((l) => l());
  void AsyncStorage.setItem("prefs", JSON.stringify(prefs)).catch(() => {});
}
export const getPrefs = () => prefs;
export const usePrefs = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), getPrefs, getPrefs);
// The next person on this phone chooses for themselves.
onSignOut(() => setPrefs(START));
