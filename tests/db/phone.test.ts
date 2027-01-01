// The iPhone app against a real Postgres: who its sign-in lets in, approving, and the alerts people get (up.sh).
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { createRequire } from "node:module";

const REST = `http://127.0.0.1:${process.env.TEST_REST_PORT ?? 3998}`;
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (role: string) => {
  const h = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, exp: Math.floor(Date.now() / 1000) + 86400 })}`;
  return `${h}.${createHmac("sha256", "test-only-secret-test-only-secret-32").update(h).digest("base64url")}`;
};
Object.assign(process.env, { NEXT_PUBLIC_SUPABASE_URL: "http://db.local", NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt("anon"), SUPABASE_SERVICE_ROLE_KEY: jwt("service_role"), TOKEN_KEY: Buffer.alloc(32).toString("base64") });
const need = createRequire(import.meta.url);
const only = need.resolve("server-only");
need.cache[only] = { id: only, filename: only, loaded: true, exports: {} } as NodeJS.Module;

/** When each person's authenticator app was added, as Supabase Auth would say. */
const apps = new Map<string, string>();
/** What Expo was sent, and what it answers. */
type Message = { to: string; title: string; body: string; data: Record<string, unknown> };
const expo = { sent: [] as Message[], status: 200, answer: (m: Message[]): object[] => m.map(() => ({ status: "ok" })) };
const real = globalThis.fetch;
const reply = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
globalThis.fetch = (async (u: string | URL | Request, i?: RequestInit) => {
  const url = new URL(String(u instanceof Request ? u.url : u));
  if (url.host === "exp.host") {
    if (expo.status !== 200) return reply({}, expo.status);
    const m = JSON.parse(String(i?.body)) as Message[];
    expo.sent.push(...m);
    return reply({ data: expo.answer(m) });
  }
  if (url.host !== "db.local") throw new Error(`No network in tests: ${url.host}`);
  if (url.pathname.startsWith("/rest/v1/")) return real(REST + url.pathname.slice(8) + url.search, i);
  if (url.pathname.includes("/upload/sign/")) return reply({ url: `${url.pathname.replace("/storage/v1", "")}?token=up.load` });
  const factors = /^\/auth\/v1\/admin\/users\/([^/]+)\/factors$/.exec(url.pathname);
  if (factors) return reply(apps.has(factors[1]!) ? [{ id: "f", factor_type: "totp", status: "verified", created_at: apps.get(factors[1]!) }] : []);
  if (url.pathname.startsWith("/auth/v1/admin/users/")) return reply({ id: url.pathname.split("/").pop(), email: "maya@example.com", user_metadata: { name: "Maya" } });
  return reply({});
}) as typeof fetch;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- one bag for the modules, loaded after the env is set
let m: any;
const db = () => m.server.adminClient();
const ok = <T>(r: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (r.error) throw new Error(r.error.message);
  return r.data as NonNullable<T>;
};
const OWNER = "11111111-1111-1111-1111-111111111111";
const EDITOR = "22222222-2222-4222-8222-222222222222";
const CLIENT = "33333333-3333-4333-8333-333333333333";
const PHONE = "cbc_capybaroar_iphone";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const log = console.error;
let ws = "", birch = "", oak = "", ch = "", chOak = "", yt = "";

before(async () => {
  m = {
    ...(await import("../../src/lib/posts")),
    server: await import("../../src/lib/supabase/server"),
    hooks: await import("../../src/lib/webhooks"),
    alerts: await import("../../src/lib/mobile/alerts"),
    oauth: await import("../../src/lib/oauth/store"),
    rules: await import("../../src/lib/oauth/rules"),
    crypto: await import("../../src/lib/crypto"),
    mcp: await import("../../src/lib/api/mcpRoute"),
    v1: await import("../../src/app/api/v1/posts/route"),
    me: await import("../../src/app/api/mobile/me/route"),
    approvals: await import("../../src/app/api/mobile/approvals/route"),
    one: await import("../../src/app/api/mobile/posts/[id]/route"),
    approve: await import("../../src/app/api/mobile/posts/[id]/approve/route"),
    reject: await import("../../src/app/api/mobile/posts/[id]/reject/route"),
    uploads: await import("../../src/app/api/mobile/uploads/route"),
    devices: await import("../../src/app/api/mobile/devices/route"),
    networks: await import("../../src/app/api/mobile/connect/route"),
    start: await import("../../src/app/api/mobile/connect/[network]/route"),
    finish: await import("../../src/app/api/mobile/connect/[network]/finish/route"),
    callback: await import("../../src/app/integrations/social/[network]/route"),
    providers: await import("../../src/lib/providers"),
    mfa: await import("../../src/lib/mfa"),
    apple: await import("../../src/lib/apple"),
    billing: await import("../../src/lib/billing"),
    plan: await import("../../src/app/api/mobile/plan/route"),
    notices: await import("../../src/app/api/apple/notifications/route"),
  };
  console.error = () => {};
});
after(() => void (console.error = log));

const one = async (table: string, row: object) => ok<{ id: string }>(await db().from(table).insert(row).select("id").single()).id;
beforeEach(async () => {
  Object.assign(expo, { sent: [], status: 200, answer: (x: Message[]) => x.map(() => ({ status: "ok" })) });
  ok(await db().from("workspaces").delete().neq("name", "").select("id"));
  ws = await one("workspaces", { name: "Studio", plan: "agency", timezone: "UTC" });
  birch = await one("brands", { workspace_id: ws, name: "Birch Coffee", color: "green", needs_approval: true });
  oak = await one("brands", { workspace_id: ws, name: "Oak", color: "sky", needs_approval: true });
  const channel = (network: string, brand_id: string) => one("channels", { workspace_id: ws, brand_id, network, account_id: randomUUID(), name: `${network} page` });
  [ch, chOak, yt] = [await channel("linkedin", birch), await channel("linkedin", oak), await channel("youtube", birch)];
  const member = (user_id: string, role: string, brand_ids: string[] | null) => ({ workspace_id: ws, user_id, role, brand_ids });
  ok(await db().from("members").insert([member(OWNER, "owner", null), member(EDITOR, "editor", null), member(CLIENT, "client", [birch])]).select("user_id"));
});

/** Sign in, as the code exchange leaves it. */
const signIn = async (user: string, client = PHONE): Promise<{ token: string; grant: string }> => {
  if (client !== PHONE) ok(await db().from("oauth_clients").upsert({ id: client, name: "Claude", redirect_uris: ["https://claude.ai/x"] }).select("id"));
  const grant = await one("oauth_grants", { client_id: client, workspace_id: ws, user_id: user });
  const token = m.rules.newAccessToken();
  const later = new Date(Date.now() + 3600000).toISOString();
  ok(await db().from("oauth_tokens").insert({ grant_id: grant, access_hash: m.crypto.hashToken(token), refresh_hash: hash(token), access_expires_at: later, refresh_expires_at: later }).select("id"));
  return { token, grant };
};
type Route = (r: Request, c: { params: Promise<object> }) => Promise<Response>;
const call = async (fn: Route, token: string, body?: object, id?: string) => {
  const res = await fn(new Request("http://app.local/x", { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${token}` }, ...(body ? { body: JSON.stringify(body) } : {}) }), { params: Promise.resolve({ id }) });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the route answered
  return { status: res.status, body: (await res.json()) as any };
};
const tomorrow = () => new Date(Date.now() + 86400000).toISOString();
/** An editor sends a post for approval, as on the web. */
const submit = async (text: string, channels = [ch]): Promise<string> =>
  (await m.savePost(ws, EDITOR, { text, mediaIds: [], targets: channels.map((channelId) => ({ channelId, text: null, settings: {} })), publishAt: tomorrow(), mode: "schedule" }, { role: "editor", brandIds: null, brandId: null })).id;
