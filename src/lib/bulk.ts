// Bulk posts, kept free of Supabase so the browser can show the preview and tests can run it: a CSV file read into
// one planned post per row (with every problem found per row before anything is saved), and the times a stack of
// uploaded files is spread over. The server reads the same file again with the same rules before it saves. Files
// from Buffer and Hootsuite are read as they are (importFormats.ts).
import { parseCsv } from "./csv";
import { blankish, channelsForLabel, decideOrders, detectLayout, familyOf, isPublished, norm, readStamp, withLink, type Field, type Source, type Stamp, type YearLast } from "./importFormats";
import { fieldShown, networkOf, type NetworkId, textLength } from "./networks";
import { nextQueueSlot, todayIn, zonedInstant, type Slot } from "./queue";
import { splitThread } from "./thread";

export const MAX_ROWS = 500;
/** Server actions take up to 1 MB, and the file goes along with every save. */
export const MAX_CSV = 900_000;

export type BulkChannel = { id: string; name: string; username?: string | null; network: NetworkId; brand_id: string | null; status: string };

export type BulkRow = {
  /** The line in the file (the header, when there is one, is line 1). */
  line: number;
  at: string | null;
  /** No time in the file (Buffer's blank Posting Time): scheduling takes the next free queue slot. */
  queue: boolean;
  channelIds: string[];
  /** Labels from the file that matched no channel ("" for a row naming none), each answered by a pick in the sheet. */
  unmatched: string[];
  text: string;
  mediaUrl: string | null;
  mediaAlt: string | null;
  firstComment: string | null;
  title: string | null;
  /** Pinterest's board and destination link, from Buffer's template. */
  board: string | null;
  link: string | null;
  /** A campaign by name: an existing one, or a new one made on import. */
  campaign: string | null;
  /** Problems that stop the row being saved at all. */
  errors: string[];
  /** Settings a network needs before it can go out (a YouTube title): the row can only be a draft. */
  holds: string[];
};

/** What the person picked in the sheet, sent along with every save so the server reads the file the same way. */
export type BulkChoices = {
  /** How year-last dates are written, when every date in the file fits both. */
  dateOrder?: YearLast;
  /** Channels for each label that matched none (by its normalized text; "" for rows naming no channel). */
  channelMap?: Record<string, string[]>;
};

export type BulkParse = {
  rows: BulkRow[];
  /** For the file as a whole (no header, too many rows). */
  error: string | null;
  source: Source;
  /** Rows the export marks as already published, left out. */
  skipped: number;
  /** Every date fits day/month and month/day: the person picks. */
  askDateOrder: boolean;
  /** Labels in the file that match no channel by themselves, with how many rows use each, in file order. The sheet
   * keeps a channel pick for each, picked or not. */
  unmatched: { label: string; rows: number }[];
};

/** Settings every channel starts with (each network field's default), plus the row's first comment, title, board and link. */
export function settingsFor(network: NetworkId, extra: { firstComment?: string | null; title?: string | null; board?: string | null; link?: string | null } = {}): Record<string, string> {
  const fields = networkOf(network).fields ?? [];
  const out: Record<string, string> = Object.fromEntries(fields.filter((f) => f.initial).map((f) => [f.key, f.initial!]));
  const has = (key: string) => fields.some((f) => f.key === key);
  if (extra.firstComment && has("first_comment")) out.first_comment = extra.firstComment;
  if (extra.title && has("title")) out.title = extra.title;
  if (extra.board && has("board")) out.board = extra.board;
  // Reddit's link makes a link post, which can't hold the row's files: Buffer's link is for Pinterest's pin link.
  if (extra.link && has("link") && network !== "reddit") out.link = extra.link;
  return out;
}

const whenOf = (s: Stamp | null, timeZone: string): Date | null => (!s ? null : "instant" in s ? s.instant : zonedInstant(s.y, s.m - 1, s.d, s.hh, s.mm, timeZone));

/** Read a date ("2026-11-05" or "2026/11/05") and a time ("09:30", "9:30 PM") as an instant in the zone. */
export function readWhen(date: string, time: string, timeZone: string): Date | null {
  return whenOf(readStamp(date, time, { first: "ymd", last: null }), timeZone);
}

