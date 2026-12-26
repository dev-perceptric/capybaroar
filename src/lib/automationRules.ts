import { networkOf, type NetworkId } from "./networks";
import type { InboxKind } from "./providers/types";
import { ends, enterPath, find, nextAfter, pathsOf, walk } from "./automationTree";

// Automations, the pure half: the shape of a workflow, where each step works, how it reads on the canvas, what's
// missing before it can go live, whether an item starts it, and how a run moves through its steps. No Supabase, so the
// canvas, the server and the tests share it.

export type TriggerKind = "comment" | "mention" | "message" | "published" | "engagement";
export type Trigger = { kind: TriggerKind; channelIds: string[]; /** Only comments, mentions and messages with one of these. */ keywords: string[]; /** Engagement: how many. */ count: number };
export type WaitUnit = "minutes" | "hours" | "days";
export type BranchTest = "keywords" | "network" | "answered" | "engagement";
export type Step =
  | { id: string; kind: "reply" | "comment" | "notify"; text: string }
  | { id: string; kind: "like" | "hide" | "done" | "stop" }
  | { id: string; kind: "wait"; amount: number; unit: WaitUnit }
  | { id: string; kind: "branch"; test: BranchTest; keywords: string[]; networks: string[]; count: number; yes: Step[]; no: Step[] };
export type StepKind = Step["kind"];
export type Body = { trigger: Trigger; steps: Step[] };
export type Status = "draft" | "live" | "paused";

/** One automation on the list. `body` is what the canvas shows: the draft. */
export type Automation = { id: string; brand_id: string; name: string; status: Status; body: Body; revision: number; live: Body | null; runs: number; last_run_at: string | null; error: string | null };

/** Triggers about something a person wrote, and those about our own post. */
export const onItem = (t: TriggerKind) => t === "comment" || t === "mention" || t === "message";

export const TRIGGERS: { value: TriggerKind; label: string }[] = [
  { value: "comment", label: "New comment" },
  { value: "mention", label: "New mention" },
  { value: "message", label: "New message" },
  { value: "published", label: "Post published" },
  { value: "engagement", label: "Engagement milestone" },
];

export const STEPS: { kind: StepKind; label: string; group: "Conversation" | "Post" | "Team" | "Flow"; on: TriggerKind[] | "all" }[] = [
  { kind: "reply", label: "Send reply", group: "Conversation", on: ["comment", "mention", "message"] },
  { kind: "like", label: "Like", group: "Conversation", on: ["comment", "mention"] },
  { kind: "hide", label: "Hide comment", group: "Conversation", on: ["comment"] },
  { kind: "done", label: "Mark as done", group: "Conversation", on: ["comment", "mention", "message"] },
  { kind: "comment", label: "Comment on the post", group: "Post", on: ["published", "engagement"] },
  { kind: "notify", label: "Email the team", group: "Team", on: "all" },
  { kind: "wait", label: "Wait", group: "Flow", on: "all" },
  { kind: "branch", label: "Branch", group: "Flow", on: "all" },
  { kind: "stop", label: "Stop", group: "Flow", on: "all" },
];
export const stepLabel = (k: StepKind) => STEPS.find((s) => s.kind === k)!.label;
export const fits = (k: StepKind, t: TriggerKind) => {
  const on = STEPS.find((s) => s.kind === k)!.on;
  return on === "all" || on.includes(t);
};
export const TESTS: { value: BranchTest; label: string; fits: (t: TriggerKind) => boolean }[] = [
  { value: "keywords", label: "Text contains", fits: () => true },
  { value: "network", label: "Network", fits: () => true },
  { value: "answered", label: "Answered by the team", fits: onItem },
  { value: "engagement", label: "Engagements", fits: (t) => !onItem(t) },
];

export const LIMITS = { steps: 30, depth: 3, keywords: 20, keyword: 60, text: 2000, waitDays: 30, count: 1_000_000 };

// Where it works -----------------------------------------------------------------------------------------------------

