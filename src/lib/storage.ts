import "server-only";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { limitsOf } from "./billing";
import { GB, room } from "./storageRules";

// Room in Media. Only lifetime plans have a limit (storageGb in plans.ts), so nobody else pays for the count.

/** The plan's storage is full. */
export class StorageFull extends Error {}

export const storageUsed = async (workspaceId: string) => Number(must(await adminClient().rpc("media_bytes", { ws: workspaceId })).data ?? 0);

/** Throws when a file of this size wouldn't fit in the plan's storage. */
export async function assertStorage(workspaceId: string, adding: number) {
  const max = (await limitsOf(workspaceId)).storageGb;
  if (max == null) return;
  if (!room(await storageUsed(workspaceId), adding, max * GB)) throw new StorageFull(`Your plan has ${max} GB of storage, and this wouldn't fit. Delete files you no longer need from Media, or upgrade.`);
}
