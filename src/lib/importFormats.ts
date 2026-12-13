// Files from other schedulers, read as they are, so switching takes one file. Pure (no Supabase): the browser runs it
// for the preview, the server again before it saves, and tests run it directly.
//
// Where each tool's columns come from (read 2026-12-13):
// - Buffer bulk upload template: https://support.buffer.com/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H
//   Header row "Text", "Image URL", "Tags", "Posting Time" ("YYYY-MM-DD HH:mm", 24 hours, blank = next queue slot),
//   "Board Name" (Pinterest), and for Pinterest "Title", "Alt Text", "Link"; an older "Description" column stands in
//   for "Text". One file per channel, so the file names no channel.
// - Buffer Insights export: https://support.buffer.com/articles/using-insights-in-buffer-x4gLauQU5a
//   A zip holding summary.csv, posts.csv and timeseries.csv; posts.csv has one row per published post (post ID,
//   published date and time, excerpt, type, post URL, tags, metrics). The article names the fields, not the header
//   spellings, so a row is known as published by its post URL or its status, never by an exact header.
// - Hootsuite Bulk Composer: https://help.hootsuite.com/s/article/bulk-schedule?language=en_US
//   No header row. Column A date and time, 24 hours, in one of day/month/year, month/day/year, year/month/day or
//   year/day/month, "one format exclusively throughout your CSV"; column B the post text; column C an optional
//   link. Images are added after upload in Hootsuite; a column D holding a link to a file is read as the media URL.
//   Social accounts are picked at upload, so the file names no channel.
// - Later: https://help.later.com/en/articles/14685185 (Export Instagram Analytics as a CSV). Later's help centre
//   documents no export of scheduled posts and no bulk CSV; its CSV exports are analytics of posts already
//   published (Instagram Detailed Post Performance and the like), which are skipped as published.

import { NETWORKS, type NetworkId } from "./networks";

export type Source = "capybaroar" | "buffer" | "hootsuite";

export const SOURCE_NAME: Record<Source, string> = { capybaroar: "Capybaroar", buffer: "Buffer", hootsuite: "Hootsuite" };

export type Field = "date" | "time" | "channels" | "text" | "media" | "comment" | "title" | "campaign" | "link" | "board" | "alt" | "status" | "postUrl";

export type Layout = {
  source: Source;
  /** Whether the first row names the columns (Hootsuite's file starts with a post). */
  header: boolean;
  at: Partial<Record<Field, number>>;
};

// Runs of whitespace, folded to one space: "Image   URL" reads as "image url".
const SPACES = /\s+/g;
export const norm = (s: string) => s.trim().toLowerCase().replace(SPACES, " ");

/** Our own columns, with the names other tools and spreadsheets often use for them. */
const OWN: Partial<Record<Field, readonly string[]>> = {
  date: ["date", "day", "scheduled at", "scheduled date", "scheduled time", "publish date", "publish at", "post date", "send at", "date and time", "datetime", "posting time"],
  time: ["time", "hour", "post time", "publish time"],
  channels: ["channels", "channel", "network", "networks", "profile", "profiles", "account", "accounts", "social network", "platform", "platforms", "social profile", "social account", "handle"],
  text: ["text", "message", "content", "post", "caption", "post text", "body", "copy", "description"],
  media: ["media", "media url", "media_url", "mediaurl", "image", "image url", "video", "url", "photo url", "picture url", "attachment"],
  comment: ["first comment", "first_comment", "firstcomment", "comment"],
  title: ["title"],
  campaign: ["campaign", "campaign name", "tag", "label"],
  status: ["status", "post status"],
  postUrl: ["post url", "post link", "permalink", "post permalink", "link to post"],
};

/** Buffer's bulk upload template, by its own (case-sensitive there) column titles. */
const BUFFER: Partial<Record<Field, readonly string[]>> = {
  text: ["text"],
  media: ["image url"],
  date: ["posting time"],
  board: ["board name"],
  title: ["title"],
  alt: ["alt text"],
  link: ["link"],
  status: ["status"],
  postUrl: OWN.postUrl,
};

/** Hootsuite's columns by position: A date and time, B text, C link, D a media link. */
const HOOTSUITE_AT: Layout["at"] = { date: 0, text: 1, link: 2, media: 3 };
const HOOTSUITE_MIN_COLUMNS = 2;

