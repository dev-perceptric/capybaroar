import "server-only";
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external";

// The workspace a request belongs to, once its sign-in or key has been checked (getCtx, keyCtx). guard.ts adds it to
// queries that forgot theirs. Kept per request by Next's own request object; the job runner has none, since its work
// is for every workspace.
const of = new WeakMap<object, string>();

const request = (): object | null => workAsyncStorage?.getStore() ?? null;

export function setTenant(workspaceId: string) {
  const r = request();
  if (r) of.set(r, workspaceId);
}

export function tenant(): string | null {
  const r = request();
  return r ? (of.get(r) ?? null) : null;
}
