// Files from other schedulers: which tool made a file, how its dates are written, and which channel each of its labels
// means. Sample files follow each tool's help page (the URLs are at the top of src/lib/importFormats.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv } from "../src/lib/csv";
import { parseBulk, TEMPLATE, type BulkChannel } from "../src/lib/bulk";
import { channelsForLabel, decideOrders, detectLayout, familyOf, isPublished, readChannelLabel, readStamp, readTime } from "../src/lib/importFormats";

const NOW = new Date("2026-11-03T12:00:00Z");
const CH: BulkChannel[] = [
  { id: "x1", name: "Acme on X", username: "acme", network: "x", brand_id: "b1", status: "active" },
  { id: "ig", name: "Acme Studio", username: "acme.studio", network: "instagram", brand_id: "b1", status: "active" },
  { id: "lp", name: "Acme Inc", network: "linkedin-page", brand_id: "b1", status: "active" },
  { id: "pin", name: "Acme Pins", username: "acmepins", network: "pinterest", brand_id: "b1", status: "active" },
  { id: "fb", name: "Other Page", network: "facebook", brand_id: "b2", status: "active" },
];
const ymd = { first: "ymd", last: null } as const;

// Which tool made the file

test("import: the first row tells Buffer, Hootsuite and our own files apart", () => {
  assert.equal(detectLayout(parseCsv("Text,Image URL,Tags,Posting Time\nHi,,,2026-12-01 09:00")).source, "buffer");
  assert.equal(detectLayout(parseCsv("Text,Image URL,Tags,Posting Time,Board Name\nHi,https://a.example/p.jpg,,,Recipes")).source, "buffer");
  assert.equal(detectLayout(parseCsv("Description,Image URL,Board Name\nHi,https://a.example/p.jpg,Recipes")).source, "buffer");
  const hoot = detectLayout(parseCsv("25/12/2026 09:30,Happy holidays,https://example.com"));
  assert.deepEqual([hoot.source, hoot.header], ["hootsuite", false]);
  assert.equal(detectLayout(parseCsv(TEMPLATE)).source, "capybaroar");
  // A channel column makes a file ours, whatever else it has.
  assert.equal(detectLayout(parseCsv("Text,Image URL,Posting Time,Channel\nHi,,2026-12-01 09:00,X")).source, "capybaroar");
});

test("import: our own template keeps working as before", () => {
  const { rows, source, error, askDateOrder, skipped } = parseBulk(TEMPLATE, CH, "UTC", NOW);
  assert.deepEqual([source, error, askDateOrder, skipped], ["capybaroar", null, false, 0]);
  assert.equal(rows[0].line, 2);
  assert.equal(rows[0].at, "2026-12-01T09:30:00.000Z");
  assert.equal(rows[0].campaign, "Winter launch");
});

// Buffer

test("import: Buffer's bulk upload file, with a blank Posting Time going to the queue", () => {
  const csv = [
    "Text,Image URL,Tags,Posting Time",
    '"Spring sale starts today! #spring",https://cdn.example.com/spring.jpg,"Promo, Spring",2026-12-06 09:00',
    '"Behind the scenes at our studio.",,,',
  ].join("\r\n");
  const { rows, source, unmatched } = parseBulk(csv, CH, "Europe/Berlin", NOW);
  assert.equal(source, "buffer");
  assert.deepEqual(unmatched, [{ label: "", rows: 2 }]);
  // Buffer files name no channel: every row asks for one until it is picked.
  assert.deepEqual(rows[0].errors, ["Pick a channel for this row"]);
  assert.equal(rows[0].at, "2026-12-06T08:00:00.000Z");
  assert.equal(rows[0].mediaUrl, "https://cdn.example.com/spring.jpg");
  assert.deepEqual([rows[1].at, rows[1].queue], [null, true]);

  const picked = parseBulk(csv, CH, "Europe/Berlin", NOW, { channelMap: { "": ["x1"] } });
  assert.deepEqual(picked.rows.map((r) => [r.channelIds, r.errors]), [
    [["x1"], []],
    [["x1"], []],
  ]);
  // The picker stays listed once answered, so the pick can be changed.
  assert.deepEqual(picked.unmatched, [{ label: "", rows: 2 }]);
});