const columnsOf = (head: string[], names: Partial<Record<Field, readonly string[]>>): Layout["at"] =>
  Object.fromEntries((Object.entries(names) as [Field, readonly string[]][]).map(([field, list]) => [field, head.findIndex((h) => list.includes(h))] as const).filter(([, i]) => i >= 0));

// A numeric date followed by a time, which is how a Hootsuite file starts. Matches "25/12/2026 09:30" and
// "2026-12-25T09:30"; rejects "Date" and "25/12/2026" (no time).
const DATE_TIME = /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}[T ]+\d{1,2}:\d{2}/;

/** Which tool made the file, from its first row, and where each of our fields is. */
export function detectLayout(table: string[][]): Layout {
  const first = table[0] ?? [];
  if (first.length >= HOOTSUITE_MIN_COLUMNS && DATE_TIME.test(first[0].trim()) && first[1].trim()) return { source: "hootsuite", header: false, at: HOOTSUITE_AT };
  const head = first.map(norm);
  const own = columnsOf(head, OWN);
  if (own.channels == null && head.includes("text") && (head.includes("image url") || head.includes("posting time"))) return { source: "buffer", header: true, at: columnsOf(head, BUFFER) };
  // Buffer's older Pinterest template has Description where the newer one has Text.
  if (own.channels == null && head.includes("description") && head.includes("board name")) return { source: "buffer", header: true, at: { ...columnsOf(head, BUFFER), text: head.indexOf("description") } };
  return { source: "capybaroar", header: true, at: own };
}

// Statuses meaning the post already went out. Matches "sent", "Published"; rejects "scheduled", "draft".
const PUBLISHED_STATUS = /^(sent|published|posted)$/i;
// A whole cell holding one web link. Matches "https://x.com/acme/status/1"; rejects "n/a" and "ftp://x".
const WEB_LINK = /^https?:\/\/\S+$/i;

/** A row the export says already went out: a status like Buffer's "sent", or a live post URL. */
export const isPublished = (status: string, postUrl: string): boolean => PUBLISHED_STATUS.test(status.trim()) || WEB_LINK.test(postUrl.trim());

// Cells meaning "nothing here". Matches "N/A", "na", "-"; rejects "nab".
const BLANK_MARK = /^(n\/?a|none|-)$/i;

/** Hootsuite's "N/A" and other empty markers mean no link. */
export const blankish = (v: string) => (BLANK_MARK.test(v.trim()) ? "" : v.trim());

/** Hootsuite puts the link at the end of the message. */
export function withLink(text: string, link: string): string {
  if (!link || text.includes(link)) return text;
  return text ? `${text} ${link}` : link;
}

// Dates

/** How a numeric date is written. Year-first dates use ymd or ydm, year-last ones dmy or mdy. */
export type DateOrder = "ymd" | "ydm" | "dmy" | "mdy";
export type YearLast = "dmy" | "mdy";
export type Orders = { first: "ymd" | "ydm"; last: YearLast | null };
/** A wall-clock time to read in the workspace zone, or an exact instant when the cell carried its own offset. */
export type Stamp = { y: number; m: number; d: number; hh: number; mm: number } | { instant: Date };

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH_PREFIX = 3;
const YEAR_DIGITS = 4;
const MIN_YEAR = 1000;
const HOURS_ON_CLOCK = 12;
const LAST_HOUR = 23;
const LAST_MINUTE = 59;