const statusOf = async (id: string) => ok<{ status: string }>(await db().from("posts").select("status").eq("id", id).single()).status;
const phone = async (user: string, name: string, events?: string[]) => {
  const s = await signIn(user);
  const r = await call(m.devices.PUT, s.token, { token: `ExponentPushToken[${name.padEnd(12, "0")}]`, ...(events ? { events } : {}) });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  return s;
};
const due = async () => {
  ok(await db().from("push_alerts").update({ run_after: new Date(Date.now() - 1000).toISOString() }).is("done_at", null).select("id"));
  return m.alerts.sendDueAlerts() as Promise<number>;
};

test("the client's phone gets in to /api/mobile only, and nothing else gets in there", async () => {
  const client = (await signIn(CLIENT)).token;
  const me = await call(m.me.GET, client);
  assert.equal(me.status, 200);
  assert.deepEqual([me.body.role, me.body.can_approve, me.body.brands.map((b: { name: string }) => b.name)], ["client", true, ["Birch Coffee"]]);
  assert.equal((await call(m.v1.GET, client)).status, 403);
  const owner = (await signIn(OWNER)).token;
  assert.equal((await call(m.v1.GET, owner)).status, 200, "everyone else may use the API from the phone");
  assert.equal((await call(((r: Request) => m.mcp.mcpPost(r)) as Route, owner, { jsonrpc: "2.0", id: 1, method: "tools/list" })).status, 403);

  const id = await submit("hello");
  const claude = (await signIn(OWNER, "cbc_claude0000000")).token;
  assert.equal((await call(m.v1.GET, claude)).status, 200);
  for (const t of [claude, `cbr_${"a".repeat(43)}`]) assert.equal((await call(m.approve.POST, t, {}, id)).status, 403);
  assert.equal(await statusOf(id), "review");
});