/** Channel names or networks ("LinkedIn | X", "Acme Page", "@acme (Twitter)"). A network picks every channel on it. */
export function matchChannels(cell: string, channels: BulkChannel[]): { ids: string[]; unknown: string[] } {
  const labels = cell.split(/[|;,\n]/).map((raw) => raw.trim()).filter((raw) => norm(raw));
  const found = labels.map((label) => ({ label, hits: channelsForLabel(label, channels) }));
  return { ids: [...new Set(found.flatMap((f) => f.hits.map((c) => c.id)))], unknown: found.filter((f) => !f.hits.length).map((f) => f.label) };
}

/** Every row of the file as a planned post, read the way its tool wrote it. */
export function parseBulk(csv: string, channels: BulkChannel[], timeZone: string, now = new Date(), choices: BulkChoices = {}): BulkParse {
  const empty = { rows: [], source: "capybaroar" as Source, skipped: 0, askDateOrder: false, unmatched: [] };
  const table = parseCsv(csv);
  if (!table.length) return { ...empty, error: "This file is empty" };
  const { source, header, at } = detectLayout(table);
  const body = header ? table.slice(1) : table;
  const cell = (r: string[], col: Field) => (at[col] == null ? "" : (r[at[col]!] ?? "").trim());
  const published = body.filter((r) => isPublished(cell(r, "status"), cell(r, "postUrl")));
  // An export of posts that already went out (Buffer's posts.csv, Later's analytics) may have none of our columns.
  if (body.length && published.length === body.length) return { ...empty, source, skipped: body.length, error: null };
  if (source === "capybaroar" && (at.date == null || at.text == null)) return { ...empty, error: "The first row needs the columns date, time, channels and text" };
  if (source === "buffer" && at.text == null) return { ...empty, source, error: "The first row needs the column Text" };
  if (body.length > MAX_ROWS) return { ...empty, source, error: `Up to ${MAX_ROWS} rows at a time` };
  const live = body.map((r, i) => ({ r, line: i + (header ? 2 : 1) })).filter(({ r }) => !isPublished(cell(r, "status"), cell(r, "postUrl")));
  const decided = decideOrders(live.map(({ r }) => ({ date: cell(r, "date"), time: cell(r, "time") })));
  const orders = { first: decided.first, last: decided.ask ? (choices.dateOrder ?? null) : decided.last };
  const byId = new Map(channels.map((c) => [c.id, c]));
  const mapped = (label: string) => (choices.channelMap?.[norm(label)] ?? []).filter((id) => byId.has(id));
  const counts = new Map<string, { label: string; rows: number }>();
  const rows = live.map(({ r, line }): BulkRow => {
    const errors: string[] = [];
    const holds: string[] = [];
    const link = blankish(cell(r, "link"));
    const raw = cell(r, "text").replace(/\r\n/g, "\n");
    const text = source === "hootsuite" ? withLink(raw, link) : raw;
    const media = blankish(cell(r, "media"));
    // Hootsuite's column D is only read when it holds a link (the template has no such column).
    const mediaUrl = (source === "hootsuite" && !/^https?:/i.test(media) ? "" : media) || null;
    const firstComment = cell(r, "comment") || null;
    const title = cell(r, "title") || null;
    const board = cell(r, "board") || null;
    const campaign = cell(r, "campaign").replace(/\s+/g, " ").trim() || null;
    if (campaign && [...campaign].length > 60) errors.push("Campaign names are up to 60 characters");
    if (source === "hootsuite" && link && !/^https?:\/\/\S+$/i.test(link)) errors.push("The link must start with http:// or https://");
    const [date, time] = [cell(r, "date"), cell(r, "time")];
    // Buffer's blank Posting Time means the next free queue slot.
    const queue = source === "buffer" && !date;
    const when = queue ? null : whenOf(readStamp(date, time, orders), timeZone);
    if (!queue) {
      if (!when && familyOf(date, time) === "last" && !orders.last) errors.push("Pick how dates are written: day/month or month/day");
      else if (!when) errors.push(source === "capybaroar" ? "Use a date like 2026-11-05 and a time like 09:30" : `Can't read the date "${[date, time].filter(Boolean).join(" ")}"`);
      else if (when.getTime() < now.getTime() + 60000) errors.push("Pick a time in the future");
    }
    const named = cell(r, "channels");
    const { ids: fileIds, unknown } = named ? matchChannels(named, channels) : { ids: [], unknown: [""] };
    const unmatched = unknown.filter((u) => !mapped(u).length);
    for (const u of unknown) counts.set(norm(u), { label: u, rows: (counts.get(norm(u))?.rows ?? 0) + 1 });
    const ids = [...new Set([...fileIds, ...unknown.flatMap(mapped)])];
    for (const u of unmatched) errors.push(u ? `No channel called "${u}": pick one for it` : "Pick a channel for this row");
    const picked = ids.map((id) => byId.get(id)!);
    if (new Set(picked.map((c) => c.brand_id)).size > 1) errors.push("Pick channels from one brand");
    if (mediaUrl && !/^https?:\/\/\S+$/i.test(mediaUrl)) errors.push("The media URL must start with http:// or https://");
    if (!text && !mediaUrl) errors.push("Write something or add a media URL");
    if (firstComment && picked.length && !picked.some((c) => (networkOf(c.network).fields ?? []).some((f) => f.key === "first_comment"))) errors.push("These channels don't take a first comment");
    for (const c of picked) {
      const n = networkOf(c.network);
      if (c.status === "reconnect") errors.push(`Reconnect ${c.name} first`);
      // A line holding only --- starts the next post of a thread. Networks without threads post the first only.
      const parts = splitThread(text);
      if (textLength(n.id, parts.text) > n.limit) errors.push(`${c.name}: ${n.name} posts are up to ${n.limit.toLocaleString("en-US")} characters`);
      if (n.thread) parts.thread.forEach((p, k) => textLength(n.id, p.text) > n.limit && errors.push(`${c.name}: post ${k + 2} of the thread is over ${n.limit.toLocaleString("en-US")} characters`));
      if (n.needsMedia && !mediaUrl) errors.push(`${c.name}: ${n.name} needs a picture or video`);
      const settings = settingsFor(c.network, { firstComment, title, board, link: source === "buffer" ? link : null });
      for (const f of n.fields ?? []) if (f.required && fieldShown(f, settings, n.fields) && !settings[f.key]?.trim()) holds.push(`${c.name}: ${f.label} is required`);
    }
    return { line, at: when?.toISOString() ?? null, queue, channelIds: ids, unmatched, text, mediaUrl, mediaAlt: cell(r, "alt") || null, firstComment, title, board, link: source === "buffer" ? link || null : null, campaign, errors, holds };
  });
  return {
    rows,
    error: rows.length ? null : "This file has a header and no rows",
    source,
    skipped: body.length - live.length,
    askDateOrder: decided.ask,
    unmatched: [...counts.values()],
  };
}