// Three numbers split by - / or . ("2026-12-25", "25/12/2026", "12.25.2026"); rejects "25 Dec 2026".
const NUMERIC = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})$/;
// An ISO time with its own offset: "2026-12-25T09:30:00Z", "2026-12-25T09:30+01:00"; rejects "2026-12-25T09:30".
const ISO_ZONED = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:?\d{2})$/i;
// An offset written without a colon, to add one: "+0100" becomes "+01:00"; "+01:00" is left alone.
const BARE_OFFSET = /^([+-]\d{2})(\d{2})$/;
// A month written out, either way round, with an optional time after it: "25 Dec 2026", "December 25th, 2026 at 9:30
// AM", "Dec 25 2026 21:30"; rejects "25/12/2026".
const NAMED = /^(?:(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?,?\s+(\d{4})|([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4}))(?:,?\s+(?:at\s+)?(.+))?$/i;
// A 12-hour time: "9:30 PM", "9 pm", "12:15 a.m."; rejects "21:30".
const CLOCK_12 = /^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])\.?\s*(?:m\.?)?$/i;
// A 24-hour time: "09:30", "21:30:00"; rejects "9.30" and "9 pm".
const CLOCK_24 = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/;
// A date and a time in one cell, split at the first space or T: "2026-12-25 09:30" and "2026-12-25T09:30"; rejects
// "2026-12-25".
const DAY_AND_CLOCK = /^(\S+)[T ](.+)$/;
// What is left after the date of a written-out date: ", at " in "Dec 25, 2026, at 9:30"; rejects "9:30".
const NAMED_JOIN = /,?\s+(at\s+)?$/i;

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const validDay = (y: number, m: number, d: number) => y >= MIN_YEAR && m >= 1 && m <= HOURS_ON_CLOCK && d >= 1 && d <= daysIn(y, m);

/** "dec", "Dec.", "December" and "sept" are month 12, 12, 12 and 9; anything else is 0. */
function monthOf(word: string): number {
  const w = word.toLowerCase();
  return MONTHS.findIndex((m) => w.length >= MONTH_PREFIX && (m.startsWith(w) || (w === "sept" && m === "september"))) + 1;
}

/** "09:30", "9:30 PM", "9 pm", "21:30:00". */
export function readTime(t: string): { hh: number; mm: number } | null {
  const ampm = CLOCK_12.exec(t.trim());
  if (ampm) {
    const h = +ampm[1];
    const mm = +(ampm[2] ?? 0);
    if (h < 1 || h > HOURS_ON_CLOCK || mm > LAST_MINUTE) return null;
    return { hh: (h % HOURS_ON_CLOCK) + (ampm[3].toLowerCase() === "p" ? HOURS_ON_CLOCK : 0), mm };
  }
  const h24 = CLOCK_24.exec(t.trim());
  if (!h24 || +h24[1] > LAST_HOUR || +h24[2] > LAST_MINUTE) return null;
  return { hh: +h24[1], mm: +h24[2] };
}

/** The date and time parts of a cell, or of a date cell and a time cell. */
function split(date: string, time: string): { day: string; clock: string } {
  const d = date.trim().replace(SPACES, " ");
  const t = time.trim();
  if (t) return { day: d, clock: t };
  const named = NAMED.exec(d);
  if (named) return { day: d.slice(0, d.length - (named[7]?.length ?? 0)).replace(NAMED_JOIN, ""), clock: named[7] ?? "" };
  const both = DAY_AND_CLOCK.exec(d);
  return both ? { day: both[1], clock: both[2] } : { day: d, clock: "" };
}

/** Year-first or year-last, for a numeric date; null for a written-out month or anything else. */
export function familyOf(date: string, time = ""): "first" | "last" | null {
  const m = NUMERIC.exec(split(date, time).day);
  if (!m) return null;
  if (m[1].length === YEAR_DIGITS) return "first";
  return m[3].length === YEAR_DIGITS ? "last" : null;
}

/** The year, month and day of a numeric date under the orders; null when a year-last date has no order yet. */
function numericDay(num: RegExpExecArray, orders: Orders): [number, number, number] | null {
  const [a, b, c] = [+num[1], +num[2], +num[3]];
  if (num[1].length === YEAR_DIGITS) return orders.first === "ymd" ? [a, b, c] : [a, c, b];
  if (num[3].length !== YEAR_DIGITS || !orders.last) return null;
  return orders.last === "dmy" ? [c, b, a] : [c, a, b];
}

/** The year, month and day of a written-out date: "25 Dec 2026" or "Dec 25, 2026". */
function namedDay(day: string): [number, number, number] | null {
  const m = NAMED.exec(day);
  if (!m) return null;
  const [, dayFirst, monthAfter, yearAfter, monthFirst, dayAfter, yearLast] = m;
  return dayFirst ? [+yearAfter, monthOf(monthAfter), +dayFirst] : [+yearLast, monthOf(monthFirst), +dayAfter];
}

