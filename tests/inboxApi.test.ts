// The Inbox through the API and the MCP server (GET /api/v1/inbox and friends, list_inbox and the other inbox tools).
// They prove: what callers send is checked before it reaches the actions (status, kind, ids, thread ids, an empty
// reply), the tools hand the actions exactly what was asked and answer in the API's shape, and a brand key can't read,
// answer, like, close or get a suggestion for a message on another brand's channel: the actions are never reached.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiError, MAX_TEXT, MAX_THREAD_ID, inboxQuery, inboxStatusBody, inboxThreadArgs, likeBody, replyBody, replyText } from "../src/lib/api/input";
import { TOOLS, handleMcp } from "../src/lib/api/mcp";
import { brandOnly } from "../src/lib/api/brandGuard";
import type { ApiChannel, ApiInboxItem, Ops } from "../src/lib/api/types";

const BRAND_A = "a0000000-0000-4000-8000-00000000000a";
const BRAND_B = "b0000000-0000-4000-8000-00000000000b";
const chA = "c0000000-0000-4000-8000-00000000000a";
const chB = "c0000000-0000-4000-8000-00000000000b";
const iA = "40000000-0000-4000-8000-00000000000a";
const iB = "40000000-0000-4000-8000-00000000000b";
const MISSING = "40000000-0000-4000-8000-000000000000";
const REPLY = "40000000-0000-4000-8000-0000000000ff";
const tA = "17841400000000001";
const tB = "17841400000000002";
const INSTAGRAM_LIMIT = 2200;
const THREAD_COUNT = 2;
const OPEN_TOTAL = 2;
const NOT_A_STRING = 42;
const SUGGESTION = "Yes, we ship to Canada in 3 to 5 days.";
const ERROR_B = "Instagram needs the instagram_manage_comments permission";
const BAD_REQUEST = 400;

/** The call throws the API's 400 with a message that contains `part`. */
const throwsBad = (fn: () => unknown, part: string) => assert.throws(fn, (e: unknown) => e instanceof ApiError && e.status === BAD_REQUEST && e.code === "invalid_request" && e.message.includes(part));

const item = (id: string, channelId: string, threadId: string, over: Partial<ApiInboxItem> = {}): ApiInboxItem => ({
  id,
  channel_id: channelId,
  thread_id: threadId,
  kind: "comment",
  author_name: "Ann Lee",
  author_handle: "annlee",
  author_avatar_url: "https://cdn.example.com/ann.jpg",
  text: "Do you ship to Canada?",
  url: "https://www.instagram.com/p/x/c/1",
  created_at: "2030-01-01T10:00:00.000Z",
  from_us: false,
  liked: false,
  hidden: false,
  status: "open",
  ...over,
});
const channel = (id: string, brand: string): ApiChannel => ({ id, network: "instagram", network_name: "Instagram", name: id, username: null, status: "active", brand_id: brand, character_limit: INSTAGRAM_LIMIT, needs_media: true, thread: false, settings: [] });
const firstItemOf = new Map([[chA, iA], [chB, iB]]);
const channelOfItem = new Map([[iA, chA], [iB, chB]]);
const threadOfItem = new Map([[iA, tA], [iB, tB]]);

/** Only the Inbox actions and channels; anything else isn't reached by these tests. Every call is logged. */
function inboxOps(calls: string[]): Ops {
  const unused = async () => {
    throw new Error("not used here");
  };
  const base = Object.fromEntries(TOOLS.map((t) => [t.name, unused])) as unknown as Ops;
  return {
    ...base,
    channels: async () => [channel(chA, BRAND_A), channel(chB, BRAND_B)],
    inbox: async (q) => {
      calls.push(`inbox:${q.status}:${q.channelId ?? "-"}:${q.kind ?? "-"}`);
      return {
        threads: [
          { channel_id: chA, thread_id: tA, last: item(iA, chA, tA), count: THREAD_COUNT, open_count: 1 },
          { channel_id: chB, thread_id: tB, last: item(iB, chB, tB), count: 1, open_count: 1 },
        ],
        open_count: OPEN_TOTAL,
        errors: { [chB]: ERROR_B },
      };
    },
    inboxThread: async (channelId, threadId) => {
      calls.push(`thread:${channelId}:${threadId}`);
      const first = firstItemOf.get(channelId) ?? iB;
      return { post: { text: "Our spring menu", url: "https://www.instagram.com/p/x" }, items: [item(first, channelId, threadId), item(REPLY, channelId, threadId, { from_us: true, status: "done", author_handle: null })] };
    },
    replyInbox: async (id, text) => {
      calls.push(`reply:${id}:${text}`);
      return item(REPLY, channelOfItem.get(id) ?? chB, threadOfItem.get(id) ?? tB, { text, from_us: true, status: "done" });
    },
    suggestInboxReply: async (id) => {
      calls.push(`suggest:${id}`);
      return SUGGESTION;
    },
    likeInbox: async (id, on) => void calls.push(`like:${id}:${on}`),
    setInboxStatus: async (channelId, threadId, status) => void calls.push(`status:${channelId}:${threadId}:${status}`),
  };
}

