// What every database request from the server goes through (adminClient in server.ts), so no caller has to remember it:
// - a read that fails for a moment (the database restarting, a dropped connection) is tried again twice;
// - a list with no limit of its own comes back whole: the database hands out 1,000 rows at a time, and the rest used
//   to be left out without a word;
// - when the request belongs to a signed-in workspace (tenant.ts), a query on that workspace's own tables that doesn't
//   say which workspace it's for gets it added, so a forgotten check finds nothing instead of someone else's data.
// Kept free of Supabase and Next so tests run it against a fake fetch (tests/guard.test.ts).

/** Tables whose rows belong to one workspace. members, invites, exports, sign-in and OAuth tables are read across
 *  workspaces on purpose (a person can be in several) and are left alone. */
export const OWNED = new Set(
  "agent_chats api_keys apple_subscriptions bio_pages brands campaigns channel_groups channels connect_links evergreen feeds generations inbox_items links media metrics notification_seen post_comments post_metrics post_targets posts push_alerts push_devices reports review_links signatures snippets webhook_deliveries webhooks x_posts".split(" "),
);

/** Put on a query that has to look across workspaces: `.setHeader(ANY_WORKSPACE, "why")`. */
export const ANY_WORKSPACE = "x-any-workspace";

const PAGE = 1000;
const MAX_ROWS = 100_000;
const TIMEOUT_MS = 30_000;
let waits = [200, 800];
export const setRetryWaits = (ms: number[]) => void (waits = ms);

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const plain = (h: HeadersInit | undefined): Record<string, string> => Object.fromEntries(new Headers(h).entries());

/** The query with its workspace added, or as it was when it already names one. */
export function scoped(url: URL, method: string, workspaceId: string | null): URL {
  const table = /\/rest\/v1\/([a-z_]+)$/.exec(url.pathname)?.[1];
  if (!workspaceId || !table || !OWNED.has(table) || method === "POST") return url;
  const q = url.searchParams;
  if (q.has("workspace_id") || q.has("posts.workspace_id")) return url;
  const out = new URL(url);
  out.searchParams.append("workspace_id", `eq.${workspaceId}`);
  return out;
}

/** Worth asking again: the server didn't take the request, or fell over on it. */
const passing = (status: number) => status === 500 || status === 502 || status === 503 || status === 504;

async function read(go: () => Promise<Response>): Promise<Response> {
  for (let i = 0; ; i++) {
    try {
      const res = await go();
      if (!passing(res.status) || i >= waits.length) return res;
      await res.body?.cancel().catch(() => undefined);
    } catch (e) {
      if (i >= waits.length) throw e;
    }
    await new Promise((r) => setTimeout(r, waits[i]));
  }
}

/** fetch for the database. `tenant` is asked on every request; `inner` is the real fetch. */
export function guardedFetch(inner: Fetch, tenant: () => string | null): Fetch {
  return async (input, init = {}) => {
    let url = new URL(String((input as unknown as { url?: string }).url ?? input));
    // Files and sign-in have their own rules and sizes.
    if (!url.pathname.includes("/rest/v1/")) return inner(url.toString(), init);
    const method = (init.method ?? "GET").toUpperCase();
    const headers = plain(init.headers);
    const any = headers[ANY_WORKSPACE] !== undefined;
    delete headers[ANY_WORKSPACE];
    if (!any) url = scoped(url, method, tenant());
    const send = (u: URL) => {
      const limit = AbortSignal.timeout(TIMEOUT_MS);
      return inner(u.toString(), { ...init, headers, signal: init.signal ? AbortSignal.any([init.signal, limit]) : limit });
    };
    // A write isn't sent again: it may have worked before the answer was lost.
    if (method !== "GET" && method !== "HEAD") return send(url);
    const first = await read(() => send(url));
    const list = method === "GET" && first.ok && !url.searchParams.has("limit") && !url.searchParams.has("offset") && !url.pathname.includes("/rpc/") && !headers.range && !headers.accept?.includes("object") && !headers.accept?.includes("csv");
    const end = list ? Number(/-(\d+)\//.exec(first.headers.get("content-range") ?? "")?.[1] ?? -1) + 1 : 0;
    if (end < PAGE) return first;
    const rows = (await first.json()) as unknown[];
    for (let page = rows; page.length >= PAGE; ) {
      if (rows.length >= MAX_ROWS) throw new Error(`More than ${MAX_ROWS} rows at ${url.pathname}`);
      const next = new URL(url);
      next.searchParams.set("offset", String(rows.length));
      const res = await read(() => send(next));
      if (!res.ok) return res;
      page = (await res.json()) as unknown[];
      for (const r of page) rows.push(r);
    }
    const h = new Headers(first.headers);
    for (const k of ["content-length", "content-encoding", "content-range"]) h.delete(k);
    return new Response(JSON.stringify(rows), { status: 200, headers: h });
  };
}
