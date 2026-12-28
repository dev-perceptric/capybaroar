// The affiliate who sent a new customer (?via=anna). The website carries the name here, the workspace keeps it, and
// checkout writes it on the Stripe subscription, where our affiliate hub reads it. Nothing here may ever stop someone
// signing up or paying: a missing table, name or code means no affiliate.
import type { SupabaseClient } from "@supabase/supabase-js";
import { soft } from "./must";

export const REF_COOKIE = "aff_ref";
const NAME = /^[a-z0-9][a-z0-9-]{1,29}$/;

export function cleanRef(v: string | null | undefined): string | null {
  const name = (v ?? "").trim().toLowerCase();
  return NAME.test(name) ? name : null;
}

/** Saves who sent a workspace that was just made. */
export async function saveRef(db: SupabaseClient, workspaceId: string, name: string | null): Promise<void> {
  if (!name) return;
  try {
    soft("referral", await db.from("workspace_referrals").insert({ workspace_id: workspaceId, affiliate: name }));
  } catch (e) {
    console.error("referral:", e instanceof Error ? e.message : e);
  }
}

export async function refOf(db: SupabaseClient, workspaceId: string): Promise<string | null> {
  try {
    const { data } = soft("referral", await db.from("workspace_referrals").select("affiliate").eq("workspace_id", workspaceId).maybeSingle());
    return cleanRef(data?.affiliate as string | undefined);
  } catch {
    return null;
  }
}

type Codes = { data: { id: string; active: boolean; metadata: Record<string, string> | null }[] };
type Discount = { discounts: { promotion_code: string }[] } | { allow_promotion_codes: true };

/** Opens checkout with the affiliate's code filled in, or with the box to type one. The code is for a first month, so
 *  a yearly plan gets the box. */
export async function withRefCode<T>(name: string | null, monthly: boolean, list: (code: string) => Promise<Codes>, open: (d: Discount) => Promise<T>): Promise<T> {
  let code: string | undefined;
  try {
    if (name && monthly) code = (await list(name.toUpperCase())).data.find((c) => c.active && c.metadata?.affiliate === name)?.id;
  } catch {
    // No code found is no reason to stop someone paying.
  }
  const box = () => open({ allow_promotion_codes: true });
  return code ? open({ discounts: [{ promotion_code: code }] }).catch(box) : box();
}