test("a client sees and approves their own brand's posts, and never another's", async () => {
  const { token } = await signIn(CLIENT);
  const [mine, other] = [await submit("New beans"), await submit("Oak news", [chOak])];
  const list = (await call(m.approvals.GET, token)).body.posts;
  assert.deepEqual(list.map((p: { text: string; brand_name: string; channels: { name: string }[] }) => [p.text, p.brand_name, p.channels[0].name]), [["New beans", "Birch Coffee", "linkedin page"]]);
  for (const r of [await call(m.one.GET, token, undefined, other), await call(m.approve.POST, token, {}, other)]) assert.equal(r.status, 404);
  const done = await call(m.approve.POST, token, {}, mine);
  assert.deepEqual([done.status, done.body.post?.status], [200, "scheduled"], JSON.stringify(done.body));
  const note = ok<{ kind: string; author: string; author_name: string }>(await db().from("post_comments").select("kind, author, author_name").eq("post_id", mine).single());
  assert.deepEqual(note, { kind: "approved", author: CLIENT, author_name: "Maya" });
  const again = await call(m.approve.POST, token, {}, mine);
  assert.deepEqual([again.status, again.body.error.code], [409, "conflict"]);
});

test("asking for changes needs a note, and editors can't decide", async () => {
  const id = await submit("New beans");
  assert.equal((await call(m.approve.POST, (await signIn(EDITOR)).token, {}, id)).status, 403);
  const { token } = await signIn(CLIENT);
  const empty = await call(m.reject.POST, token, { comment: "  " }, id);
  assert.deepEqual([empty.status, empty.body.error.message], [400, "Write what should change"]);
  assert.equal(await statusOf(id), "review");
  assert.equal((await call(m.reject.POST, token, { comment: "Say where" }, id)).body.post.status, "draft");
});

