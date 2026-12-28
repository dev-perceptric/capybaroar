// Sends one email through Claritia, our own email service, and checks what it calls back with. The address emails come
// from is set there (ops/emails.sh); the name is ours. Pure, so tests/claritia.test.ts runs it.
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export type ClaritiaMail = { to: string; subject: string; html: string; text: string; fromName?: string; replyTo?: string; headers?: Record<string, string> };
type Env = Record<string, string | undefined>;
type Options = {
  /** The email's group in Claritia's Logs. */
  group?: string;
  /** The same key on a second call sends nothing new. Made up for each call when it's left out. */
  key?: string;
  tries?: number;
  timeoutMs?: number;
  /** Sends again when it isn't known whether the first try went out: for a code, twice is better than never. */
  retryUnclear?: boolean;
  env?: Env;
  fetchImpl?: typeof fetch;
  wait?: (ms: number) => Promise<unknown>;
};

export const claritiaOn = (env: Env = process.env) => !!env.CLARITIA_API_KEY;

/** Throws when Claritia didn't take it. Every try carries the same key, so one call never sends twice. */
export async function sendClaritia(m: ClaritiaMail, o: Options = {}): Promise<void> {
  const { env = process.env, fetchImpl = fetch, tries = 3, timeoutMs = 10_000, wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = o;
  const body = JSON.stringify({
    email: o.group ?? "product",
    to: m.to,
    // One line, and no longer than Claritia takes.
    subject: m.subject.replace(/\s+/g, " ").trim().slice(0, 250),
    html: m.html,
    text: m.text,
    ...(m.fromName ? { from_name: m.fromName } : {}),
    ...(m.replyTo ? { reply_to: m.replyTo } : {}),
    ...(m.headers ? { headers: m.headers } : {}),
    ...(o.retryUnclear ? { retry_unclear: true } : {}),
    idempotency_key: o.key ?? randomUUID(),
  });
  for (let n = 1; ; n++) {
    let problem: string;
    let final = false;
    try {
      const res = await fetchImpl(`${env.CLARITIA_URL || "https://app.tryclaritia.com"}/api/v1/emails/send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env.CLARITIA_API_KEY}`, "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const said = await res.text();
      if (res.ok) {
        // An address that bounced or complained before. Trying again wouldn't change it.
        if (/"status"\s*:\s*"suppressed"/.test(said)) console.error("mail: not sent, Claritia has the address on its blocked list");
        return;
      }
      problem = `Claritia answered ${res.status} ${said.slice(0, 300)}`;
      final = res.status < 500 && ![408, 409, 429].includes(res.status);
    } catch (e) {
      problem = `Claritia didn't answer: ${e instanceof Error ? e.message : e}`;
    }
    if (final || n >= tries) throw new Error(problem);
    await wait(1000 * n * n);
  }
}

/** Whether a call came from Claritia: its claritia-signature header is t=<time>,v1=<hmac of "time.body">, at most five minutes old. */
export function fromClaritia(body: string, header: string | null, secret: string | undefined, now = Date.now()): boolean {
  const t = /(?:^|,)t=(\d+)/.exec(header ?? "")?.[1];
  if (!secret || !t || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const want = createHmac("sha256", secret).update(`${t}.${body}`).digest();
  return [...header!.matchAll(/v1=([0-9a-f]+)/g)].some(([, hex]) => {
    const got = Buffer.from(hex, "hex");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}
