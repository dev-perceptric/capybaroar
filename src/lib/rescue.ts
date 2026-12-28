import "server-only";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { trackError } from "./opsdb";
import type { Store } from "./publisher";

/**
 * Every 5 minutes: posts that are late or stuck are put right (rescue_posts in 062). One with no send queued gets a new
 * one, which first looks up what the network already has. One that can't be saved fails, and its people are told, so no
 * post waits in silence. We hear about every one of them: each means something else went wrong.
 */
export async function rescuePosts(store: Pick<Store, "target" | "alert" | "event">) {
  const { data } = must(await adminClient().rpc("rescue_posts"));
  const rows = (data ?? []) as { target_id: string | null; action: "failed" | "unsure" | "queued" | "settled" }[];
  if (!rows.length) return;
  const n = (a: string) => rows.filter((r) => r.action === a).length;
  await trackError(new Error(`Stuck posts: ${n("queued")} queued again, ${n("failed")} failed, ${n("unsure")} unsure, ${n("settled")} settled`), "rescue");
  for (const r of rows) {
    if (!r.target_id || (r.action !== "failed" && r.action !== "unsure")) continue;
    try {
      const t = await store.target(r.target_id);
      if (!t) continue;
      const why = r.action === "unsure" ? "This may already be out: the network never answered. Look there before sending it again." : "Something on our side stopped this from going out in time. Send it again.";
      await store.alert("post_failed", t, why);
      await store.event?.("post.failed", t, { error: why });
    } catch (e) {
      console.error("rescue alert:", e instanceof Error ? e.message : e);
    }
  }
}
