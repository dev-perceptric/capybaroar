import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { api } from "./api";
import { getPrefs } from "./prefs";

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

/** ask: we may still show the iPhone's question. off: they said no, so only Settings can change it. */
export async function alertState(): Promise<"on" | "ask" | "off"> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? "on" : p.canAskAgain ? "ask" : "off";
}

/** Tell our server this phone wants alerts. Runs each time the app opens, which also keeps it on the list. */
export async function syncAlerts(): Promise<void> {
  if ((await alertState()) !== "on") return;
  const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) throw new Error("No Expo project id: run `npx eas init` in apps/mobile");
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api("/mobile/devices", { method: "PUT", body: { token, events: getPrefs().alerts } });
}

export async function turnOnAlerts(): Promise<"on" | "ask" | "off"> {
  await Notifications.requestPermissionsAsync();
  const s = await alertState();
  if (s === "on") await syncAlerts();
  return s;
}

/** Calls open with each tapped alert's data, also the one that started the app. */
export function onAlertTap(open: (data: unknown) => void): () => void {
  const last = Notifications.getLastNotificationResponse();
  if (last) {
    Notifications.clearLastNotificationResponse();
    open(last.notification.request.content.data);
  }
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    Notifications.clearLastNotificationResponse();
    open(r.notification.request.content.data);
  });
  return () => sub.remove();
}