/** Read one date and time. The orders say how numeric dates are written; a year-last date needs `last`. */
export function readStamp(date: string, time: string, orders: Orders): Stamp | null {
  const zoned = time.trim() ? null : ISO_ZONED.exec(date.trim());
  if (zoned) {
    const offset = zoned[3].toUpperCase() === "Z" ? "Z" : zoned[3].replace(BARE_OFFSET, "$1:$2");
    const at = new Date(`${zoned[1]}T${zoned[2]}${offset}`);
    return Number.isNaN(at.getTime()) ? null : { instant: at };
  }
  const { day, clock } = split(date, time);
  const t = readTime(clock);
  if (!t) return null;
  const num = NUMERIC.exec(day);
  const ymd = num ? numericDay(num, orders) : namedDay(day);
  if (!ymd || !validDay(ymd[0], ymd[1], ymd[2])) return null;
  return { y: ymd[0], m: ymd[1], d: ymd[2], ...t };
}

const YEAR_FIRST: ReadonlySet<DateOrder> = new Set(["ymd", "ydm"]);

/**
 * How the file writes its dates, decided from every date in it (Hootsuite asks for one format throughout). Year-first
 * dates are year/month/day unless some only make sense as year/day/month. Year-last dates are day/month or month/day:
 * when every date fits both, `ask` is true and the person picks.
 */
export function decideOrders(cells: { date: string; time: string }[]): Orders & { ask: boolean } {
  const ordersFor = (order: DateOrder): Orders => (order === "ymd" || order === "ydm" ? { first: order, last: null } : { first: "ymd", last: order });
  const inFamily = (order: DateOrder) => cells.filter((c) => familyOf(c.date, c.time) === (YEAR_FIRST.has(order) ? "first" : "last"));
  // The time is checked on its own; here only whether the date makes sense in this order.
  const fitting = (order: DateOrder) => inFamily(order).filter((c) => readStamp(split(c.date, c.time).day, "00:00", ordersFor(order))).length;
  const fits = (order: DateOrder) => fitting(order) === inFamily(order).length;
  const first = fits("ymd") || !fits("ydm") ? "ymd" : "ydm";
  if (!inFamily("dmy").length) return { first, last: null, ask: false };
  const [dmy, mdy] = [fits("dmy"), fits("mdy")];
  if (dmy && mdy) return { first, last: null, ask: true };
  if (dmy || mdy) return { first, last: dmy ? "dmy" : "mdy", ask: false };
  // Neither fits every row: keep the one that fits more, and the rest show their own error.
  return { first, last: fitting("mdy") > fitting("dmy") ? "mdy" : "dmy", ask: false };
}

// Channels

export type ChannelLike = { id: string; name: string; username?: string | null; network: NetworkId };

const NETWORK_WORDS: Record<string, NetworkId[]> = {
  twitter: ["x"],
  "x (twitter)": ["x"],
  "x/twitter": ["x"],
  "twitter/x": ["x"],
  "x.com": ["x"],
  fb: ["facebook"],
  "facebook page": ["facebook"],
  "facebook pages": ["facebook"],
  ig: ["instagram"],
  "instagram business": ["instagram"],
  "instagram professional": ["instagram"],
  linkedin: ["linkedin", "linkedin-page"],
  "linkedin profile": ["linkedin"],
  "linkedin company": ["linkedin-page"],
  "linkedin company page": ["linkedin-page"],
  "linkedin page": ["linkedin-page"],
  yt: ["youtube"],
  "tiktok business": ["tiktok"],
  bsky: ["bluesky"],
  "google business profile": ["gbp"],
  "google my business": ["gbp"],
  gmb: ["gbp"],
};

/** The networks a word names ("Twitter", "LinkedIn Page", "ig"), or none. */
export function networksNamed(word: string): NetworkId[] {
  const w = norm(word);
  if (NETWORK_WORDS[w]) return NETWORK_WORDS[w];
  const n = NETWORKS.find((x) => x.id === w || norm(x.name) === w);
  return n ? [n.id] : [];
}