test("a post that also goes to YouTube is approved on the web, and its channel isn't named", async () => {
  const id = await one("posts", { workspace_id: ws, brand_id: birch, text: "Watch this", status: "review", publish_at: tomorrow(), created_by: EDITOR });
  ok(await db().from("post_targets").insert([ch, yt].map((channel_id) => ({ workspace_id: ws, post_id: id, channel_id, status: "pending", settings: {} }))).select("id"));
  const { token } = await signIn(OWNER);
  const [p] = (await call(m.approvals.GET, token)).body.posts;
  assert.equal(p.web_only, true);
  assert.deepEqual(p.channels.map((c: { network: string }) => c.network), ["linkedin"]);
  assert.equal((await call(m.approve.POST, token, {}, id)).body.error.code, "web_only");
  assert.equal(await statusOf(id), "review");
});

test("uploads: an address to send the file to, and never for a client", async () => {
  const file = { name: "my photo.jpg", type: "image/jpeg", size: 1000 };
  const r = await call(m.uploads.POST, (await signIn(EDITOR)).token, file);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.ok(r.body.path.startsWith(`${ws}/`));
  assert.equal(r.body.url, `http://db.local/storage/v1/object/upload/sign/media/${r.body.path}?token=up.load`);
  assert.equal((await call(m.uploads.POST, (await signIn(EDITOR)).token, { ...file, type: "text/html" })).status, 400);
  assert.equal((await call(m.uploads.POST, (await signIn(CLIENT)).token, file)).status, 403);
});

test("three posts to approve at once are one alert, to the people who can approve, without the post's words", async () => {
  await Promise.all([phone(OWNER, "owner"), phone(EDITOR, "editor"), phone(CLIENT, "client")]);
  await Promise.all(["secret one", "secret two", "secret three"].map((t) => submit(t)));
  assert.equal(await m.alerts.sendDueAlerts(), 0, "it waits for the burst to end");
  assert.equal(await due(), 1);
  assert.deepEqual(expo.sent.map((x) => x.to).sort(), ["ExponentPushToken[client000000]", "ExponentPushToken[owner0000000]"]);
  assert.deepEqual([expo.sent[0].title, expo.sent[0].body], ["Birch Coffee", "3 posts are ready for you to approve"]);
  assert.ok(!JSON.stringify(expo.sent).includes("secret"));
  assert.equal(await due(), 0, "once");
});

test("nobody gets an alert after signing out, losing the brand or turning it off, or once it's approved", async () => {
  const out = await phone(OWNER, "owner");
  await phone(CLIENT, "client");
  await phone(EDITOR, "editor", ["post.failed"]);
  await submit("New beans");
  await m.oauth.revokeToken(out.token);
  ok(await db().from("members").update({ brand_ids: [oak] }).eq("user_id", CLIENT).eq("workspace_id", ws).select("user_id"));
  await due();
  assert.deepEqual(expo.sent, []);

  const { token } = await phone(OWNER, "owner2");
  const id = await submit("Oak news", [chOak]);
  await call(m.reject.POST, token, { comment: "Say where" }, id);
  await due();
  assert.deepEqual(expo.sent, [], "it isn't waiting anymore, and its writer turned that alert off");
});

test("a failure is told once an hour, and a phone that's gone is forgotten", async () => {
  await Promise.all([phone(OWNER, "owner"), phone(CLIENT, "client")]);
  const fail = async (error: string) => {
    const id = await one("posts", { workspace_id: ws, brand_id: birch, text: "x", status: "failed", publish_at: tomorrow() });
    ok(await db().from("post_targets").insert({ workspace_id: ws, post_id: id, channel_id: ch, status: "failed", error, failed_at: new Date().toISOString(), settings: {} }).select("id"));
    await m.hooks.emit(ws, "post.failed", { post_id: id, brand_id: birch, channel_id: ch, channel_name: "x", network: "linkedin", error });
  };
  await fail("Post 1234567 was refused");
  await fail("Post 7654321 was refused");
  await due();
  assert.deepEqual(expo.sent.map((x) => [x.to, x.body]), [["ExponentPushToken[owner0000000]", "2 posts to linkedin page didn't go out"]]);
  await fail("Post 9999999 was refused");
  await due();
  assert.equal(expo.sent.length, 1);
  expo.answer = (x) => x.map(() => ({ status: "error", details: { error: "DeviceNotRegistered" } }));
  await fail("The picture is too big");
  await due();
  assert.equal(expo.sent.length, 2);
  assert.equal(ok<unknown[]>(await db().from("push_devices").select("id").eq("user_id", OWNER)).length, 0);
});