// X is left out: every read and reply there costs money, and X wants its own approval for automatic replies.
// YouTube is left out: a person writes or approves every reply there (appOnly.ts).
const ALL: NetworkId[] = ["facebook", "instagram", "threads", "linkedin-page", "bluesky", "mastodon"];
const WHERE: Record<TriggerKind, NetworkId[]> = { comment: ALL, mention: ["bluesky", "mastodon"], message: ["facebook", "instagram", "mastodon"], published: ALL, engagement: ALL };

/** Whether a trigger works on a network. `metaMessages`: Facebook and Instagram messages are read (Meta approved the app). */
export const listensOn = (network: string, t: TriggerKind, metaMessages: boolean) => WHERE[t].includes(network as NetworkId) && (t !== "message" || metaMessages || network === "mastodon");
/** Whether a step does anything on a network. */
export function worksOn(network: string, k: StepKind): boolean {
  const inbox = networkOf(network as NetworkId).inbox;
  return k === "like" ? !!inbox?.like : k === "hide" ? !!inbox?.hide : true;
}

// The shape ----------------------------------------------------------------------------------------------------------

export const newStepId = () => `s${Math.random().toString(36).slice(2, 9)}`;
export const emptyBody = (): Body => ({ trigger: { kind: "comment", channelIds: [], keywords: [], count: 50 }, steps: [] });

export function newStep(kind: StepKind, trigger: TriggerKind): Step {
  const id = newStepId();
  if (kind === "reply" || kind === "comment" || kind === "notify") return { id, kind, text: "" };
  if (kind === "wait") return { id, kind, amount: 1, unit: "hours" };
  if (kind === "branch") return { id, kind, test: onItem(trigger) ? "keywords" : "engagement", keywords: [], networks: [], count: 50, yes: [], no: [] };
  return { id, kind };
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const whole = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);
const words = (v: unknown, max: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max) : []);

export const splitKeywords = (v: string) => cleanKeywords(v.split(/[,\n]/));
function cleanKeywords(v: string[]): string[] {
  const seen = new Set<string>();
  return v
    .map((k) => k.normalize("NFC").trim().replace(/\s+/g, " ").slice(0, LIMITS.keyword))
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()))
    .slice(0, LIMITS.keywords);
}

/** A workflow from anything a browser or the database sends: known steps and fields only, inside the limits. It may
 *  still be unfinished (`problems`). */
export function cleanBody(raw: unknown): Body {
  const b = (raw ?? {}) as { trigger?: Record<string, unknown>; steps?: unknown };
  const t = b.trigger ?? {};
  let left = LIMITS.steps;
  const seen = new Set<string>();
  const list = (v: unknown, depth: number): Step[] => {
    const out: Step[] = [];
    for (const x of Array.isArray(v) ? v : []) {
      const s = (x ?? {}) as Record<string, unknown>;
      const kind = STEPS.find((k) => k.kind === s.kind)?.kind;
      if (!kind || left <= 0 || (kind === "branch" && depth >= LIMITS.depth)) continue;
      left--;
      const id = typeof s.id === "string" && /^s[a-z0-9]{1,20}$/.test(s.id) && !seen.has(s.id) ? s.id : newStepId();
      seen.add(id);
      if (kind === "reply" || kind === "comment" || kind === "notify") out.push({ id, kind, text: text(s.text, LIMITS.text) });
      else if (kind === "wait") out.push({ id, kind, amount: whole(s.amount, 1440), unit: s.unit === "minutes" || s.unit === "days" ? s.unit : "hours" });
      else if (kind === "branch")
        out.push({ id, kind, test: TESTS.find((q) => q.value === s.test)?.value ?? "keywords", keywords: cleanKeywords(words(s.keywords, 200)), networks: words(s.networks, 40), count: whole(s.count, LIMITS.count), yes: list(s.yes, depth + 1), no: list(s.no, depth + 1) });
      else out.push({ id, kind });
    }
    return out;
  };
  return {
    trigger: { kind: TRIGGERS.find((k) => k.value === t.kind)?.value ?? "comment", channelIds: [...new Set(words(t.channelIds, 200))], keywords: cleanKeywords(words(t.keywords, 200)), count: whole(t.count ?? 50, LIMITS.count) },
    steps: list(b.steps, 0),
  };
}