test("import: Buffer's Pinterest columns become the board, title, link and alt text", () => {
  const csv = "Text,Image URL,Tags,Posting Time,Board Name,Title,Alt Text,Link\nFive dinners,https://cdn.example.com/d.jpg,,2026-12-07 18:30,Weeknight Dinners,Easy dinners,A table of dishes,https://example.com/dinners\n";
  const [row] = parseBulk(csv, CH, "UTC", NOW, { channelMap: { "": ["pin"] } }).rows;
  assert.deepEqual(row.errors, []);
  assert.deepEqual(row.holds, []);
  assert.deepEqual([row.board, row.title, row.mediaAlt, row.link], ["Weeknight Dinners", "Easy dinners", "A table of dishes", "https://example.com/dinners"]);
  // Without a board the Pin can only be a draft.
  const bare = parseBulk("Text,Image URL,Posting Time\nFive dinners,https://cdn.example.com/d.jpg,2026-12-07 18:30\n", CH, "UTC", NOW, { channelMap: { "": ["pin"] } }).rows[0];
  assert.deepEqual(bare.holds, ["Acme Pins: Board is required"]);
});

test("import: posts an export marks as sent or live are skipped and counted", () => {
  // Fields Buffer's Insights article lists for posts.csv (the header spellings are illustrative).
  const insights = "Post ID,Published At,Post Excerpt,Post Type,Post URL,Tags,Impressions\n123,2026-10-01 09:00,Our launch,image,https://x.com/acme/status/1,,1200\n124,2026-10-02 09:00,Day two,image,https://x.com/acme/status/2,,900\n";
  const all = parseBulk(insights, CH, "UTC", NOW);
  assert.deepEqual([all.rows.length, all.skipped, all.error], [0, 2, null]);
  const mixed = parseBulk("date,time,channels,text,status\n2026-12-01,09:00,X,Again,sent\n2026-12-02,09:00,X,New,scheduled\n2026-12-03,09:00,X,Draft one,\n", CH, "UTC", NOW);
  assert.deepEqual([mixed.skipped, mixed.rows.map((r) => r.line)], [1, [3, 4]]);
  assert.equal(isPublished("Published", ""), true);
  assert.equal(isPublished("scheduled", "n/a"), false);
});

// Hootsuite

test("import: a Hootsuite Bulk Composer file, with the link added to the text", () => {
  const csv = ["25/12/2026 09:30,Happy holidays from all of us,https://example.com/holidays", "26/12/2026 10:00,Boxing Day deals,N/A", "27/12/2026 10:05,See it,https://example.com/a,https://cdn.example.com/a.png"].join("\n");
  const { rows, source, askDateOrder } = parseBulk(csv, CH, "UTC", NOW, { channelMap: { "": ["x1", "lp"] } });
  assert.deepEqual([source, askDateOrder], ["hootsuite", false]);
  assert.deepEqual(
    rows.map((r) => [r.line, r.at, r.text, r.mediaUrl, r.errors]),
    [
      [1, "2026-12-25T09:30:00.000Z", "Happy holidays from all of us https://example.com/holidays", null, []],
      [2, "2026-12-26T10:00:00.000Z", "Boxing Day deals", null, []],
      [3, "2026-12-27T10:05:00.000Z", "See it https://example.com/a", "https://cdn.example.com/a.png", []],
    ],
  );
});

