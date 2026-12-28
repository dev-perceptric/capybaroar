// The emails Supabase Auth asks for: confirm, sign-in link and code, reset, invite, email change, security code. It calls
// /api/email/signin with what to send (its Send Email hook), and this fills the same templates it used to
// (public/email-templates) and sends them through Claritia. Pure, so tests/signinEmail.test.ts runs it.
import { createHmac, timingSafeEqual } from "node:crypto";
import { sendClaritia } from "./claritia";

type HookPayload = {
  user: { email: string; new_email?: string };
  email_data: { email_action_type: string; token?: string; token_hash?: string; token_new?: string; token_hash_new?: string; redirect_to?: string };
};
type Fill = { Token: string; ConfirmationURL: string; Email: string; NewEmail: string };
export type SigninMail = { to: string; subject: string; html: string; text: string };

/** What Supabase Auth calls each email, our template for it, and its subject (the ones in scripts/email-templates.mjs). */
export const SIGNIN: Record<string, { template: string; subject: string }> = {
  signup: { template: "confirmation", subject: "Confirm your email for Capybaroar" },
  magiclink: { template: "magic-link", subject: "{{ .Token }} is your Capybaroar sign-in code" },
  recovery: { template: "recovery", subject: "Reset your Capybaroar password" },
  invite: { template: "invite", subject: "You're invited to Capybaroar" },
  email_change: { template: "email-change", subject: "Confirm your new Capybaroar email" },
  reauthentication: { template: "reauthentication", subject: "{{ .Token }} is your Capybaroar security code" },
};

const CLOCK_SECONDS = 300;
// Supabase Auth gives up after 5 seconds, so one quick try is all there's time for. People can ask for a new email.
const TIMEOUT_MS = 4_000;

/** Standard Webhooks (standardwebhooks.com): HMAC-SHA256 of "id.time.body", made within five minutes. */
export function signedByAuth(headers: Headers, body: string, secret: string | undefined, now = Date.now()): boolean {
  const key = (secret ?? "").replace(/^v1,/, "").replace(/^whsec_/, "");
  const [id, t, sigs] = ["webhook-id", "webhook-timestamp", "webhook-signature"].map((h) => headers.get(h));
  if (!key || !id || !t || !sigs || !/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > CLOCK_SECONDS) return false;
  const want = createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${t}.${body}`).digest();
  return sigs.split(" ").some((part) => {
    const got = Buffer.from(/^v1,(.+)$/.exec(part)?.[1] ?? "", "base64");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}

const ENTITY: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITY[c]);
const unesc = (s: string) => s.replace(/&(amp|lt|gt|quot|#39);/g, (e) => Object.keys(ENTITY).find((c) => ENTITY[c] === e)!);

const fill = (s: string, v: Fill, safe: (s: string) => string = (x) => x) => s.replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_, k: string) => safe(v[k as keyof Fill] ?? ""));

/** A template as plain text: its words, and each button as "label: address". The hidden preview line is left out. */
export const plainText = (html: string) =>
  unesc(
    html
      .replace(/<head>[\s\S]*?<\/head>|<!--[\s\S]*?-->|<span style="display:none[^>]*>[\s\S]*?<\/span>/g, "")
      .replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, "$2: $1")
      .replace(/<[^>]+>/g, ""),
  )
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n\n");

type Deps = { supabaseUrl: string; template: (name: string) => Promise<string> };

/** What one call sends: usually one email, two when both addresses confirm a change. */
export async function signinMails({ user, email_data: e }: HookPayload, d: Deps): Promise<SigninMail[]> {
  if (!Object.hasOwn(SIGNIN, e.email_action_type)) return [];
  const { template, subject } = SIGNIN[e.email_action_type];
  const html = await d.template(template);
  const make = (to: string, token = "", hash = ""): SigninMail => {
    const q = new URLSearchParams({ token: hash, type: e.email_action_type, redirect_to: e.redirect_to ?? "" });
    const v: Fill = { Token: token, ConfirmationURL: `${d.supabaseUrl}/auth/v1/verify?${q}`, Email: user.email, NewEmail: user.new_email ?? "" };
    return { to, subject: fill(subject, v), html: fill(html, v, esc), text: fill(plainText(html), v) };
  };
  if (e.email_action_type !== "email_change") return [make(user.email, e.token, e.token_hash)];
  // Supabase Auth's names are the other way round here: the _new pair is for the address the account has now.
  return [
    ...(e.token_hash_new ? [make(user.email, e.token_new, e.token_hash_new)] : []),
    ...(user.new_email && e.token_hash ? [make(user.new_email, e.token, e.token_hash)] : []),
  ];
}

export type HookAnswer = { status: number; body: Record<string, unknown> };
const no = (status: number, message: string): HookAnswer => ({ status, body: { error: { http_code: status, message } } });

/** One call from Supabase Auth: checks who's calling, sends, and answers the way the hook expects. */
export async function handleSigninHook(headers: Headers, body: string, d: Deps & { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; now?: number }): Promise<HookAnswer> {
  const env = d.env ?? process.env;
  if (!signedByAuth(headers, body, env.SEND_EMAIL_HOOK_SECRET, d.now)) return no(401, "Bad or missing signature");
  let p: HookPayload;
  try {
    p = JSON.parse(body) as HookPayload;
  } catch {
    return no(400, "Bad body");
  }
  if (typeof p?.user?.email !== "string" || !p.user.email || typeof p.email_data?.email_action_type !== "string") return no(400, "Bad body");
  const mails = await signinMails(p, d);
  if (!mails.length) console.error(`sign-in mail: nothing to send for "${p.email_data.email_action_type}"`);
  try {
    // Together, so two emails still fit in the time Supabase Auth waits.
    await Promise.all(
      mails.map((m, i) =>
        sendClaritia({ ...m, fromName: "Capybaroar" }, { group: "signin", key: `signin:${headers.get("webhook-id")}:${i}`, tries: 1, timeoutMs: TIMEOUT_MS, retryUnclear: true, env, fetchImpl: d.fetchImpl }),
      ),
    );
  } catch (e) {
    console.error("sign-in mail:", e instanceof Error ? e.message : e);
    return no(500, "The email couldn't be sent. Try again.");
  }
  return { status: 200, body: {} };
}
