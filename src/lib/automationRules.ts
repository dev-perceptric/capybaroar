import { networkOf, type NetworkId } from "./networks";
import type { InboxKind } from "./providers/types";

// Automations, the pure half: which triggers and actions there are, where each works, how one reads on screen, and
// whether it applies to an inbox item. No Supabase, so the screen, the server and the tests share it.

export type Trigger = "comment" | "mention" | "message" | "engagement";
export type Action = "reply" | "hide" | "done" | "comment";

export type Automation = {
  id: string;
  brand_id: string;
  trigger: Trigger;
  keywords: string[];
  threshold: number | null;
  channel_ids: string[];
  action: Action;
  text: string;
  active: boolean;
  runs: number;
  last_run_at: string | null;
  error: string | null;
};
export type AutomationInput = { trigger: Trigger; keywords: string[]; threshold: number | null; channelIds: string[]; action: Action; text: string };

export const TRIGGERS: { value: Trigger; label: string; actions: Action[] }[] = [
  { value: "comment", label: "New comment", actions: ["reply", "hide", "done"] },
  { value: "mention", label: "New mention", actions: ["reply", "done"] },
  { value: "message", label: "New message", actions: ["reply", "done"] },
  { value: "engagement", label: "Engagement milestone", actions: ["comment"] },
];
export const ACTION_LABEL: Record<Action, string> = { reply: "Send reply", hide: "Hide comment", done: "Mark as done", comment: "Comment on the post" };
export const actionsOf = (t: Trigger) => TRIGGERS.find((x) => x.value === t)?.actions ?? [];
export const hasText = (a: Action) => a === "reply" || a === "comment";

// X is left out: every read and reply there costs money, and X wants its own approval for automatic replies.
const WHERE: Record<Trigger, NetworkId[]> = {
  comment: ["facebook", "instagram", "threads", "linkedin-page", "youtube", "bluesky", "mastodon"],
  mention: ["bluesky", "mastodon"],
  message: ["facebook", "instagram", "mastodon"],
  engagement: ["facebook", "instagram", "threads", "linkedin-page", "youtube", "bluesky", "mastodon"],
};
/** Whether this pair works on a network. `metaMessages`: Facebook and Instagram messages are read (Meta approved the app). */
export function worksOn(network: string, trigger: Trigger, action: Action, metaMessages: boolean): boolean {
  if (!WHERE[trigger].includes(network as NetworkId)) return false;
  if (trigger === "message" && !metaMessages && network !== "mastodon") return false;
  return action !== "hide" || !!networkOf(network as NetworkId).inbox?.hide;
}

export const MAX_KEYWORDS = 20;
const MAX_KEYWORD = 60;
export const MAX_TEXT = 2000;
/** "price, how much" to its keywords: trimmed, without repeats. */
export const splitKeywords = (v: string) => cleanKeywords(v.split(/[,\n]/));
const cleanKeywords = (v: unknown[]) => {
  const seen = new Set<string>();
  return v
    .map((k) => String(k).normalize("NFC").trim().replace(/\s+/g, " "))
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()));
};