/** Profile link hosts, by the end of the host name ("www.instagram.com" ends with "instagram.com"). */
const HOSTS: [string[], NetworkId][] = [
  [["x.com", "twitter.com"], "x"],
  [["facebook.com", "fb.com"], "facebook"],
  [["instagram.com"], "instagram"],
  [["threads.net", "threads.com"], "threads"],
  [["tiktok.com"], "tiktok"],
  [["youtube.com"], "youtube"],
  [["pinterest.com"], "pinterest"],
  [["bsky.app"], "bluesky"],
  [["reddit.com"], "reddit"],
];
/** Path words before the account in a profile link: bsky.app/profile/<handle>, reddit.com/user/<name>. */
const PATH_PREFIXES = new Set(["profile", "user", "u", "r", "c", "channel"]);
const onHost = (host: string, base: string) => host === base || host.endsWith(`.${base}`);

function readProfileLink(s: string): { networks: NetworkId[]; handle: string } | null {
  if (!URL.canParse(s)) return null;
  const u = new URL(s);
  const host = u.hostname.toLowerCase();
  const parts = u.pathname.split("/").filter(Boolean);
  if (onHost(host, "linkedin.com")) return parts[1] ? { networks: [parts[0] === "in" ? "linkedin" : "linkedin-page"], handle: parts[1] } : null;
  const hit = HOSTS.find(([bases]) => bases.some((b) => onHost(host, b)));
  const handle = (PATH_PREFIXES.has(parts[0]) ? parts[1] : parts[0]) ?? "";
  return hit && handle ? { networks: [hit[1]], handle: decodeURIComponent(handle) } : null;
}

// Ways a label puts a network and an account side by side, each giving [one side, the other side]:
// "@acme (Twitter)", "X: @acme", "Instagram - acme" or "Instagram / acme", "Acme on LinkedIn". Each rejects "Acme".
// (A bar separates channels in a cell, so it never joins a network to an account.)
const LABEL_SHAPES: RegExp[] = [/^(.+?)\s*\((.+)\)$/, /^(.+?)\s*:\s+(.+)$/, /^(.+?)\s+[-–—/]\s+(.+)$/, /^(.+?)\s+on\s+(.+)$/i];
// A web address at the start of a label: "https://x.com/acme"; rejects "x.com/acme".
const URL_START = /^https?:\/\//i;

/** A label that names a network and an account: "@acme (Twitter)", "Instagram - acme", "X: @acme", a profile link. */
export function readChannelLabel(label: string): { networks: NetworkId[]; handle: string } | null {
  const s = label.trim();
  if (URL_START.test(s)) return readProfileLink(s);
  const pairs = LABEL_SHAPES.map((re) => re.exec(s)).filter((m): m is RegExpExecArray => !!m);
  const read = pairs.flatMap(([, a, b]) => {
    const na = networksNamed(a);
    if (na.length) return [{ networks: na, handle: b.trim() }];
    const nb = networksNamed(b);
    return nb.length ? [{ networks: nb, handle: a.trim() }] : [];
  });
  return read[0] ?? null;
}

// Everything but letters and digits, dropped to compare names loosely: "Acme-Co" and "acme co" both read "acmeco".
const NOT_WORD = /[^\p{L}\p{N}]+/gu;
const slug = (s: string) => s.toLowerCase().replace(NOT_WORD, "");

/**
 * The channels one label in a file means: a channel's name or @username; a network ("LinkedIn") for every channel on
 * it; or a network with an account ("@acme (Twitter)", "Instagram - acme", a profile link) for that account.
 */
export function channelsForLabel(label: string, channels: ChannelLike[]): ChannelLike[] {
  const want = norm(label);
  if (!want) return [];
  const bare = want.startsWith("@") ? want.slice(1) : want;
  const byName = channels.filter((c) => norm(c.name) === want || c.username?.toLowerCase() === bare);
  if (byName.length) return byName;
  const net = NETWORKS.find((n) => n.id === want || norm(n.name) === want);
  if (net) return channels.filter((c) => c.network === net.id);
  const words = networksNamed(want);
  if (words.length) return channels.filter((c) => words.includes(c.network));
  const read = readChannelLabel(label);
  if (read) {
    const h = slug(read.handle);
    return channels.filter((c) => read.networks.includes(c.network) && (slug(c.username ?? "") === h || slug(c.name) === h));
  }
  // A name written a little differently ("acme-co" for "Acme Co").
  const loose = slug(label);
  return loose ? channels.filter((c) => slug(c.name) === loose || slug(c.username ?? "") === loose) : [];
}