test("when Expo is down, the alert is sent later", async () => {
  await phone(OWNER, "owner");
  await submit("New beans");
  expo.status = 503;
  assert.equal(await due(), 1);
  expo.status = 200;
  assert.equal(await due(), 0, "not again at once");
  ok(await db().from("push_alerts").update({ claimed_at: new Date(Date.now() - 180000).toISOString() }).eq("workspace_id", ws).select("id"));
  assert.equal(await due(), 1);
  assert.equal(expo.sent.length, 1);
});

test("the hourly cleanup keeps the app's own sign-in", async () => {
  const old = new Date(Date.now() - 30 * 86400000).toISOString();
  ok(await db().from("oauth_clients").upsert({ id: "cbc_unused000000", name: "x", redirect_uris: ["https://x.example.com"], created_at: old }).select("id"));
  ok(await db().from("oauth_grants").delete().eq("client_id", PHONE).select("id"));
  ok(await db().rpc("prune_limits").select());
  assert.deepEqual(ok<{ id: string }[]>(await db().from("oauth_clients").select("id").in("id", [PHONE, "cbc_unused000000"])), [{ id: PHONE }]);
});

test("a workspace that requires two-factor sign-in asks for it on the phone too", async () => {
  const before = await signIn(OWNER);
  assert.equal((await call(m.me.GET, before.token)).status, 200);
  ok(await db().from("workspaces").update({ require_mfa: true }).eq("id", ws).select("id"));
  m.mfa.forgetAuthenticator(OWNER);
  const shut = await call(m.me.GET, before.token);
  assert.equal(shut.status, 401, "no authenticator app");
  assert.match(shut.body.error.message, /two-factor/);
  // They add an app: the old sign-in never gave a code, a new one did.
  apps.set(OWNER, new Date(Date.now() + 1000).toISOString());
  m.mfa.forgetAuthenticator(OWNER);
  assert.equal((await call(m.me.GET, before.token)).status, 401, "signed in before the app was added");
  apps.set(OWNER, new Date(Date.now() - 60000).toISOString());
  m.mfa.forgetAuthenticator(OWNER);
  assert.equal((await call(m.me.GET, (await signIn(OWNER)).token)).status, 200);
  apps.clear();
  m.mfa.forgetAuthenticator(OWNER);
  // The picker knows which workspaces ask for it.
  assert.deepEqual((await m.oauth.connectableWorkspaces(OWNER, PHONE)).map((w: { requiresMfa: boolean }) => w.requiresMfa), [true]);
});

