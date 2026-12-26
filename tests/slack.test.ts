// Slack against a faked Slack Web API (global fetch): install, posting text and files, edit, delete, members, and
// Slack's { ok: false, error } answers mapped to AuthError, PostError and retryable errors. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { slack, slackTiming, escapeText, parseRemote, remoteId, SCOPES } from "../src/lib/providers/slack";
import { AuthError, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

slackTiming.wait = 0;
process.env.SLACK_CLIENT_ID = "cid";
process.env.SLACK_CLIENT_SECRET = "csecret";

const secret: Secret = { accessToken: "xoxb-1", refreshToken: null, expiresAt: null, extra: { channel_id: "C1", channel: "news", team_id: "T1" } };
const post = (text: string, media: MediaFile[] = []): Publishable => ({ text, media, settings: {} });
const remote = (id: string, over: Partial<Remote> = {}): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old", ...over });
const file = (name: string): MediaFile => ({ url: `https://files.test/${name}`, mime: "image/png", size: 3, name, alt: "a cat", bytes: async () => Buffer.from("png") });

type Seen = { url: string; method: string; headers: Record<string, string>; body: string; form: URLSearchParams };
async function withFetch(answer: (s: Seen, i: number) => unknown, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const body = init.body ? String(init.body) : "";
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()), body, form: new URLSearchParams(body) };
    seen.push(s);
    const a = answer(s, seen.length - 1);
    return a instanceof Response ? a : new Response(JSON.stringify(a), { status: 200 });
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return seen;
}
const method = (s: Seen) => s.url.replace("https://slack.com/api/", "");

test("sign-in asks for the channel picker and the bot scopes", async () => {
  const url = new URL(String(await slack.oauth!.authUrl({ state: "st", redirect: "https://app.test/integrations/social/slack", verifier: "v", input: {} })));
  assert.equal(url.origin + url.pathname, "https://slack.com/oauth/v2/authorize");
  assert.equal(url.searchParams.get("client_id"), "cid");
  assert.equal(url.searchParams.get("scope"), SCOPES);
  assert.ok(SCOPES.split(",").includes("incoming-webhook") && SCOPES.split(",").includes("chat:write") && SCOPES.split(",").includes("files:write"));
  assert.equal(url.searchParams.get("state"), "st");
  assert.equal(slack.oauth!.configured(), true);
});

test("install: the picked channel is the account, and a public one is joined", async () => {
  let accounts: Awaited<ReturnType<NonNullable<typeof slack.oauth>["exchange"]>> = [];
  const seen = await withFetch(
    (s) =>
      method(s) === "oauth.v2.access"
        ? { ok: true, access_token: "xoxb-new", token_type: "bot", bot_user_id: "U9", team: { id: "T1", name: "Acme" }, incoming_webhook: { channel: "#news", channel_id: "C1", configuration_url: "https://acme.slack.com/x", url: "https://hooks.slack.com/x" } }
        : { ok: true },
    async () => {
      accounts = await slack.oauth!.exchange({ code: "c", redirect: "https://app.test/integrations/social/slack", verifier: "v", input: {} });
    },
  );
  assert.equal(seen[0].headers.authorization, `Basic ${Buffer.from("cid:csecret").toString("base64")}`);
  assert.equal(seen[0].form.get("code"), "c");
  assert.equal(seen[0].form.get("redirect_uri"), "https://app.test/integrations/social/slack");
  assert.equal(method(seen[1]), "conversations.join");
  assert.equal(seen[1].form.get("channel"), "C1");
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].accountId, "T1:C1");
  assert.equal(accounts[0].name, "#news");
  assert.equal(accounts[0].username, "Acme");
  assert.equal(accounts[0].accessToken, "xoxb-new");
  assert.equal(accounts[0].extra?.channel_id, "C1");
});

test("install: a refused join (private channel) still connects; no channel or a refusal doesn't", async () => {
  await withFetch(
    (s) => (method(s) === "oauth.v2.access" ? { ok: true, access_token: "x", team: { id: "T1" }, incoming_webhook: { channel: "secret", channel_id: "G1" } } : { ok: false, error: "method_not_supported_for_channel_type" }),
    async () => assert.equal((await slack.oauth!.exchange({ code: "c", redirect: "r", verifier: "v", input: {} }))[0].accountId, "T1:G1"),
  );
  await withFetch(
    () => ({ ok: true, access_token: "x", team: { id: "T1" } }),
    () => assert.rejects(slack.oauth!.exchange({ code: "c", redirect: "r", verifier: "v", input: {} }), (e) => e instanceof PostError && /Select a channel/.test(e.message)),
  );
  await withFetch(
    () => ({ ok: false, error: "invalid_code" }),
    () => assert.rejects(slack.oauth!.exchange({ code: "c", redirect: "r", verifier: "v", input: {} }), (e) => e instanceof PostError && /invalid_code/.test(e.message)),
  );
});