/** One post a day at a wall-clock time in the zone, starting today if that time is still ahead. */
export function dailyTimes(n: number, time: string, timeZone: string, now = new Date()): Date[] {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m || n <= 0) return [];
  const t = todayIn(timeZone, now);
  const out: Date[] = [];
  for (let i = 0; out.length < n && i < n + 2; i++) {
    const day = new Date(Date.UTC(t.y, t.m, t.d + i));
    const at = zonedInstant(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), +m[1], +m[2], timeZone);
    if (at.getTime() > now.getTime() + 60000) out.push(at);
  }
  return out;
}

/** The queue's next free slots, one per post, each taken before the next is looked for. Null when they run out. */
export function queueTimes(n: number, slots: Slot[], timeZone: string, taken: Set<number>, now = new Date()): Date[] | null {
  const busy = new Set(taken);
  const out: Date[] = [];
  for (let i = 0; i < n; i++) {
    const at = nextQueueSlot(slots, timeZone, busy, now);
    if (!at) return null;
    busy.add(at.getTime());
    out.push(at);
  }
  return out;
}

/** A sample file with every column, for people starting from nothing. */
export const TEMPLATE = "date,time,channels,text,media url,first comment,campaign\n2026-12-01,09:30,LinkedIn | X,\"Our winter launch is live, read more at https://example.com\",,,Winter launch\n";