const UNIT_MS: Record<WaitUnit, number> = { minutes: 60_000, hours: 3_600_000, days: 86_400_000 };
export const waitMs = (s: { amount: number; unit: WaitUnit }) => s.amount * UNIT_MS[s.unit];

/** The network with the shortest text, among these. */
export const tightest = (networks: string[]) => networks.map((x) => networkOf(x as NetworkId)).reduce<{ name: string; limit: number } | null>((a, x) => (!a || x.limit < a.limit ? { name: x.name, limit: x.limit } : a), null);

/** Reports each reply that always comes after another one. Returns whether every way through these steps replies. */
function answersOnce(steps: Step[], before: boolean, twice: (id: string) => void): boolean {
  let replied = before;
  for (const s of steps) {
    if (s.kind === "reply") {
      if (replied) twice(s.id);
      replied = true;
    } else if (s.kind === "branch") {
      const yes = answersOnce(s.yes, replied, twice);
      const no = answersOnce(s.no, replied, twice);
      replied = yes && no;
    }
  }
  return replied;
}

/** What still has to be filled in before it can go live: the trigger's or a step's id, and what to do. `networks` are
 *  the trigger's channels' networks. */
export function problems(b: Body, networks: string[], metaMessages: boolean): { id: string; text: string }[] {
  const out: { id: string; text: string }[] = [];
  const t = b.trigger;
  if (!networks.length) out.push({ id: "trigger", text: "Select at least one channel" });
  const bad = networks.find((n) => !listensOn(n, t.kind, metaMessages));
  if (bad) out.push({ id: "trigger", text: `${networkOf(bad as NetworkId).name} doesn't support this trigger` });
  if (t.kind === "engagement" && t.count < 1) out.push({ id: "trigger", text: "Enter a number of engagements" });
  if (!b.steps.length) out.push({ id: "trigger", text: "Add at least one step" });
  if (onItem(t.kind)) answersOnce(b.steps, false, (id) => out.push({ id, text: "Each conversation gets one automatic reply. Remove this step" }));
  walk(b.steps, (s, above) => {
    const say = (text: string) => out.push({ id: s.id, text });
    const w = find(b.steps, s.id)!;
    if (w.index && ends(w.list.slice(0, w.index))) return say("This step comes after a Stop, so it never runs");
    if (!fits(s.kind, t.kind)) return say(`${stepLabel(s.kind)} isn't available for this trigger`);
    const on = networks.filter((n) => worksOn(n, s.kind));
    if (networks.length && !on.length) return say("The selected channels don't support this step");
    if (s.kind === "reply" || s.kind === "comment" || s.kind === "notify") {
      if (!s.text.trim()) return say(s.kind === "reply" ? "Enter a reply" : s.kind === "comment" ? "Enter a comment" : "Enter a message");
      const tight = s.kind === "notify" ? null : tightest(on);
      if (tight && [...s.text.trim()].length > tight.limit) say(`${tight.name} takes up to ${tight.limit.toLocaleString("en-US")} characters`);
    } else if (s.kind === "wait") {
      if (s.amount < 1) say("Enter how long to wait");
      else if (waitMs(s) > LIMITS.waitDays * UNIT_MS.days) say(`Waits are up to ${LIMITS.waitDays} days`);
    } else if (s.kind === "branch") {
      if (!TESTS.find((q) => q.value === s.test)!.fits(t.kind)) say("Select a condition");
      else if (s.test === "keywords" && !s.keywords.length) say("Enter at least one keyword");
      else if (s.test === "network" && !s.networks.length) say("Select at least one network");
      else if (s.test === "engagement" && s.count < 1) say("Enter a number of engagements");
    } else if (s.kind === "hide" && !t.keywords.length && !above.some((p) => p.step.kind === "branch" && p.step.test === "keywords" && p.path === "yes"))
      // Without a keyword this would hide every comment.
      say("Add keywords to the trigger, or place this step in a keyword branch");
  });
  return out;
}

