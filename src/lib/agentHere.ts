// What's on screen when someone asks the agent from the dock (AgentDock.tsx), Omniscient's Otto-style: the dock's
// chip names the page, and the question goes out with a short note saying what "this" and "these" mean there. The
// note rides along as its own text block (like files added with +), so the chat keeps it for later questions and the
// thread hides it. Pure, so tests check it without Claude or Supabase.

/** Pages the dock shows on. Agents is the agent itself; Settings, Welcome and the rest stay plain. */
export const HERE_PAGES = ["calendar", "post", "inbox", "channels", "analytics", "reports", "media", "bio"] as const;
export type HerePage = (typeof HERE_PAGES)[number];

/** What the dock sends with a question: the page, its chip's name, and the range or post it shows. */
export type Here = { page: HerePage; label: string; from?: string; to?: string; postId?: string };

/** How the on-screen note starts (and how the thread finds and hides it). */
export const HERE_NOTE = "On screen: ";

/** The event a page sends when what it shows changes (the calendar's week, the post open in the editor). */
export const HERE_EVENT = "capy:here";
/** The event the dock sends when the agent finishes a message, with the posts it saved or changed. */
export const AGENT_DONE_EVENT = "capy:agent-done";
/** The event the post editor sends to open the dock's panel beside it. */
export const AGENT_OPEN_EVENT = "capy:agent-open";
/** What a page sends with HERE_EVENT: the page's own view, or the post open over it. Null clears that layer. */
export type HereDetail = { layer: "page" | "post"; here: Here | null };

/** Tells the dock what's on screen. */
export function showHere(layer: HereDetail["layer"], here: Here | null) {
  window.dispatchEvent(new CustomEvent<HereDetail>(HERE_EVENT, { detail: { layer, here } }));
}

// A post id: accepts "2f7b3451-fe0e-4c76-9c55-479dfeb07f02", rejects "2f7b3451" and "../posts".
// https://regex101.com/?regex=%5E%5B0-9a-f%5D%7B8%7D-%5B0-9a-f%5D%7B4%7D-%5B0-9a-f%5D%7B4%7D-%5B0-9a-f%5D%7B4%7D-%5B0-9a-f%5D%7B12%7D%24&flags=i&testString=2f7b3451-fe0e-4c76-9c55-479dfeb07f02
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The longest chip name kept, and the longest date string read. */
const MAX_LABEL = 80;
const MAX_DATE = 40;
/** The widest range a note names, the same as list_posts takes. */
const MAX_RANGE_MS = 92 * 86_400_000;
const PATHS: Record<string, { page: HerePage; label: string }> = {
  "/calendar": { page: "calendar", label: "Calendar" },
  "/inbox": { page: "inbox", label: "Inbox" },
  "/channels": { page: "channels", label: "Channels" },
  "/analytics": { page: "analytics", label: "Analytics" },
  "/reports": { page: "reports", label: "Reports" },
  "/media": { page: "media", label: "Media" },
  "/bio": { page: "bio", label: "Link in bio" },
};

/** The page a path shows, or null where the dock stays out (Agents, Settings, Welcome and anything else). */
export function pageOf(path: string): { page: HerePage; label: string } | null {
  const top = "/" + (path.split("?")[0].split("/")[1] ?? "");
  return PATHS[top] ?? null;
}

// Any run of spaces, tabs or line breaks: "Dec 14\n\tto 20" becomes "Dec 14 to 20"; "Dec 14" is left as it is.
// https://regex101.com/?regex=%5Cs%2B&flags=g&testString=Dec%2014%0A%09to%2020
const SPACES = /\s+/g;
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(SPACES, " ").trim().slice(0, max) : "");
const isoOrNull = (v: unknown) => (typeof v === "string" && v.length <= MAX_DATE && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

/** Checks what the browser sent; anything that isn't a known page, a short name, real dates or a post id is dropped. */
export function hereOf(v: unknown): Here | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!HERE_PAGES.includes(o.page as HerePage)) return null;
  const label = clean(o.label, MAX_LABEL);
  if (!label) return null;
  const out: Here = { page: o.page as HerePage, label };
  const from = isoOrNull(o.from);
  const to = isoOrNull(o.to);
  if (from && to && Date.parse(from) < Date.parse(to) && Date.parse(to) - Date.parse(from) <= MAX_RANGE_MS) {
    out.from = from;
    out.to = to;
  }
  if (out.page === "post") {
    if (typeof o.postId === "string" && UUID.test(o.postId)) out.postId = o.postId.toLowerCase();
  }
  return out;
}

/** The note for each page. It names ids and dates only; the agent reads the rest with its tools. */
const NOTES: Record<HerePage, (h: Here, range: string) => string> = {
  calendar: (h, range) => `the Calendar, showing "${h.label}"${range}. "This week", "these posts" and "here" mean the posts in that range: read them with list_posts${range ? " for that range" : ""}.`,
  post: (h) =>
    h.postId
      ? `the post editor with post ${h.postId} open ("${h.label}"). "This post" means that post: read it with get_post before you change it, and change it with update_post.`
      : "the post editor with a new post that isn't saved yet. Write a new draft when asked for this post.",
  analytics: (h) => `Analytics, showing "${h.label}". Questions about results mean get_analytics for that period.`,
  media: () => `the Media library. "These files" and "this photo" mean files from list_media.`,
  inbox: () => "the Inbox. Drafts of replies stay drafts for the user to send.",
  channels: () => "Channels. Questions about a channel mean list_channels.",
  reports: (h) => `the ${h.label} page.`,
  bio: (h) => `the ${h.label} page.`,
};

/** The note the agent reads with the question. */
export function hereText(h: Here): string {
  return HERE_NOTE + NOTES[h.page](h, h.from && h.to ? ` from ${h.from} to ${h.to}` : "");
}

/** True for the note block, which the chat keeps for the agent and doesn't show. */
export const isHereNote = (text: string) => text.startsWith(HERE_NOTE);

/** The questions the dock offers on each page, in the chip's words. */
const SUGGESTIONS: Record<HerePage, string[]> = {
  calendar: ["Fill the empty days with posts", "Why did posts fail here?"],
  post: ["Write a version for each channel", "Make the hook punchier"],
  analytics: ["What worked?", "When should we post?"],
  media: ["Draft a post from the newest photo"],
  inbox: ["Draft replies to open comments"],
  channels: ["Which channels need attention?"],
  reports: [],
  bio: [],
};
export const suggestionsFor = (page: HerePage): string[] => SUGGESTIONS[page];

/** The tools that save or change posts. */
const TOUCHING = new Set(["create_posts", "bulk_create_posts", "update_post", "retry_failed_post"]);

/** The ids of posts a tool call saved or changed, read from its answer, so open screens can load them again. */
export function touchedPosts(tool: string, result: string): string[] {
  if (!TOUCHING.has(tool)) return [];
  try {
    const v = JSON.parse(result) as { post?: { id?: unknown }; results?: { post?: { id?: unknown } }[]; posts?: { id?: unknown }[] };
    const ids = [v.post?.id, ...(v.results ?? []).map((r) => r?.post?.id), ...(v.posts ?? []).map((p) => p?.id)];
    return [...new Set(ids.filter((x): x is string => typeof x === "string" && UUID.test(x)))];
  } catch {
    return [];
  }
}