test("import: when every date fits day/month and month/day, the sheet asks, and the answer is used", () => {
  const csv = "11/12/2026 09:00,First\n12/11/2026 09:00,Second\n";
  const asked = parseBulk(csv, CH, "UTC", NOW, { channelMap: { "": ["x1"] } });
  assert.equal(asked.askDateOrder, true);
  assert.match(asked.rows[0].errors.join(), /day\/month or month\/day/);
  const dmy = parseBulk(csv, CH, "UTC", NOW, { dateOrder: "dmy", channelMap: { "": ["x1"] } });
  assert.deepEqual(dmy.rows.map((r) => [r.at, r.errors]), [
    ["2026-12-11T09:00:00.000Z", []],
    ["2026-11-12T09:00:00.000Z", []],
  ]);
  const mdy = parseBulk(csv, CH, "UTC", NOW, { dateOrder: "mdy", channelMap: { "": ["x1"] } });
  assert.deepEqual(mdy.rows.map((r) => r.at), ["2026-11-12T09:00:00.000Z", "2026-12-11T09:00:00.000Z"]);
  // One date that only works one way decides the whole file.
  const decided = parseBulk(csv + "12/13/2026 09:00,Third\n", CH, "UTC", NOW, { channelMap: { "": ["x1"] } });
  assert.equal(decided.askDateOrder, false);
  assert.deepEqual(decided.rows.map((r) => r.at), ["2026-11-12T09:00:00.000Z", "2026-12-11T09:00:00.000Z", "2026-12-13T09:00:00.000Z"]);
});

// Dates

test("dates: the file's date order is decided from every date in it", () => {
  const cells = (...ds: string[]) => ds.map((date) => ({ date, time: "" }));
  assert.deepEqual(decideOrders(cells("2026-12-01 09:00", "2026-12-25 09:00")), { first: "ymd", last: null, ask: false });
  assert.deepEqual(decideOrders(cells("2026/25/12 09:00", "2026/01/12 09:00")), { first: "ydm", last: null, ask: false });
  assert.deepEqual(decideOrders(cells("25/12/2026 09:00", "01/12/2026 09:00")), { first: "ymd", last: "dmy", ask: false });
  assert.deepEqual(decideOrders(cells("12/25/2026 09:00", "12/01/2026 09:00")), { first: "ymd", last: "mdy", ask: false });
  assert.deepEqual(decideOrders(cells("01/12/2026 09:00", "02/12/2026 09:00")), { first: "ymd", last: null, ask: true });
  // A day over 12 in both places can't be read either way: the order that fits more wins, the rest show an error.
  assert.deepEqual(decideOrders(cells("25/12/2026 09:00", "12/25/2026 09:00", "13/12/2026 09:00")), { first: "ymd", last: "dmy", ask: false });
  assert.deepEqual(decideOrders(cells("Dec 1, 2026 9:00 AM")), { first: "ymd", last: null, ask: false });
});

test("dates: each spelling reads to the same wall-clock time, or not at all", () => {
  const at = { y: 2026, m: 12, d: 5, hh: 21, mm: 30 };
  assert.deepEqual(readStamp("2026-12-05", "21:30", ymd), at);
  assert.deepEqual(readStamp("2026-12-05 21:30", "", ymd), at);
  assert.deepEqual(readStamp("2026-12-05T21:30:00", "", ymd), at);
  assert.deepEqual(readStamp("2026/05/12 9:30 PM", "", { first: "ydm", last: null }), at);
  assert.deepEqual(readStamp("05/12/2026 21:30", "", { first: "ymd", last: "dmy" }), at);
  assert.deepEqual(readStamp("12/05/2026", "9:30 p.m.", { first: "ymd", last: "mdy" }), at);
  assert.deepEqual(readStamp("05.12.2026 21:30", "", { first: "ymd", last: "dmy" }), at);
  assert.deepEqual(readStamp("Dec 5, 2026 9:30 PM", "", ymd), at);
  assert.deepEqual(readStamp("5 December 2026", "21:30", ymd), at);
  assert.deepEqual(readStamp("December 5th, 2026 at 9:30 pm", "", ymd), at);
  assert.deepEqual(readStamp("2026-12-05T21:30:00Z", "", ymd), { instant: new Date("2026-12-05T21:30:00Z") });
  assert.deepEqual(readStamp("2026-12-05T21:30:00+0100", "", ymd), { instant: new Date("2026-12-05T20:30:00Z") });
  // A year-last date needs an order; impossible days, two-digit years and bad times are refused.
  for (const [d, t] of [["05/12/2026", "21:30"], ["2026-02-30", "09:00"], ["05/12/26", "21:30"], ["2026-12-05", "24:00"], ["2026-12-05", "13:00 pm"], ["2026-12-05", ""], ["Smarch 5, 2026", "09:00"]])
    assert.equal(readStamp(d, t, ymd), null, `${d} ${t}`);
  assert.equal(readStamp("31/04/2026", "09:00", { first: "ymd", last: "dmy" }), null);
  assert.deepEqual(readStamp("29/02/2028", "09:00", { first: "ymd", last: "dmy" }), { y: 2028, m: 2, d: 29, hh: 9, mm: 0 });
});

