// Sending through Claritia (src/lib/claritia.ts): what it's asked, when a try is repeated, and whose calls are believed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { fromClaritia, sendClaritia } from "../src/lib/claritia";

const mail = { to: "ada@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi", fromName: "Capybaroar", replyTo: "help@example.com", headers: { "List-Unsubscribe": "<https://x.test>" } };

/** Answers each call with the next status; 0 is no answer at all. */
function claritia(...statuses: number[]) {
  const calls: { url: string; auth: string; body: Record<string, unknown> }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, auth: (init.headers as Record<string, string>).Authorization, body: JSON.parse(init.body as string) });
    const status = statuses[calls.length - 1];
    if (!status) throw new Error("socket hang up");
    return new Response(JSON.stringify(status < 300 ? { id: "tx_1", status: "queued" } : { error: { message: "no" } }), { status });
  }) as unknown as typeof fetch;
  return { calls, o: { env: { CLARITIA_API_KEY: "ck_1" }, fetchImpl, wait: async () => {} } };
}

test("one email, as Claritia asks for it", async () => {
  const c = claritia(202);
  await sendClaritia(mail, { ...c.o, key: "k1" });
  assert.equal(c.calls[0].url, "https://app.tryclaritia.com/api/v1/emails/send");
  assert.equal(c.calls[0].auth, "Bearer ck_1");
  assert.deepEqual(c.calls[0].body, { email: "product", to: mail.to, subject: "Hi", html: "<p>Hi</p>", text: "Hi", from_name: "Capybaroar", reply_to: mail.replyTo, headers: mail.headers, idempotency_key: "k1" });
});

test("a busy moment or a lost answer is tried again with the same key, so nothing goes out twice", async () => {
  const c = claritia(503, 0, 202);
  await sendClaritia(mail, c.o);
  assert.equal(c.calls.length, 3);
  assert.equal(new Set(c.calls.map((x) => x.body.idempotency_key)).size, 1);
  const two = claritia(202, 202);
  await sendClaritia(mail, two.o);
  await sendClaritia(mail, two.o);
  assert.notEqual(two.calls[0].body.idempotency_key, two.calls[1].body.idempotency_key, "two emails are two emails");
});

test("a subject from an error message is made one line that fits", async () => {
  const c = claritia(202);
  await sendClaritia({ ...mail, subject: `Broke\n  here ${"x".repeat(400)}` }, c.o);
  const subject = c.calls[0].body.subject as string;
  assert.ok(subject.startsWith("Broke here x") && subject.length === 250);
});

test("a refusal isn't repeated, and three failures are an error", async () => {
  const no = claritia(422);
  await assert.rejects(sendClaritia(mail, no.o), /422/);
  assert.equal(no.calls.length, 1);
  const down = claritia(429, 500, 409);
  await assert.rejects(sendClaritia(mail, down.o), /409/);
  assert.equal(down.calls.length, 3);
});

test("only Claritia's own calls are believed", () => {
  const now = Date.UTC(2026, 11, 28);
  const t = now / 1000;
  const sign = (secret: string, at = t) => `t=${at},v1=${createHmac("sha256", secret).update(`${at}.{}`).digest("hex")}`;
  assert.ok(fromClaritia("{}", sign("s"), "s", now));
  assert.ok(!fromClaritia("{ }", sign("s"), "s", now), "changed on the way");
  assert.ok(!fromClaritia("{}", sign("other"), "s", now));
  assert.ok(!fromClaritia("{}", sign("s", t - 600), "s", now), "an old one again");
  assert.ok(!fromClaritia("{}", sign(""), "", now), "no secret set: nobody gets in");
  assert.ok(!fromClaritia("{}", null, "s", now));
});