// How it reads -------------------------------------------------------------------------------------------------------

const n = (v: number) => v.toLocaleString("en-US");
export function triggerWords(t: Trigger): string {
  if (t.kind === "engagement") return `${n(t.count)} ${t.count === 1 ? "engagement" : "engagements"} on a post`;
  const label = TRIGGERS.find((x) => x.value === t.kind)!.label;
  return onItem(t.kind) && t.keywords.length ? `${label}: ${t.keywords.join(", ")}` : label;
}
export function stepWords(s: Step): string {
  if (s.kind === "reply" || s.kind === "comment" || s.kind === "notify") return s.text.trim() || stepLabel(s.kind);
  if (s.kind === "wait") return `${n(s.amount)} ${s.amount === 1 ? s.unit.slice(0, -1) : s.unit}`;
  if (s.kind === "branch") {
    if (s.test === "keywords") return s.keywords.length ? `Text contains ${s.keywords.join(", ")}` : "Text contains";
    if (s.test === "network") return s.networks.length ? `Network is ${s.networks.map((x) => networkOf(x as NetworkId).name).join(", ")}` : "Network";
    return s.test === "answered" ? "Answered by the team" : `At least ${n(s.count)} engagements`;
  }
  return { like: "Like the comment", hide: "Hide it from the post", done: "Close the conversation", stop: "End the automation" }[s.kind];
}

// What starts it -----------------------------------------------------------------------------------------------------

/** Scripts written without spaces between words: a keyword is looked for anywhere in the text. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** Whether the text has the keyword as a whole word ("price" isn't in "priceless"), whatever the case. */
export function hasKeyword(value: string, keyword: string): boolean {
  const t = value.normalize("NFC").toLowerCase().replace(/\s+/g, " ");
  const k = keyword.normalize("NFC").toLowerCase();
  if (UNSPACED.test(k)) return t.includes(k);
  const esc = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "u").test(t);
}

export type RuleItem = { id: string; channel_id: string; kind: InboxKind; network_id: string; thread_id: string; post_remote_id: string | null; author_id: string | null; author_name: string; text: string; created_at: string; mine: boolean };
/** A comment older than this starts nothing: a late automatic reply is worse than none. */
export const FRESH_MS = 24 * 3600_000;

/** Whether an item starts an automation that was switched on at `enabledAt`. */
export function starts(t: Trigger, enabledAt: string, i: RuleItem, network: string, now: number): boolean {
  if (i.mine) return false;
  const at = Date.parse(i.created_at);
  if (!(at >= Date.parse(enabledAt)) || now - at > FRESH_MS) return false;
  // Comments straight on the post: a reply inside someone's thread is often meant for another person. Mastodon calls
  // every comment a reply.
  const kinds: InboxKind[] = t.kind === "message" ? ["dm"] : t.kind === "mention" ? ["mention"] : t.kind === "comment" ? (network === "mastodon" ? ["comment", "reply"] : ["comment"]) : [];
  return kinds.includes(i.kind) && (!t.keywords.length || t.keywords.some((k) => hasKeyword(i.text, k)));
}

/** A run is once per person on a post, and in messages once a day; without a name, once per comment. An automation that
 *  hides comments takes every one. */
export function personKey(b: Body, i: RuleItem): string {
  let hides = false;
  walk(b.steps, (s) => void (hides ||= s.kind === "hide"));
  if (hides || !i.author_id) return i.id;
  const where = i.kind === "dm" ? `${i.thread_id}|${i.created_at.slice(0, 10)}` : (i.post_remote_id ?? i.thread_id);
  return `${i.channel_id}|${where}|${i.author_id}`;
}

