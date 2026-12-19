// beehiiv posts against a faked API v2: connect, Create Post, the plan refusal, Update, Delete and the subscriber
// count. Run with: npx tsx --test tests/beehiiv.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { beehiiv, publicationOf, PLAN_NOTE } from "../src/lib/providers/beehiiv";
import { AuthError, PostError, type MediaFile, type Publishable, type Remote, type Secret } from "../src/lib/providers/types";

type Seen = { url: string; method: string; headers: Record<string, string>; body: string };
async function withFetch(answer: (s: Seen, i: number) => Response, run: () => Promise<unknown>) {
  const real = globalThis.fetch;
  const seen: Seen[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    const s = { url: String(u), method: init.method ?? "GET", headers: Object.fromEntries(new Headers(init.headers).entries()), body: init.body ? String(init.body) : "" };
    seen.push(s);
    return answer(s, seen.length - 1);
  }) as typeof fetch;
  try {
    await run();
  } finally {
    globalThis.fetch = real;
  }
  return seen;
}

const PUB = "pub_1a2b3c4d-1a2b-1a2b-1a2b-1a2b3c4d5e6f";
const API = `https://api.beehiiv.com/v2/publications/${PUB}`;
const secret: Secret = { accessToken: "key", refreshToken: null, expiresAt: null, extra: { publication: PUB } };
const post = (text: string, settings: Record<string, string> = {}, media: MediaFile[] = []): Publishable => ({ text, media, settings });
const pic: MediaFile = { url: "https://cdn.example/p.jpg", mime: "image/jpeg", size: 1000, name: "p.jpg", bytes: async () => Buffer.from("") };
const remote = (id: string): Remote => ({ id, url: null, at: new Date(), media: 0, text: "old" });

test("publication ids and connect", async () => {
  assert.equal(publicationOf(`https://app.beehiiv.com/settings/${PUB.toUpperCase()}`), PUB);
  assert.throws(() => publicationOf("my-newsletter"), PostError);
  let a: Awaited<ReturnType<NonNullable<typeof beehiiv.form>["connect"]>> = [];
  const seen = await withFetch(() => Response.json({ data: { id: PUB, name: "Crumbs" } }), async () => (a = await beehiiv.form!.connect({ key: " key ", publication: PUB })));
  assert.equal(seen[0].url, API);
  assert.equal(seen[0].headers.authorization, "Bearer key");
  assert.deepEqual(a, [{ accountId: PUB, name: "Crumbs", accessToken: "key", extra: { publication: PUB } }]);
  await withFetch(() => Response.json({ errors: [] }, { status: 401 }), () => assert.rejects(beehiiv.form!.connect({ key: "bad", publication: PUB }), /didn't accept/));
});

test("publish: Create Post, then the address once; web only; a plan without the API is said plainly", async () => {
  const p = post("Hi\n\nthere", { title: "Weekly", subtitle: "Sub", tags: "bread", audience: "web" }, [pic]);
  assert.equal(beehiiv.check!(p), null);
  assert.match(beehiiv.check!(post("x")) ?? "", /title/);
  let out: unknown;
  const seen = await withFetch((s) => (s.method === "POST" ? Response.json({ data: { id: "post_1" } }, { status: 201 }) : Response.json({ data: { id: "post_1", web_url: "https://crumbs.beehiiv.com/p/weekly" } })), async () => (out = await beehiiv.publish(secret, PUB, p)));
  assert.equal(seen[0].url, `${API}/posts`);
  assert.deepEqual(JSON.parse(seen[0].body), { title: "Weekly", subtitle: "Sub", body_content: "<p>Hi</p>\n<p>there</p>", status: "confirmed", content_tags: ["bread"], thumbnail_image_url: pic.url, recipients: { web: { tier_ids: ["free"] } } });
  assert.deepEqual(out, { id: "post_1", url: "https://crumbs.beehiiv.com/p/weekly" });
  // Still being made (202): out, without an address. Nothing after the create throws.
  await withFetch((s) => (s.method === "POST" ? Response.json({ data: { id: "post_2" } }, { status: 201 }) : Response.json({}, { status: 500 })), async () => assert.deepEqual(await beehiiv.publish(secret, PUB, post("x", { title: "T" })), { id: "post_2", url: null }));
  const both = await withFetch(() => Response.json({ data: { id: "post_3" } }), () => beehiiv.publish(secret, PUB, post("x", { title: "T", status: "draft" })));
  assert.equal(JSON.parse(both[0].body).status, "draft");
  assert.deepEqual(JSON.parse(both[0].body).recipients, { web: { tier_ids: ["free"] }, email: { tier_ids: ["free"] } });
  await withFetch(() => Response.json({ status: 403, statusText: "Forbidden", errors: [{ message: "Forbidden" }] }, { status: 403 }), () => assert.rejects(beehiiv.publish(secret, PUB, p), (e) => e instanceof PostError && e.message.includes(PLAN_NOTE)));
  await withFetch(() => Response.json({}, { status: 401 }), () => assert.rejects(beehiiv.publish(secret, PUB, p), (e) => e instanceof AuthError));
});

test("edit, delete and subscribers", async () => {
  const seen = await withFetch(() => Response.json({ data: {} }), () => beehiiv.edit!(secret, PUB, remote("post_1"), post("New", { title: "T" })));
  assert.equal(seen[0].method, "PATCH");
  assert.equal(seen[0].url, `${API}/posts/post_1`);
  assert.deepEqual(JSON.parse(seen[0].body), { title: "T", subtitle: "", body_content: "<p>New</p>", content_tags: [] });
  const del = await withFetch(() => new Response(null, { status: 204 }), () => beehiiv.unpublish!(secret, PUB, remote("post_1")));
  assert.equal(del[0].method, "DELETE");
  let n: unknown;
  const f = await withFetch(() => Response.json({ data: { id: PUB, stats: { active_subscriptions: 1234 } } }), async () => (n = await beehiiv.followers!(secret, PUB)));
  assert.equal(f[0].url, `${API}?expand[]=stat_active_subscriptions`);
  assert.equal(n, 1234);
});