test("dates: times in 12 and 24 hours, and the family of a date", () => {
  assert.deepEqual(readTime("12:15 am"), { hh: 0, mm: 15 });
  assert.deepEqual(readTime("12 PM"), { hh: 12, mm: 0 });
  assert.deepEqual(readTime("09:30:59"), { hh: 9, mm: 30 });
  assert.equal(readTime("9.30"), null);
  assert.equal(readTime("0:00 am"), null);
  assert.equal(familyOf("2026-12-05 09:00"), "first");
  assert.equal(familyOf("05/12/2026", "09:00"), "last");
  assert.equal(familyOf("Dec 5, 2026"), null);
});

// Channels

test("channels: a label names a channel, a network, or a network with an account", () => {
  const ids = (label: string) => channelsForLabel(label, CH).map((c) => c.id);
  assert.deepEqual(ids("Acme on X"), ["x1"]);
  assert.deepEqual(ids("@acme"), ["x1"]);
  assert.deepEqual(ids("Twitter"), ["x1"]);
  assert.deepEqual(ids("LinkedIn Page"), ["lp"]);
  assert.deepEqual(ids("@acme (Twitter)"), ["x1"]);
  assert.deepEqual(ids("X: @acme"), ["x1"]);
  assert.deepEqual(ids("Instagram - acme.studio"), ["ig"]);
  assert.deepEqual(ids("acme studio (Instagram)"), ["ig"]);
  assert.deepEqual(ids("Acme Inc on LinkedIn"), ["lp"]);
  assert.deepEqual(ids("https://www.instagram.com/acme.studio/"), ["ig"]);
  assert.deepEqual(ids("https://twitter.com/acme"), ["x1"]);
  assert.deepEqual(ids("https://www.linkedin.com/company/acme-inc"), ["lp"]);
  assert.deepEqual(ids("acme-inc"), ["lp"]);
  // The account must be on the named network.
  assert.deepEqual(ids("@acme (Instagram)"), []);
  assert.deepEqual(ids("Someone else (Twitter)"), []);
  assert.deepEqual(readChannelLabel("Acme"), null);
  assert.deepEqual(readChannelLabel("https://bsky.app/profile/acme.bsky.social"), { networks: ["bluesky"], handle: "acme.bsky.social" });
});

test("channels: labels that match nothing ask for a pick on every row, and the pick fills them", () => {
  const csv = "date,time,channels,text\n2026-12-01,09:00,Acme Old Account,One\n2026-12-02,09:00,Acme Old Account | Twitter,Two\n2026-12-03,09:00,,Three\n";
  const first = parseBulk(csv, CH, "UTC", NOW);
  assert.deepEqual(first.unmatched, [
    { label: "Acme Old Account", rows: 2 },
    { label: "", rows: 1 },
  ]);
  assert.deepEqual(first.rows.map((r) => r.errors), [['No channel called "Acme Old Account": pick one for it'], ['No channel called "Acme Old Account": pick one for it'], ["Pick a channel for this row"]]);
  assert.deepEqual(first.rows[1].channelIds, ["x1"]);
  // Picks are keyed by the label as written in any case; ids that aren't this person's channels are ignored.
  const picked = parseBulk(csv, CH, "UTC", NOW, { channelMap: { "acme old account": ["lp"], "": ["nope"] } });
  assert.deepEqual(picked.rows.map((r) => [r.channelIds, r.errors.length]), [
    [["lp"], 0],
    [["x1", "lp"], 0],
    [[], 1],
  ]);
  // A pick across brands is still caught on the row.
  const brands = parseBulk(csv, CH, "UTC", NOW, { channelMap: { "acme old account": ["fb"] } });
  assert.match(brands.rows[1].errors.join(), /one brand/);
});