test("connecting an account on the phone: only the person who started it can finish, once", async () => {
  const { NextRequest } = await import("next/server");
  const real = m.providers.PROVIDERS.linkedin.oauth;
  const seen: { code: string; input: Record<string, string> }[] = [];
  m.providers.PROVIDERS.linkedin.oauth = {
    configured: () => true,
    authUrl: ({ state }: { state: string }) => ({ url: `https://network.test/sign-in?state=${state}`, keep: { kept: "yes" } }),
    exchange: async (o: { code: string; input: Record<string, string> }) => (seen.push(o), [{ accountId: "acc-1", name: "Birch on LinkedIn", accessToken: "t" }]),
  };
  const at = async (fn: Route, token: string, network: string, body?: object) => {
    const res = await fn(new Request("http://app.local/x", { method: body ? "POST" : "GET", headers: { authorization: `Bearer ${token}` }, ...(body ? { body: JSON.stringify(body) } : {}) }), { params: Promise.resolve({ network }) });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the route answered
    return { status: res.status, body: (await res.json()) as any };
  };
  const back = async (q: Record<string, string>) => new URL((await m.callback.GET(new NextRequest(`http://app.local/integrations/social/linkedin?${new URLSearchParams(q)}`), { params: Promise.resolve({ network: "linkedin" }) })).headers.get("location"));
  try {
    const owner = await signIn(OWNER);
    const list = (await call(m.networks.GET, owner.token)).body.networks as { id: string; kind: string; fields: unknown[]; steps: string[] }[];
    assert.equal(list.find((n) => n.id === "linkedin")?.kind, "sign_in");
    assert.ok(list.some((n) => n.id === "bluesky" && n.kind === "form" && n.fields.length === 2 && n.steps.length));
    assert.ok(list.every((n) => n.id !== "youtube" || n.kind === "web"));

    const started = await at(m.start.POST, owner.token, "linkedin", { brand_id: oak });
    assert.equal(started.status, 200);
    const { state, url } = started.body as { state: string; url: string };
    assert.ok(url.startsWith("https://network.test/") && state.startsWith("phone-"));

    // The callback saves nothing: it hands the code to the app, unreadable.
    const home = await back({ state, code: "secret-code" });
    assert.equal(`${home.protocol}//${home.host}`, "capybaroar://connected");
    assert.ok(!home.href.includes("secret-code"));
    const code = home.searchParams.get("code")!;
    assert.equal(seen.length, 0);
    assert.equal((await back({ state, error: "access_denied" })).searchParams.get("error"), "Sign-in was cancelled");

    // Another person, another state or a code of their own making gets nothing, and doesn't use it up.
    const editor = await signIn(EDITOR);
    assert.equal((await at(m.finish.POST, editor.token, "linkedin", { state, code })).status, 400);
    assert.equal((await at(m.finish.POST, owner.token, "linkedin", { state, code: "secret-code" })).status, 400);
    assert.equal((await at(m.finish.POST, owner.token, "linkedin", { state: "phone-other", code })).status, 400);
    assert.equal(seen.length, 0);

    const done = await at(m.finish.POST, owner.token, "linkedin", { state, code });
    assert.deepEqual([done.status, done.body], [200, { connected: ["Birch on LinkedIn"] }]);
    assert.equal(seen[0]!.code, "secret-code");
    assert.deepEqual(seen[0]!.input, { kept: "yes" });
    const saved = ok<{ brand_id: string; workspace_id: string }>(await db().from("channels").select("brand_id, workspace_id").eq("account_id", "acc-1").single());
    assert.deepEqual(saved, { brand_id: oak, workspace_id: ws });
    assert.equal((await at(m.finish.POST, owner.token, "linkedin", { state, code })).status, 400, "a second time");

    // An old one, a client, YouTube and someone else's brand.
    const late = (await at(m.start.POST, owner.token, "linkedin", {})).body.state as string;
    ok(await db().from("oauth_states").update({ created_at: new Date(Date.now() - 16 * 60000).toISOString() }).eq("state", late).select("state"));
    assert.match((await at(m.finish.POST, owner.token, "linkedin", { state: late, code: (await back({ state: late, code: "x" })).searchParams.get("code") })).body.error.message, /expired/);
    const client = await signIn(CLIENT);
    assert.equal((await call(m.networks.GET, client.token)).status, 403);
    assert.equal((await at(m.start.POST, client.token, "linkedin", {})).status, 403);
    assert.equal((await at(m.start.POST, owner.token, "youtube", {})).status, 404);
    ok(await db().from("members").update({ brand_ids: [birch] }).eq("user_id", EDITOR).eq("workspace_id", ws).select("user_id"));
    assert.equal((await at(m.start.POST, editor.token, "linkedin", { brand_id: oak })).status, 404);
    assert.match((await at(m.start.POST, owner.token, "bluesky", { values: { handle: "birch" } })).body.error.message, /Enter app password/);
  } finally {
    m.providers.PROVIDERS.linkedin.oauth = real;
  }
});