/** Automatic replies, comments and emails one channel sends in an hour; past it the step is skipped. */
export const HOURLY = 30;

// How a run moves ----------------------------------------------------------------------------------------------------

export type Entry = { id: string; status: "done" | "skipped" | "failed" | "waiting"; at: string; note?: string; path?: "yes" | "no" };
export type RunStatus = "pending" | "running" | "waiting" | "done" | "failed" | "stopped";
export type RunEnd = { status: "done" | "waiting" | "failed"; stepId: string | null; log: Entry[]; wakeAt: string | null; reason: string | null };
export type Effects = {
  /** Does a step. Returns why it was skipped, or null when it was done; throws when it failed. */
  act: (s: Step) => Promise<string | null>;
  test: (s: Extract<Step, { kind: "branch" }>) => Promise<boolean>;
  /** Keeps where the run is after each step. False when the run was stopped or taken over: it ends there. */
  save: (stepId: string | null, log: Entry[]) => Promise<boolean>;
  now: () => number;
};

/** Moves a run on from where it is until it waits, fails or ends. Null when it was stopped meanwhile. */
export async function advance(b: Body, from: { stepId: string | null; log: Entry[] }, fx: Effects): Promise<RunEnd | null> {
  let log = from.log;
  let at: string | null = from.stepId ?? b.steps[0]?.id ?? null;
  const add = (e: Omit<Entry, "at">) => (log = [...log.filter((x) => x.id !== e.id), { ...e, at: new Date(fx.now()).toISOString() }]);
  while (at) {
    const s = find(b.steps, at)?.step;
    if (!s) break;
    if (s.kind === "stop") {
      add({ id: s.id, status: "done" });
      break;
    }
    let next = nextAfter(b.steps, s.id);
    try {
      if (s.kind === "wait") {
        const began = log.find((e) => e.id === s.id && e.status === "waiting");
        const until = (began ? Date.parse(began.at) : fx.now()) + waitMs(s);
        if (until > fx.now()) {
          if (!began) add({ id: s.id, status: "waiting" });
          return { status: "waiting", stepId: s.id, log, wakeAt: new Date(until).toISOString(), reason: null };
        }
        add({ id: s.id, status: "done" });
      } else if (s.kind === "branch") {
        const path = (await fx.test(s)) ? "yes" : "no";
        next = enterPath(b.steps, s, path);
        add({ id: s.id, status: "done", path });
      } else {
        const skipped = await fx.act(s);
        add({ id: s.id, status: skipped ? "skipped" : "done", ...(skipped ? { note: skipped } : {}) });
      }
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      add({ id: s.id, status: "failed", note: reason.slice(0, 300) });
      return { status: "failed", stepId: s.id, log, wakeAt: null, reason };
    }
    at = next;
    if (at && !(await fx.save(at, log))) return null;
  }
  return { status: "done", stepId: null, log, wakeAt: null, reason: null };
}

export type Mark = "done" | "failed" | "waiting" | "skipped" | "none";
/** Each step's state in one run, for the canvas. */
export function runMarks(b: Body, log: Entry[], run: { status: RunStatus; step_id: string | null }): Record<string, Mark> {
  const out: Record<string, Mark> = { trigger: "done" };
  walk(b.steps, (s) => {
    const e = log.find((x) => x.id === s.id);
    const ended = run.status === "stopped" && e?.status === "waiting";
    out[s.id] = e ? (ended ? "none" : e.status) : "none";
  });
  return out;
}
export const depthOf = (steps: Step[], id: string | null): number => (id ? 1 + depthOf(steps, find(steps, id)?.parent?.step.id ?? null) : 0);
export const stepCount = (steps: Step[]): number => steps.reduce((a, s) => a + 1 + pathsOf(s).reduce((x, [, l]) => x + stepCount(l), 0), 0);
