// Affiliate links (src/lib/referral.ts): which names count, and that nothing here can stop a checkout.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanRef, refOf, saveRef, withRefCode } from "../src/lib/referral";

const anna = { id: "promo_1", active: true, metadata: { affiliate: "anna" } };
const opened = (name: string | null, monthly: boolean, codes: () => Promise<{ data: (typeof anna)[] }>) => withRefCode(name, monthly, codes, async (d) => d);

test("only plain names count", () => {
  assert.equal(cleanRef(" Anna "), "anna");
  for (const bad of ["", "a", "-a", "a b", "anna;x=1", "<script>", "x".repeat(31), null]) assert.equal(cleanRef(bad), null);
});

test("checkout fills in the affiliate's own code on a monthly plan, and shows the code box otherwise", async () => {
  const box = { allow_promotion_codes: true };
  assert.deepEqual(await opened("anna", true, async () => ({ data: [anna] })), { discounts: [{ promotion_code: "promo_1" }] });
  assert.deepEqual(await opened("anna", false, async () => ({ data: [anna] })), box);
  assert.deepEqual(await opened(null, true, async () => ({ data: [anna] })), box);
  assert.deepEqual(await opened("bob", true, async () => ({ data: [anna] })), box, "someone else's code");
  assert.deepEqual(await opened("anna", true, async () => ({ data: [{ ...anna, active: false }] })), box);
  assert.deepEqual(await opened("anna", true, async () => Promise.reject(new Error("Stripe is down"))), box);
});

test("a code Stripe refuses never stops the checkout", async () => {
  const tries: object[] = [];
  const got = await withRefCode("anna", true, async () => ({ data: [anna] }), async (d) => {
    tries.push(d);
    if ("discounts" in d) throw new Error("This code can't be used");
    return "open";
  });
  assert.deepEqual([got, tries.length], ["open", 2]);
});

test("a table that isn't there yet means no affiliate", async () => {
  const missing = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { code: "PGRST205", message: "no table" } }) }) }) }) } as unknown as SupabaseClient;
  assert.equal(await refOf(missing, "w"), null);
  const broken = { from: () => { throw new Error("down"); } } as unknown as SupabaseClient;
  assert.equal(await refOf(broken, "w"), null);
});

test("a name that can't be saved never stops a sign-up", async () => {
  const log = console.error;
  console.error = () => undefined;
  try {
    await saveRef({ from: () => ({ insert: async () => ({ error: { message: "no table" } }) }) } as unknown as SupabaseClient, "w", "anna");
    await saveRef({ from: () => { throw new Error("down"); } } as unknown as SupabaseClient, "w", "anna");
  } finally {
    console.error = log;
  }
});

test("the app keeps ?via= for a day where people sign up, and nowhere else", async () => {
  Object.assign(process.env, { APP_URL: "https://app.capybaroar.com", NEXT_PUBLIC_SUPABASE_URL: "http://db.local", NEXT_PUBLIC_SUPABASE_ANON_KEY: "k" });
  const { proxy } = await import("../src/proxy");
  const { NextRequest } = await import("next/server");
  const at = async (path: string) => (await proxy(new NextRequest(`https://app.capybaroar.com${path}`, { headers: { host: "app.capybaroar.com" } }))).cookies.get("aff_ref");
  const kept = await at("/signup?via=Anna");
  assert.deepEqual([kept?.value, kept?.maxAge, kept?.path], ["anna", 86400, "/"]);
  assert.equal(await at("/signup"), undefined);
  assert.equal(await at("/signup?via=%3Cb%3E"), undefined);
  assert.equal(await at("/b/sams-page?via=anna"), undefined);
});