test("check: length, files and empty posts", () => {
  assert.equal(slack.check!(post("hi")), null);
  assert.match(slack.check!(post("x".repeat(4001)))!, /4000/);
  assert.match(slack.check!(post("", []))!, /need text or files/);
  assert.match(slack.check!(post("hi", Array.from({ length: 11 }, (_, i) => file(`${i}.png`))))!, /10 files/);
});

test("a text post: chat.postMessage with Slack's markup escaped, the ts as id, and its permalink", async () => {
  let out: Awaited<ReturnType<typeof slack.publish>> | null = null;
  const seen = await withFetch(
    (s) => (method(s) === "chat.postMessage" ? { ok: true, ts: "1700.0001", channel: "C1" } : { ok: true, permalink: "https://acme.slack.com/archives/C1/p17000001" }),
    async () => {
      out = await slack.publish(secret, "T1:C1", post("Hi <!channel> & <b>"));
    },
  );
  assert.equal(method(seen[0]), "chat.postMessage");
  assert.equal(seen[0].headers.authorization, "Bearer xoxb-1");
  assert.equal(seen[0].form.get("channel"), "C1");
  assert.equal(seen[0].form.get("text"), "Hi &lt;!channel&gt; &amp; &lt;b&gt;");
  assert.equal(method(seen[1]), "chat.getPermalink");
  assert.deepEqual(out, { id: "1700.0001", url: "https://acme.slack.com/archives/C1/p17000001" });
});

test("files: uploaded, shared with the text as one message, and the message found from the file", async () => {
  let out: Awaited<ReturnType<typeof slack.publish>> | null = null;
  let infos = 0;
  const seen = await withFetch(
    (s, i) => {
      if (method(s) === "files.getUploadURLExternal") return { ok: true, upload_url: `https://files.slack.com/upload/${i}`, file_id: `F${i}` };
      if (s.url.startsWith("https://files.slack.com/")) return new Response("OK", { status: 200 });
      if (method(s) === "files.completeUploadExternal") return { ok: true, files: [] };
      if (method(s) === "files.info") return ++infos < 2 ? { ok: true, file: { shares: {} } } : { ok: true, file: { shares: { public: { C1: [{ ts: "1700.0002" }] } } } };
      return { ok: true, permalink: "https://acme.slack.com/p" };
    },
    async () => {
      out = await slack.publish(secret, "T1:C1", post("Look", [file("a.png"), file("b.png")]));
    },
  );
  const get = seen.filter((s) => method(s) === "files.getUploadURLExternal");
  assert.equal(get.length, 2);
  assert.equal(get[0].form.get("filename"), "a.png");
  assert.equal(get[0].form.get("length"), "3");
  assert.equal(get[0].form.get("alt_txt"), "a cat");
  const done = seen.find((s) => method(s) === "files.completeUploadExternal")!;
  assert.deepEqual(JSON.parse(done.form.get("files")!), [{ id: "F0" }, { id: "F2" }]);
  assert.equal(done.form.get("channel_id"), "C1");
  assert.equal(done.form.get("initial_comment"), "Look");
  assert.deepEqual(out, { id: "1700.0002|F0,F2", url: "https://acme.slack.com/p" });
});

