import { packOf } from "./creditRules";

// What someone picked on the site's pricing cards (?plan=pro&billing=year&credits=1000 on the sign-up link), kept in
// their browser until they open Billing, so the same plan and credits are already picked there. Only a head start:
// checkout reads what they press.

const KEY = "cb_plan_pick";
export type PlanPick = { plan: "creator" | "pro" | "agency"; interval: "month" | "year"; credits: number };

/** Reads a pick from anywhere. Anything unknown is left out; without a plan there's no pick. */
export function asPick(o: { plan?: unknown; billing?: unknown; credits?: unknown }): PlanPick | null {
  if (o.plan !== "creator" && o.plan !== "pro" && o.plan !== "agency") return null;
  return { plan: o.plan, interval: o.billing === "year" ? "year" : "month", credits: packOf(Number(o.credits))?.credits ?? 0 };
}

export function keepPick(search: string) {
  const pick = asPick(Object.fromEntries(new URLSearchParams(search)));
  if (!pick) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ plan: pick.plan, billing: pick.interval, credits: pick.credits }));
  } catch {
    // no storage: Billing starts with nothing picked
  }
}

export function readPick(): PlanPick | null {
  try {
    return asPick(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>);
  } catch {
    return null;
  }
}
