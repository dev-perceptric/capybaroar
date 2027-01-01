import * as Haptics from "expo-haptics";
import { useSyncExternalStore } from "react";
import { AppState } from "react-native";
import { api, postsChanged, queries, say } from "./api";
import { HOLD_MS, Hold } from "./rules";
import { onSignOut } from "./session";
import { clearToast, toast } from "./toast";
import type { Post } from "./types";

// Approving from the phone. An approval waits 5 seconds here before it's sent, so Undo never has to take back a post
// that's already scheduled. If the phone dies in those seconds nothing was sent, and the post still waits.

const hold = new Hold();
/** Posts decided on this phone that the lists may still show. */
let decided: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();
const mark = (id: string, on: boolean) => {
  const next = new Set(decided);
  if (on) next.add(id);
  else next.delete(id);
  decided = next;
  listeners.forEach((l) => l());
};
export const useDecided = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => decided, () => decided);
const buzz = (t: Haptics.NotificationFeedbackType) => void Haptics.notificationAsync(t).catch(() => {});

/** Take a decided post out of the list before showing it again is possible. */
async function settle(id: string) {
  queries.setQueryData<Post[]>(["approvals"], (l) => l?.filter((p) => p.id !== id));
  await postsChanged();
  mark(id, false);
}

export function approve(p: Post, goesOut: string) {
  buzz(Haptics.NotificationFeedbackType.Success);
  mark(p.id, true);
  hold.start(p.id, () => {
    api(`/mobile/posts/${p.id}/approve`, { method: "POST" })
      .then(() => settle(p.id))
      .catch((e) => {
        mark(p.id, false);
        buzz(Haptics.NotificationFeedbackType.Error);
        toast({ text: `Not approved: ${say(e)}`, bad: true }, 8000);
        void postsChanged();
      });
  });
  toast({ text: goesOut, action: { label: "Undo", run: () => hold.undo(p.id) && (mark(p.id, false), clearToast()) } }, HOLD_MS);
}

export async function askForChanges(id: string, comment: string) {
  await api(`/mobile/posts/${id}/reject`, { body: { comment } });
  mark(id, true);
  toast({ text: "Sent back with your note" });
  void settle(id);
}

/** Send what's waiting now: the screen closed, or the app went to the background. */
export const sendHeld = () => hold.flush();
AppState.addEventListener("change", (s) => s !== "active" && sendHeld());
onSignOut(sendHeld);