test("a plan bought through Apple: on, renewed, moved, paid back and over", async () => {
  const real = m.apple.signed.read;
  // Stands in for Apple's signature, which tests/apple.test.ts covers: what's signed is plain JSON here.
  const plain = async (j: string) => JSON.parse(j);
  m.apple.signed.read = (what: (v: object) => Promise<unknown>) => what({ verifyAndDecodeTransaction: plain, verifyAndDecodeNotification: plain, verifyAndDecodeRenewalInfo: plain });
  const DAY = 86400000, t0 = Date.now();
  const tx = (o: object = {}) => ({ originalTransactionId: "100", transactionId: "100", productId: "com.capybaroar.app.pro.monthly", appAccountToken: ws, purchaseDate: t0, originalPurchaseDate: t0, expiresDate: t0 + 30 * DAY, signedDate: t0, environment: "Production", ...o });
  const token = async (who: string) => (await signIn(who)).token;
  const send = async (who: string, o: object = {}) => {
    const res = (await m.plan.POST(new Request("http://app.local/x", { method: "POST", headers: { authorization: `Bearer ${await token(who)}` }, body: JSON.stringify({ transaction: JSON.stringify(tx(o)) }) }), { params: Promise.resolve({}) })) as Response;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- whatever the route answered
    return { status: res.status, body: (await res.json()) as any };
  };
  const notice = async (type: string, o: object = {}, renewal: object | null = null) =>
    ((await m.notices.POST(new Request("http://app.local/x", { method: "POST", body: JSON.stringify({ signedPayload: JSON.stringify({ notificationType: type, data: { signedTransactionInfo: JSON.stringify(tx(o)), ...(renewal ? { signedRenewalInfo: JSON.stringify(renewal) } : {}) } }) }) }))) as Response).status;
  const now = async (id = ws) => ok<{ plan: string; plan_status: string; apple_subscription_id: string | null; old_plans_at: string | null }>(await db().from("workspaces").select("plan, plan_status, apple_subscription_id, old_plans_at").eq("id", id).single());
  const info = async (who = OWNER) => (await call(m.plan.GET, await token(who))).body;
  try {
    ok(await db().from("workspaces").update({ plan: "free", trial_ends_at: new Date(t0 + 3 * DAY).toISOString(), old_plans_at: new Date(t0).toISOString() }).eq("id", ws).select("id"));
    let i = await info();
    assert.deepEqual([i.can_buy, i.plan.trial_days, i.plan.name, i.account_token, i.plans.length], [true, 3, "Pro", ws, 3]);
    assert.equal((await info(EDITOR)).can_buy, false);
    assert.equal((await call(m.plan.GET, await token(CLIENT))).status, 403);

    assert.deepEqual((await send(OWNER)).body, { here: true });
    assert.deepEqual(await now(), { plan: "pro", plan_status: "active", apple_subscription_id: "100", old_plans_at: null });
    i = await info();
    assert.deepEqual([i.can_buy, i.plan.billed_by, i.plan.renews], [false, "apple", true]);
    await send(OWNER);
    assert.equal(ok<object[]>(await db().from("apple_subscriptions").select("id")).length, 1, "the same one again");

    // They turn off renewal: still on until it ends, and the phone bringing the purchase again doesn't undo that.
    assert.equal(await notice("DID_CHANGE_RENEWAL_STATUS", { signedDate: t0 + 1000 }, { autoRenewStatus: 0, signedDate: t0 + 1000 }), 200);
    await send(OWNER, { signedDate: t0 + 2000 });
    assert.equal((await info()).plan.renews, false);
    assert.equal((await now()).plan, "pro");

    // A bigger plan. The old purchase, marked as swapped, and older messages that arrive late change nothing.
    assert.equal(await notice("DID_CHANGE_RENEWAL_PREF", { transactionId: "101", productId: "com.capybaroar.app.agency.monthly", purchaseDate: t0 + 5000, signedDate: t0 + 5000 }, { autoRenewStatus: 1, signedDate: t0 + 5000 }), 200);
    assert.equal((await now()).plan, "agency");
    await send(OWNER, { isUpgraded: true, signedDate: t0 + 9000 });
    await notice("REFUND", { revocationDate: t0 + 6000, signedDate: t0 + 9000 });
    assert.equal((await now()).plan, "agency", "a refund of the earlier purchase");

    // The same Apple Account buys for another workspace: it moves, whoever's phone brings it.
    const ws2 = await one("workspaces", { name: "Other", plan: "free", timezone: "UTC", trial_ends_at: null });
    const moved = { transactionId: "102", purchaseDate: t0 + 10000, signedDate: t0 + 10000 };
    assert.deepEqual((await send(OWNER, { ...moved, appAccountToken: ws2 })).body, { here: false });
    assert.equal((await now(ws2)).plan, "pro");
    assert.deepEqual([(await now()).plan, (await now()).apple_subscription_id], ["free", null]);
    // Without a workspace in it, it stays where it was.
    assert.equal(await notice("DID_RENEW", { ...moved, transactionId: "103", purchaseDate: t0 + 11000, signedDate: t0 + 11000, appAccountToken: undefined }, { autoRenewStatus: 1, signedDate: t0 + 11000 }), 200);
    assert.equal((await now(ws2)).plan, "pro");

    // Paid back.
    const last = { ...moved, transactionId: "103", purchaseDate: t0 + 11000, appAccountToken: ws2 };
    assert.equal(await notice("REFUND", { ...last, revocationDate: t0 + 12000, signedDate: t0 + 12000 }), 200);
    assert.deepEqual([(await now(ws2)).plan, (await now(ws2)).plan_status], ["free", "canceled"]);

    // Over, without a word from Apple: the hourly check sees it.
    await send(OWNER, { originalTransactionId: "200", transactionId: "200" });
    assert.equal((await now()).plan, "pro");
    ok(await db().from("apple_subscriptions").update({ expires_at: new Date(t0 - 2 * DAY).toISOString() }).eq("id", "200").select("id"));
    await m.apple.reconcileApple();
    assert.equal((await now()).plan, "free");

    // A Stripe plan that's running stays, and Apple's takes over once it ends.
    ok(await db().from("workspaces").update({ plan: "creator", plan_status: "active", stripe_subscription_id: "sub_1", stripe_customer_id: "cus_1" }).eq("id", ws).select("id"));
    assert.equal((await info()).can_buy, false);
    await send(OWNER, { originalTransactionId: "300", transactionId: "300" });
    assert.equal((await now()).plan, "creator");
    const gone = { id: "sub_1", status: "canceled", created: 1, customer: "cus_1", items: { data: [{ price: { id: "p" } }] }, metadata: {} };
    await m.billing.syncPlan({ subscriptions: { list: async function* () { yield gone; } } }, ws, "cus_1");
    assert.deepEqual([(await now()).plan, (await now()).apple_subscription_id], ["pro", "300"]);

    // A deleted workspace, a wrong product and rubbish.
    assert.equal(await notice("DID_RENEW", { originalTransactionId: "400", appAccountToken: randomUUID() }), 200);
    assert.deepEqual((await send(OWNER, { originalTransactionId: "500", productId: "other" })).body, { here: false });
    assert.equal(((await m.notices.POST(new Request("http://app.local/x", { method: "POST", body: "{}" }))) as Response).status, 400);
  } finally {
    m.apple.signed.read = real;
  }
  // With the real check back on, made-up purchases get nowhere.
  assert.equal((await send(OWNER, { originalTransactionId: "600", productId: "com.capybaroar.app.agency.monthly" })).status, 400);
  assert.equal(await notice("SUBSCRIBED", { originalTransactionId: "600" }), 400);
});
