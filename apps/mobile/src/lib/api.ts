import { QueryClient, useQuery } from "@tanstack/react-query";
import { APP_URL } from "./config";
import { accessToken, onSignOut, signOut } from "./session";
import type { Channel, Inbox, Me, Network, PlanInfo, Post, ThreadDetail } from "./types";

/** An error in words people can read: the server's own, or ours when it couldn't be reached. */
export class ApiProblem extends Error {
  constructor(message: string, public status = 0, public code = "offline") {
    super(message);
  }
}
export const say = (e: unknown) => (e instanceof ApiProblem ? e.message : "Something went wrong. Please try again.");

export async function api<T>(path: string, o: { method?: string; body?: unknown } = {}): Promise<T> {
  const send = async (token: string) => {
    const ctl = new AbortController();
    // A suggested reply can take a while.
    const timer = setTimeout(() => ctl.abort(), 45000);
    try {
      return await fetch(`${APP_URL}/api${path}`, {
        method: o.method ?? (o.body === undefined ? "GET" : "POST"),
        headers: { authorization: `Bearer ${token}`, ...(o.body === undefined ? {} : { "content-type": "application/json" }) },
        body: o.body === undefined ? undefined : JSON.stringify(o.body),
        signal: ctl.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  };
  let res: Response;
  try {
    const token = await accessToken();
    if (!token) throw new ApiProblem("Please sign in again", 401, "unauthorized");
    res = await send(token);
    if (res.status === 401) {
      const again = await accessToken(token);
      if (again) res = await send(again);
    }
  } catch (e) {
    if (e instanceof ApiProblem) throw e;
    throw new ApiProblem("Couldn't reach Capybaroar. Check your connection and try again.");
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: { code?: string; message?: string } }) | null;
  if (res.status === 401) await signOut();
  if (!res.ok || !body) throw new ApiProblem(body?.error?.message ?? "Something went wrong. Please try again.", res.status, body?.error?.code ?? "error");
  return body;
}

export const queries = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: (n, e) => n < 2 && !(e instanceof ApiProblem && e.status >= 400 && e.status < 500) } },
});
onSignOut(() => queries.clear());

const minute = 60000;
export const useMe = () => useQuery({ queryKey: ["me"], queryFn: () => api<Me>("/mobile/me"), staleTime: 5 * minute });
export const useApprovals = (on = true) => useQuery({ queryKey: ["approvals"], queryFn: async () => (await api<{ posts: Post[] }>("/mobile/approvals")).posts, enabled: on, refetchInterval: 2 * minute });
export const usePosts = (from: string, to: string) =>
  useQuery({ queryKey: ["posts", from, to], queryFn: async () => (await api<{ posts: Post[] }>(`/mobile/posts?${new URLSearchParams({ from, to })}`)).posts });
export const usePost = (id: string | undefined) => useQuery({ queryKey: ["post", id], queryFn: async () => (await api<{ post: Post }>(`/mobile/posts/${id}`)).post, enabled: !!id });
export const useChannels = (on: boolean) => useQuery({ queryKey: ["channels"], queryFn: async () => (await api<{ channels: Channel[] }>("/v1/channels")).channels, enabled: on, staleTime: 5 * minute });
export const useNetworks = () => useQuery({ queryKey: ["networks"], queryFn: async () => (await api<{ networks: Network[] }>("/mobile/connect")).networks, staleTime: 60 * minute });
export const usePlan = (on = true) => useQuery({ queryKey: ["plan"], queryFn: () => api<PlanInfo>("/mobile/plan"), enabled: on, staleTime: 5 * minute });
export const useInbox = (on: boolean, status: "open" | "done" = "open") => useQuery({ queryKey: ["inbox", status], queryFn: () => api<Inbox>(`/v1/inbox?status=${status}`), enabled: on, refetchInterval: 2 * minute });
export const useThread = (channel: string, thread: string) =>
  useQuery({ queryKey: ["thread", channel, thread], queryFn: () => api<ThreadDetail>(`/v1/inbox/thread?${new URLSearchParams({ channel_id: channel, thread_id: thread })}`) });

/** Posts changed: read every list that shows them again. */
export const postsChanged = () => Promise.all([["approvals"], ["posts"], ["post"]].map((queryKey) => queries.invalidateQueries({ queryKey })));