test("files: when Slack doesn't say which message, the post still counts and the files can be deleted", async () => {
  let out: Awaited<ReturnType<typeof slack.publish>> | null = null;
  await withFetch(
    (s) => {
      if (method(s) === "files.getUploadURLExternal") return { ok: true, upload_url: "https://files.slack.com/u", file_id: "F7" };
      if (s.url.startsWith("https://files.slack.com/")) return new Response("OK");
      if (method(s) === "files.info") return { ok: false, error: "internal_error" };
      return { ok: true };
    },
    async () => {
      out = await slack.publish(secret, "T1:C1", post("", [file("a.png")]));
    },
  );
  assert.equal(out!.id, "|F7");
  assert.match(out!.note ?? "", /can't be edited/);
  assert.equal(slack.unpublishable!(secret, remote("|F7")), null);
  assert.equal(slack.unpublishable!(secret, remote("")), "Capybaroar didn't keep this message's id");
});

test("Slack's errors: reconnect, fix the channel, or try again", async () => {
  await withFetch(() => ({ ok: false, error: "invalid_auth" }), () => assert.rejects(slack.publish(secret, "T1:C1", post("hi")), (e) => e instanceof AuthError));
  await withFetch(() => ({ ok: false, error: "token_revoked" }), () => assert.rejects(slack.publish(secret, "T1:C1", post("hi")), (e) => e instanceof AuthError));
  await withFetch(() => ({ ok: false, error: "not_in_channel" }), () => assert.rejects(slack.publish(secret, "T1:C1", post("hi")), (e) => e instanceof PostError && /Invite the Capybaroar app to #news/.test(e.message)));
  await withFetch(() => ({ ok: false, error: "is_archived" }), () => assert.rejects(slack.publish(secret, "T1:C1", post("hi")), (e) => e instanceof PostError && /archived/.test(e.message)));
  await withFetch(() => ({ ok: false, error: "ratelimited" }), () => assert.rejects(slack.publish(secret, "T1:C1", post("hi")), (e) => !(e instanceof PostError) && !(e instanceof AuthError)));
  await withFetch(() => new Response("slow down", { status: 429 }), () => assert.rejects(slack.publish(secret, "T1:C1", post("hi")), (e) => !(e instanceof PostError) && !(e instanceof AuthError)));
});

test("edit: chat.update on the message's ts; refusals before anything is sent", async () => {
  const seen = await withFetch(() => ({ ok: true }), () => slack.edit!(secret, "T1:C1", remote("1700.0002|F1", { media: 1 }), post("New <text>")));
  assert.equal(seen.length, 1);
  assert.equal(method(seen[0]), "chat.update");
  assert.equal(seen[0].form.get("channel"), "C1");
  assert.equal(seen[0].form.get("ts"), "1700.0002");
  assert.equal(seen[0].form.get("text"), "New &lt;text&gt;");
  const none = await withFetch(
    () => ({ ok: true }),
    async () => {
      await assert.rejects(slack.edit!(secret, "T1:C1", remote("|F1"), post("x")), PostError);
      await assert.rejects(slack.edit!(secret, "T1:C1", remote("1.2"), post("x".repeat(4001))), PostError);
      await assert.rejects(slack.edit!(secret, "T1:C1", remote("1.2"), post(" ")), PostError);
    },
  );
  assert.equal(none.length, 0);
  await withFetch(() => ({ ok: false, error: "message_not_found" }), () => assert.rejects(slack.edit!(secret, "T1:C1", remote("1.2"), post("x")), (e) => e instanceof PostError && /no longer/.test(e.message)));
  await withFetch(() => ({ ok: false, error: "invalid_auth" }), () => assert.rejects(slack.edit!(secret, "T1:C1", remote("1.2"), post("x")), AuthError));
});

test("unpublish: deletes the message and its files; already gone counts as deleted", async () => {
  const seen = await withFetch((s) => (method(s) === "chat.delete" ? { ok: false, error: "message_not_found" } : { ok: true }), () => slack.unpublish!(secret, "T1:C1", remote("1700.0002|F1,F2")));
  assert.deepEqual(seen.map((s) => [method(s), s.form.get("ts") ?? s.form.get("file")]), [["chat.delete", "1700.0002"], ["files.delete", "F1"], ["files.delete", "F2"]]);
  let note: unknown;
  await withFetch(() => ({ ok: false, error: "file_not_found" }), async () => {
    note = await slack.unpublish!(secret, "T1:C1", remote("|F1"));
  });
  assert.match(String((note as { note?: string })?.note), /remove the empty message/);
  await withFetch(() => ({ ok: false, error: "cant_delete_message" }), () => assert.rejects(slack.unpublish!(secret, "T1:C1", remote("1.2")), PostError));
});

test("members: conversations.info with the member count", async () => {
  let n: number | null = null;
  const seen = await withFetch(() => ({ ok: true, channel: { id: "C1", num_members: 42 } }), async () => {
    n = await slack.followers!(secret, "T1:C1");
  });
  assert.equal(method(seen[0]), "conversations.info");
  assert.equal(seen[0].form.get("include_num_members"), "true");
  assert.equal(n, 42);
});

test("ids and escaping", () => {
  assert.equal(remoteId("1.2"), "1.2");
  assert.equal(remoteId(null, ["F1"]), "|F1");
  assert.deepEqual(parseRemote("1700.0002|F1,F2"), { ts: "1700.0002", files: ["F1", "F2"] });
  assert.deepEqual(parseRemote("discord:123"), { ts: null, files: [] });
  assert.equal(escapeText("a <b> & c"), "a &lt;b&gt; &amp; c");
  assert.equal(slack.refreshable!(secret), false);
});
