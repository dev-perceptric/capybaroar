// AppSumo's messages: who sent them and what they mean. Pure, covered by tests/appsumo.test.ts. The protocol is at
// docs.licensing.appsumo.com (webhook, webhook security).
import { createHmac, timingSafeEqual } from "node:crypto";
import { LIFETIME, TIERS, type Tier } from "./plans";

/** How far a message's time may be from ours, either way, so a copied one can't be sent again later. */
const WINDOW_MS = 5 * 60000;

/** Whether AppSumo signed this: a hex HMAC-SHA256, with our private key, of the timestamp header and the raw body. */
export function signedByAppsumo(raw: Buffer, timestamp: string | null, signature: string | null, key: string | undefined, now = Date.now()): boolean {
  if (!key || !timestamp || !signature || !/^\d{1,16}$/.test(timestamp) || !/^[0-9a-f]{64}$/.test(signature)) return false;
  if (Math.abs(now - Number(timestamp)) > WINDOW_MS) return false;
  return timingSafeEqual(createHmac("sha256", key).update(timestamp).update(raw).digest(), Buffer.from(signature, "hex"));
}

/** When two messages carry the same time, the higher one is the newer. */
const RANK = { purchase: 0, activate: 1, upgrade: 1, downgrade: 1, migrate: 1, deactivate: 2 } as const;
export type LicenseEvent = { key: string; event: keyof typeof RANK; at: number; rank: number; tier: Tier | null; plan: string | null; reason: string | null; prev: string | null; test: boolean };

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** The tier a message means: by the plan's name on the listing when it's sent, else by its number. */
export function tierOf(plan: string | null, tier: unknown): Tier | null {
  const named = TIERS.find((t) => plan && LIFETIME[t].name.toLowerCase().endsWith(plan.toLowerCase().replace(/^appsumo\s+/, "")) && /tier\s*\d/i.test(plan));
  return named ?? TIERS.find((t) => t === Number(tier)) ?? null;
}

/**
 * A message as we store it. Null for one that changes nothing here: subscription renewals, add-ons (we sell none) and
 * kinds AppSumo adds later. Throws on one we should act on and can't read, so AppSumo sends it again and we hear of it.
 */
export function readEvent(body: unknown): LicenseEvent | null {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const event = String(b.event ?? "") as LicenseEvent["event"];
  if (!Object.hasOwn(RANK, event) || b.parent_license_key) return null;
  const key = text(b.license_key, 100);
  if (!key) throw new Error("AppSumo sent an event without a license key");
  const plan = text(b.partner_plan_name, 200);
  const tier = tierOf(plan, b.tier);
  if (!tier && event !== "deactivate") throw new Error(`AppSumo sent a tier we don't have: ${String(b.tier)}`);
  const at = Number(b.created_at ?? b.event_timestamp);
  if (!Number.isSafeInteger(at) || at <= 0) throw new Error("AppSumo sent an event without a time");
  return { key, event, at, rank: RANK[event], tier, plan, reason: text((b.extra as { reason?: unknown } | null)?.reason, 200), prev: text(b.prev_license_key, 100), test: b.test === true };
}