type Answer = { result: { content: { text: string }[]; isError: boolean } };
const call = async (ops: Ops, name: string, args: unknown) => {
  const r = (await handleMcp({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, ops, "UTC")) as Answer;
  const text = r.result.content[0].text;
  return { isError: r.result.isError, text, json: r.result.isError ? null : JSON.parse(text) };
};

// ---- input

test("listing: open by default, done when asked, an optional channel and kind; anything else is refused", () => {
  assert.deepEqual(inboxQuery({}), { status: "open", channelId: null, kind: null });
  assert.deepEqual(inboxQuery({ status: null, channel_id: null, kind: null }), { status: "open", channelId: null, kind: null });
  assert.deepEqual(inboxQuery({ status: "", channel_id: "", kind: "" }), { status: "open", channelId: null, kind: null });
  assert.deepEqual(inboxQuery({ status: "done", channel_id: chA.toUpperCase(), kind: "dm" }), { status: "done", channelId: chA, kind: "dm" });
  ["comment", "reply", "mention", "dm"].forEach((kind) => assert.equal(inboxQuery({ kind }).kind, kind));
  throwsBad(() => inboxQuery({ status: "closed" }), "status must be open or done");
  throwsBad(() => inboxQuery({ status: "OPEN" }), "status must be open or done");
  throwsBad(() => inboxQuery({ kind: "like" }), "kind must be one of comment, reply, mention, dm");
  throwsBad(() => inboxQuery({ channel_id: "instagram" }), "channel_id must be an id");
});

test("a thread needs a channel id and the network's thread id", () => {
  assert.deepEqual(inboxThreadArgs({ channel_id: chA, thread_id: tA }), { channelId: chA, threadId: tA });
  // Network thread ids are kept exactly as the network wrote them.
  assert.equal(inboxThreadArgs({ channel_id: chA, thread_id: "at://did:plc:abc/app.bsky.feed.post/3k" }).threadId, "at://did:plc:abc/app.bsky.feed.post/3k");
  throwsBad(() => inboxThreadArgs({ thread_id: tA }), "channel_id must be an id");
  throwsBad(() => inboxThreadArgs({ channel_id: chA }), "thread_id is required");
  throwsBad(() => inboxThreadArgs({ channel_id: chA, thread_id: "   " }), "thread_id is required");
  throwsBad(() => inboxThreadArgs({ channel_id: chA, thread_id: NOT_A_STRING }), "thread_id is required");
  throwsBad(() => inboxThreadArgs({ channel_id: chA, thread_id: "x".repeat(MAX_THREAD_ID + 1) }), "too long");
});

test("a reply needs text that isn't empty; only text goes in the body", () => {
  assert.deepEqual(replyBody({ text: "Yes, we do!" }), { text: "Yes, we do!" });
  throwsBad(() => replyBody({ text: "" }), "can't be empty");
  throwsBad(() => replyBody({ text: "  \n\t " }), "can't be empty");
  throwsBad(() => replyBody({}), "text is required");
  throwsBad(() => replyBody({ text: NOT_A_STRING }), "text is required");
  throwsBad(() => replyBody({ text: "hi", item_id: iA }), 'Unknown field "item_id"');
  throwsBad(() => replyBody("hi"), "JSON object");
  throwsBad(() => replyText("x".repeat(MAX_TEXT + 1)), "too long");
});

test("liking takes on true or false; a status change takes open or done for one thread", () => {
  assert.deepEqual(likeBody({ on: true }), { on: true });
  assert.deepEqual(likeBody({ on: false }), { on: false });
  throwsBad(() => likeBody({ on: "true" }), "on must be true or false");
  throwsBad(() => likeBody({}), "on must be true or false");
  throwsBad(() => likeBody({ on: true, liked: true }), "Unknown field");
  assert.deepEqual(inboxStatusBody({ channel_id: chA, thread_id: tA, status: "done" }), { channelId: chA, threadId: tA, status: "done" });
  assert.equal(inboxStatusBody({ channel_id: chA, thread_id: tA, status: "open" }).status, "open");
  throwsBad(() => inboxStatusBody({ channel_id: chA, thread_id: tA, status: "archived" }), "status must be open or done");
  throwsBad(() => inboxStatusBody({ channel_id: chA, thread_id: tA }), "status must be open or done");
  throwsBad(() => inboxStatusBody({ channel_id: chA, status: "done" }), "thread_id is required");
  throwsBad(() => inboxStatusBody({ channel_id: chA, thread_id: tA, status: "done", note: "x" }), 'Unknown field "note"');
});

// ---- MCP tools

test("MCP: the Inbox tools are listed, reads marked read-only and answering marked as reaching the networks", () => {
  const hints = (n: string) => TOOLS.find((t) => t.name === n)!.annotations;
  ["list_inbox", "get_inbox_thread"].forEach((n) => assert.equal(hints(n).readOnlyHint, true, n));
  ["reply_inbox", "like_inbox_item"].forEach((n) => {
    assert.equal(hints(n).readOnlyHint, false, n);
    assert.equal(hints(n).openWorldHint, true, n);
  });
  assert.equal(hints("suggest_inbox_reply").readOnlyHint, false);
  assert.equal(hints("set_inbox_status").openWorldHint, false);
  assert.deepEqual(TOOLS.find((t) => t.name === "reply_inbox")!.inputSchema.required, ["item_id", "text"]);
});

test("MCP: list_inbox and get_inbox_thread hand the actions what was asked and answer in the API's shape", async () => {
  const calls: string[] = [];
  const ops = inboxOps(calls);
  const all = await call(ops, "list_inbox", {});
  assert.equal(all.isError, false);
  assert.equal(all.json.open_count, OPEN_TOTAL);
  assert.deepEqual(Object.keys(all.json.threads[0]).sort(), ["channel_id", "count", "last", "open_count", "thread_id"]);
  assert.deepEqual(Object.keys(all.json.threads[0].last).sort(), ["author_avatar_url", "author_handle", "author_name", "channel_id", "created_at", "from_us", "hidden", "id", "kind", "liked", "status", "text", "thread_id", "url"]);
  assert.equal(all.json.errors[chB], ERROR_B);
  await call(ops, "list_inbox", { status: "done", channel_id: chA, kind: "mention" });
  const t = await call(ops, "get_inbox_thread", { channel_id: chA, thread_id: tA });
  assert.deepEqual(t.json.post, { text: "Our spring menu", url: "https://www.instagram.com/p/x" });
  assert.deepEqual(t.json.items.map((i: ApiInboxItem) => [i.id, i.from_us]), [[iA, false], [REPLY, true]]);
  assert.deepEqual(calls, ["inbox:open:-:-", `inbox:done:${chA}:mention`, `thread:${chA}:${tA}`]);
});

test("MCP: answering, suggesting, liking and closing reach the actions once each, with what was sent", async () => {
  const calls: string[] = [];
  const ops = inboxOps(calls);
  const r = await call(ops, "reply_inbox", { item_id: iA, text: "Yes, in 3 to 5 days." });
  assert.equal(r.isError, false);
  assert.deepEqual(r.json, { item: item(REPLY, chA, tA, { text: "Yes, in 3 to 5 days.", from_us: true, status: "done" }) });
  assert.deepEqual((await call(ops, "suggest_inbox_reply", { item_id: iA })).json, { text: SUGGESTION });
  assert.deepEqual((await call(ops, "like_inbox_item", { item_id: iA, on: false })).json, { ok: true });
  assert.deepEqual((await call(ops, "set_inbox_status", { channel_id: chA, thread_id: tA, status: "done" })).json, { ok: true });
  assert.deepEqual(calls, [`reply:${iA}:Yes, in 3 to 5 days.`, `suggest:${iA}`, `like:${iA}:false`, `status:${chA}:${tA}:done`]);
});

test("MCP: an empty reply, a bad status, a bad id or a missing like flag never reach the actions", async () => {
  const calls: string[] = [];
  const ops = inboxOps(calls);
  const cases: [string, unknown, string][] = [
    ["reply_inbox", { item_id: iA, text: "" }, "can't be empty"],
    ["reply_inbox", { item_id: iA, text: "   " }, "can't be empty"],
    ["reply_inbox", { item_id: iA }, "text is required"],
    ["reply_inbox", { item_id: "comment-1", text: "hi" }, "item_id must be an id"],
    ["list_inbox", { status: "closed" }, "status must be open or done"],
    ["list_inbox", { kind: "like" }, "kind must be one of"],
    ["get_inbox_thread", { channel_id: chA }, "thread_id is required"],
    ["set_inbox_status", { channel_id: chA, thread_id: tA, status: "archived" }, "status must be open or done"],
    ["set_inbox_status", { channel_id: chA, thread_id: tA }, "status must be open or done"],
    ["like_inbox_item", { item_id: iA, on: "yes" }, "on must be true or false"],
    ["suggest_inbox_reply", {}, "item_id must be an id"],
  ];
  const answers = await Promise.all(cases.map(([name, args]) => call(ops, name, args)));
  answers.forEach((r, i) => {
    const [name, args, part] = cases[i];
    assert.equal(r.isError, true, `${name} ${JSON.stringify(args)}`);
    assert.ok(r.text.includes(part), `${name}: ${r.text}`);
  });
  assert.deepEqual(calls, []);
});

// ---- a brand key

const guarded = (calls: string[]) => brandOnly(inboxOps(calls), BRAND_A, { mediaBrands: async () => new Map(), itemChannel: async (id) => channelOfItem.get(id) ?? null });

test("a brand key lists only its own channels' threads and reading errors, and can't ask for another brand's channel", async () => {
  const calls: string[] = [];
  const ops = guarded(calls);
  const box = await ops.inbox({ status: "open", channelId: null, kind: null });
  assert.deepEqual(box.threads.map((t) => t.channel_id), [chA]);
  assert.deepEqual(box.errors, {});
  const r = await call(ops, "list_inbox", { channel_id: chB });
  assert.equal(r.isError, true);
  assert.equal(r.text, "Channel not found");
  assert.ok(!JSON.stringify((await call(ops, "list_inbox", {})).json).includes(chB));
  assert.deepEqual(calls, ["inbox:open:-:-", "inbox:open:-:-"]);
});

test("a brand key can't read, answer, like, close or get a suggestion on another brand's channel: nothing reaches the actions", async () => {
  const calls: string[] = [];
  const ops = guarded(calls);
  const cases: [string, unknown, string][] = [
    ["get_inbox_thread", { channel_id: chB, thread_id: tB }, "Channel not found"],
    ["reply_inbox", { item_id: iB, text: "Hello from brand A" }, "Message not found"],
    ["suggest_inbox_reply", { item_id: iB }, "Message not found"],
    ["like_inbox_item", { item_id: iB, on: true }, "Message not found"],
    ["set_inbox_status", { channel_id: chB, thread_id: tB, status: "done" }, "Channel not found"],
    // A message id that isn't in the workspace is "not found" too.
    ["reply_inbox", { item_id: MISSING, text: "hi" }, "Message not found"],
  ];
  const answers = await Promise.all(cases.map(([name, args]) => call(ops, name, args)));
  answers.forEach((r, i) => {
    const [name, args, message] = cases[i];
    assert.equal(r.isError, true, `${name} ${JSON.stringify(args)}`);
    assert.equal(r.text, message);
  });
  assert.deepEqual(calls, []);
});

test("a brand key works on its own brand's messages", async () => {
  const calls: string[] = [];
  const ops = guarded(calls);
  assert.deepEqual((await ops.inboxThread(chA, tA)).items.map((i) => i.id), [iA, REPLY]);
  assert.equal((await ops.replyInbox(iA, "Thanks Ann"))?.channel_id, chA);
  assert.equal(await ops.suggestInboxReply(iA), SUGGESTION);
  await ops.likeInbox(iA, true);
  await ops.setInboxStatus(chA, tA, "open");
  assert.deepEqual(calls, [`thread:${chA}:${tA}`, `reply:${iA}:Thanks Ann`, `suggest:${iA}`, `like:${iA}:true`, `status:${chA}:${tA}:open`]);
});

test("a brand key never sees an answer that landed outside its brand, and isn't told to send it again", async () => {
  const calls: string[] = [];
  const leaky: Ops = { ...inboxOps(calls), replyInbox: async () => item(REPLY, chB, tB, { from_us: true }) };
  const ops = brandOnly(leaky, BRAND_A, { mediaBrands: async () => new Map(), itemChannel: async (id) => (id === iA ? chA : null) });
  assert.equal(await ops.replyInbox(iA, "hi"), null);
});
