import "server-only";
import { ApiError, bad, id, isObject } from "../api/input";
import { isAppOnly } from "../appOnly";
import { listBrands, mayUseBrand } from "../brands";
import { saveAccounts } from "../channels";
import { connectForm } from "../connectForm";
import { connectGuide, telegramBot } from "../connectGuides";
import { open } from "../crypto";
import { must } from "../must";
import { OFFERED, isPaused, type NetworkId } from "../networks";
import { beginSignIn, exchangeSignIn } from "../oauthStart";
import { STATE_TTL_MS, isPhoneState } from "../oauthState";
import { PROVIDERS, isReady, providerOf } from "../providers";
import { adminClient } from "../supabase/server";
import { noClients, type MobileCtx } from "./http";

// Connecting accounts from the iPhone app. The app opens the network's own sign-in page, the network returns to our
// callback, the callback hands the sealed code to the app, and the app sends it here to finish (oauthState.ts says why).

export type Field = { key: string; label: string; placeholder: string | null; secret: boolean; optional: boolean };
export type MobileNetwork = {
  id: string;
  name: string;
  /** sign_in: the network's page. form: only fields. web: on the web (YouTube, whose sign-in comes back without our state). */
  kind: "sign_in" | "form" | "web";
  /** Asked before the sign-in, or the whole form. */
  fields: Field[];
  steps: string[];
  open: { label: string; href: string } | null;
};

const fieldOf = (f: { key: string; label: string; placeholder?: string; secret?: boolean; optional?: boolean }): Field => ({ key: f.key, label: f.label, placeholder: f.placeholder ?? null, secret: !!f.secret, optional: !!f.optional });

/** The networks this person can connect, in the web's order. */
export function networks(ctx: MobileCtx): MobileNetwork[] {
  noClients(ctx);
  const bot = telegramBot();
  return OFFERED.filter((n) => isReady(PROVIDERS[n.id])).map((n) => {
    const p = PROVIDERS[n.id];
    const signIn = !!p.oauth?.configured();
    const fields = ((signIn ? p.oauth!.asks : p.form?.fields) ?? []).map(fieldOf);
    const guide = connectGuide(n.id, { bot });
    return { id: n.id, name: n.name, kind: isAppOnly(n.id) ? "web" : signIn ? "sign_in" : "form", fields, steps: fields.length ? guide.steps : [], open: guide.open ?? null };
  });
}

function strings(v: unknown): Record<string, string> {
  if (v === undefined) return {};
  if (!isObject(v)) throw bad("values must be an object");
  return Object.fromEntries(Object.entries(v).map(([k, x]) => {
    if (typeof x !== "string" || x.length > 2000) throw bad(`${k} must be text`);
    return [k, x.trim()];
  }));
}

/** The brand the account goes into: the one sent, or the first the person may use. */
async function brandFor(ctx: MobileCtx, asked: unknown): Promise<string> {
  const mine = (await listBrands(ctx.workspaceId)).filter((b) => mayUseBrand(ctx, b.id));
  const want = asked == null ? mine[0]?.id : id(asked, "brand_id");
  if (!want || !mine.some((b) => b.id === want)) throw new ApiError(404, "not_found", "Brand not found");
  return want;
}

/** Start connecting. A sign-in answers with the page to open and its state; a form is connected right here. */
export async function startConnect(ctx: MobileCtx, network: string, body: unknown): Promise<{ url: string; state: string } | { connected: string[] }> {
  noClients(ctx);
  if (!isObject(body)) throw bad("Send a JSON object");
  const p = providerOf(network);
  if (!p || isPaused(network) || isAppOnly(network)) throw new ApiError(404, "not_found", "This network can't be connected here");
  const values = strings(body.values);
  const brandId = await brandFor(ctx, body.brand_id);
  if (!p.oauth?.configured()) return { connected: (await connectForm({ workspaceId: ctx.workspaceId, network, brandId, values })).map((c) => c.name) };
  const input: Record<string, string> = {};
  for (const a of p.oauth.asks ?? []) {
    if (!values[a.key]) throw bad(`Enter ${a.label.toLowerCase()}`);
    input[a.key] = values[a.key];
  }
  return beginSignIn({ oauth: p.oauth, network, workspaceId: ctx.workspaceId, brandId, userId: ctx.userId, phone: true, input });
}

/** Finish a sign-in this person started on the phone, once, with the sealed code our callback gave the app. */
export async function finishConnect(ctx: MobileCtx, network: string, body: unknown): Promise<{ connected: string[] }> {
  noClients(ctx);
  const b = isObject(body) ? body : {};
  const state = b.state;
  const p = providerOf(network);
  if (!p?.oauth || isAppOnly(network)) throw new ApiError(404, "not_found", "This network can't be connected here");
  if (typeof state !== "string" || !isPhoneState(state) || typeof b.code !== "string") throw bad("Sign-in didn't finish");
  let code: string;
  try {
    code = open(b.code, `phone:${state}`);
  } catch {
    throw bad("Sign-in didn't finish");
  }
  const { data: row } = must(
    await adminClient().from("oauth_states").delete().eq("state", state).eq("network", network).eq("user_id", ctx.userId).eq("workspace_id", ctx.workspaceId).is("connect_link_id", null).select("brand_id, verifier, input, created_at").maybeSingle(),
  );
  if (!row || Date.now() - Date.parse(row.created_at as string) > STATE_TTL_MS) throw bad("Sign-in expired, try again");
  if (!mayUseBrand(ctx, row.brand_id as string | null)) throw new ApiError(404, "not_found", "Brand not found");
  const accounts = await exchangeSignIn({ oauth: p.oauth, network, state, code, row: row as { verifier: string | null; input: Record<string, string> | null } });
  const saved = await saveAccounts(ctx.workspaceId, network as NetworkId, accounts, row.brand_id as string | null);
  if (!saved.length) throw bad("No account came back. Try again and allow at least one.");
  return { connected: saved.map((c) => c.name) };
}