/** Checks what a person set up. `networks` are the picked channels' networks. Throws what to fix. */
export function cleanAutomation(i: AutomationInput, networks: string[], metaMessages: boolean) {
  const t = TRIGGERS.find((x) => x.value === i.trigger);
  if (!t) throw new Error("Select a trigger");
  if (!t.actions.includes(i.action)) throw new Error("Select an action");
  if (!networks.length) throw new Error("Select at least one channel");
  const bad = networks.find((n) => !worksOn(n, i.trigger, i.action, metaMessages));
  if (bad) throw new Error(`${networkOf(bad as NetworkId).name} doesn't support this automation`);
  const milestone = i.trigger === "engagement";
  const keywords = milestone || !Array.isArray(i.keywords) ? [] : cleanKeywords(i.keywords);
  if (keywords.length > MAX_KEYWORDS) throw new Error(`Up to ${MAX_KEYWORDS} keywords`);
  if (keywords.some((k) => k.length > MAX_KEYWORD)) throw new Error(`Keywords are up to ${MAX_KEYWORD} characters`);
  // Without a keyword this would hide every comment.
  if (i.action === "hide" && !keywords.length) throw new Error("Enter at least one keyword");
  if (milestone && (!Number.isInteger(i.threshold) || i.threshold! < 1 || i.threshold! > 1_000_000)) throw new Error("Enter a number of engagements");
  const text = hasText(i.action) ? String(i.text ?? "").trim() : "";
  if (hasText(i.action)) {
    if (!text) throw new Error(i.action === "reply" ? "Enter a reply" : "Enter a comment");
    const tight = networks.map((n) => networkOf(n as NetworkId)).reduce((a, b) => (b.limit < a.limit ? b : a));
    const limit = Math.min(MAX_TEXT, tight.limit);
    if ([...text].length > limit) throw new Error(tight.limit < MAX_TEXT ? `${tight.name} takes up to ${limit.toLocaleString("en-US")} characters` : `Up to ${limit.toLocaleString("en-US")} characters`);
  }
  return { trigger: i.trigger, action: i.action, keywords, threshold: milestone ? i.threshold : null, text };
}

/** Scripts written without spaces between words: a keyword is looked for anywhere in the text. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** Whether the text has the keyword as a whole word ("price" isn't in "priceless"), whatever the case. */
export function hasKeyword(text: string, keyword: string): boolean {
  const t = text.normalize("NFC").toLowerCase().replace(/\s+/g, " ");
  const k = keyword.normalize("NFC").toLowerCase();
  if (UNSPACED.test(k)) return t.includes(k);
  const esc = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "u").test(t);
}

export type RuleItem = { id: string; channel_id: string; kind: InboxKind; network_id: string; thread_id: string; post_remote_id: string | null; author_id: string | null; text: string; created_at: string; mine: boolean };
export type Rule = Pick<Automation, "trigger" | "keywords" | "action"> & { enabled_at: string };

/** A comment older than this isn't answered: a late automatic reply is worse than none. */
export const FRESH_MS = 24 * 3600_000;

export function applies(a: Rule, i: RuleItem, network: string, now: number): boolean {
  if (i.mine) return false;
  const at = Date.parse(i.created_at);
  if (!(at >= Date.parse(a.enabled_at)) || now - at > FRESH_MS) return false;
  // A reply inside someone's thread is often meant for another person, so only comments on the post are answered.
  // Mastodon calls every comment a reply.
  // Threads hides only what's straight under a post.
  const top = network !== "mastodon" && (a.action === "reply" || (a.action === "hide" && network === "threads"));
  const kinds: InboxKind[] = a.trigger === "message" ? ["dm"] : a.trigger === "mention" ? ["mention"] : a.trigger === "comment" ? (top ? ["comment"] : ["comment", "reply"]) : [];
  return kinds.includes(i.kind) && (!a.keywords.length || a.keywords.some((k) => hasKeyword(i.text, k)));
}

/** What an automation may do once for: a reply, once per person on a post (messages: once per person a day). */
export function personKey(action: Action, i: RuleItem): string {
  if (action !== "reply" || !i.author_id) return i.id;
  const where = i.kind === "dm" ? `${i.thread_id}|${i.created_at.slice(0, 10)}` : (i.post_remote_id ?? i.thread_id);
  return `${i.channel_id}|${where}|${i.author_id}`;
}

/** Automatic replies and comments one channel sends in an hour; the rest stay open in the Inbox. */
export const HOURLY = 30;

export function triggerText(a: Pick<Automation, "trigger" | "keywords" | "threshold">): string {
  if (a.trigger === "engagement") return `${(a.threshold ?? 0).toLocaleString("en-US")} ${a.threshold === 1 ? "engagement" : "engagements"} on a post`;
  const label = TRIGGERS.find((t) => t.value === a.trigger)!.label;
  return a.keywords.length ? `${label}: ${a.keywords.join(", ")}` : label;
}
export const actionText = (a: Pick<Automation, "action" | "text">) => (hasText(a.action) ? `${ACTION_LABEL[a.action]}: ${a.text}` : ACTION_LABEL[a.action]);
