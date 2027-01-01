import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { useSyncExternalStore } from "react";
import { APP_URL, CLIENT_ID, REDIRECT } from "./config";
import { codeFrom } from "./rules";
import { vault } from "./vault";

// Signing in on our own page, in the iPhone's sign-in window, so passwords, Google, Apple and two-step codes all work.
// The app only gets a code, swaps it for tokens (PKCE) and keeps them in the Keychain.

type Session = { access: string; refresh: string; expires: number };
/** undefined: still reading the Keychain. */
let session: Session | null | undefined;
const listeners = new Set<() => void>();
const cleaners = new Set<() => void | Promise<void>>();

async function set(s: Session | null) {
  session = s;
  if (s) await vault.write(JSON.stringify(s));
  else await vault.clear();
  listeners.forEach((l) => l());
}

export const useSignedIn = (): boolean | undefined =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => (session === undefined ? undefined : !!session),
    () => undefined,
  );

/** What to forget when someone signs out. */
export const onSignOut = (fn: () => void | Promise<void>) => void cleaners.add(fn);

export async function loadSession() {
  try {
    const v = await vault.read();
    session = v ? (JSON.parse(v) as Session) : null;
  } catch {
    session = null;
  }
  listeners.forEach((l) => l());
}

const b64url = (s: string) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = () => Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, "0")).join("");

type TokenAnswer = { access_token: string; refresh_token: string; expires_in: number };
class TokenError extends Error {
  constructor(public gone: boolean) {
    super("Sign-in didn't finish. Please try again.");
  }
}
async function token(form: Record<string, string>): Promise<Session> {
  const res = await fetch(`${APP_URL}/api/oauth/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: CLIENT_ID, ...form }).toString() });
  const b = (await res.json().catch(() => null)) as (TokenAnswer & { error?: string }) | null;
  if (!res.ok || !b?.access_token) throw new TokenError(b?.error === "invalid_grant" || b?.error === "invalid_client");
  return { access: b.access_token, refresh: b.refresh_token, expires: Date.now() + b.expires_in * 1000 };
}

/** Opens our sign-in page. Returns what to show if it didn't work, or null. Signing in again picks another workspace. */
export async function signIn(): Promise<string | null> {
  try {
    const verifier = random();
    const state = random();
    const challenge = b64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 }));
    const q = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: REDIRECT, response_type: "code", code_challenge: challenge, code_challenge_method: "S256", state });
    const opened = Date.now();
    const r = await WebBrowser.openAuthSessionAsync(`${APP_URL}/oauth/authorize?${q}`, REDIRECT);
    // Nobody closes it this fast: the iPhone didn't open it, and says so only as "cancel".
    if (r.type !== "success") return Date.now() - opened < 700 ? "The sign-in window didn’t open. Please try again." : null;
    const c = codeFrom(r.url, REDIRECT, state);
    if ("error" in c) return c.error || null;
    const next = await token({ grant_type: "authorization_code", code: c.code, code_verifier: verifier, redirect_uri: REDIRECT });
    const old = session;
    await forget();
    await set(next);
    if (old) void revoke(old);
    return null;
  } catch {
    return "Couldn't sign in. Check your connection and try again.";
  }
}

const revoke = (s: Session) => fetch(`${APP_URL}/api/oauth/revoke`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: s.refresh }).toString() }).catch(() => {});
async function forget() {
  for (const c of cleaners) await c();
}

/** Ends the sign-in on our server too, which stops this phone's alerts. */
export async function signOut() {
  const old = session;
  await forget();
  await set(null);
  if (old) await revoke(old);
}

let refreshing: Promise<string> | null = null;
/** A refresh token works once, so only one refresh runs at a time. */
function refresh(s: Session): Promise<string> {
  refreshing ??= token({ grant_type: "refresh_token", refresh_token: s.refresh })
    .then(async (next) => {
      await set(next);
      return next.access;
    })
    .catch(async (e) => {
      if (e instanceof TokenError && e.gone) {
        await forget();
        await set(null);
      }
      throw e;
    })
    .finally(() => void (refreshing = null));
  return refreshing;
}

/** A token that works now. after: one the server just refused. */
export async function accessToken(after?: string): Promise<string | null> {
  if (!session) return null;
  if (refreshing) return refreshing;
  if (session.access === after || session.expires - Date.now() < 60000) return refresh(session);
  return session.access;
}
