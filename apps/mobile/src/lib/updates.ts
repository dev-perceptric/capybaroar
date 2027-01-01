import * as Updates from "expo-updates";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { AWAY, startOver } from "./rules";

// New screens come from our server (app.json, updates). The iPhone looks for them each time the app starts and uses them
// from the next start. People rarely close an app, so this looks again when they come back after a while, and starts
// the app over on its first screens once new ones are here. A version that can't start goes back to the one before.

/** `at` is the screen that's open. */
export function useUpdates(at: string | undefined): void {
  const { isUpdatePending } = Updates.useUpdates();
  const now = useRef({ at, pending: isUpdatePending });
  useEffect(() => {
    now.current = { at, pending: isUpdatePending };
  }, [at, isUpdatePending]);
  useEffect(() => {
    if (!Updates.isEnabled) return;
    let left = 0;
    let looked = Date.now();
    let wait: ReturnType<typeof setTimeout> | undefined;
    const fail = (e: unknown) => console.warn("[updates]", e instanceof Error ? e.message : e);
    const sub = AppState.addEventListener("change", (s) => {
      clearTimeout(wait);
      if (s === "background") left = Date.now();
      if (s !== "active") return;
      const away = left ? Date.now() - left : 0;
      // A tapped alert opens its own screen first, and that one stays.
      wait = setTimeout(() => {
        if (startOver(away, now.current.pending, now.current.at)) return void Updates.reloadAsync().catch(fail);
        if (Date.now() - looked < AWAY) return;
        looked = Date.now();
        Updates.checkForUpdateAsync().then((r) => (r.isAvailable ? Updates.fetchUpdateAsync() : undefined)).catch(fail);
      }, 700);
    });
    return () => {
      clearTimeout(wait);
      sub.remove();
    };
  }, []);
}
