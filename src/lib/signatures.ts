import "server-only";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { cleanSignature, type Signature } from "./signatureRules";

// Signatures (053_signatures.sql): saved sign-offs the composer adds to the end of a post. Rules in signatureRules.ts.
// App only, not in the REST API or MCP. Owners and admins manage them in Settings, Brands, like the brand kit.

const COLS = "id, brand_id, name, text, is_default";

/** The signatures this person may use: the whole workspace's, and their brands' (null: every brand). */
export async function listSignatures(workspaceId: string, brandIds: string[] | null): Promise<Signature[]> {
  let q = adminClient().from("signatures").select(COLS).eq("workspace_id", workspaceId);
  if (brandIds) q = brandIds.length ? q.or(`brand_id.is.null,brand_id.in.(${brandIds.join(",")})`) : q.is("brand_id", null);
  const { data, error } = await q.order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as Signature[];
}

export type SignatureInput = { id?: string; brandId: string | null; name: unknown; text: unknown; isDefault: boolean };

/** Adds a signature, or changes one when `id` is given. Making it the default takes the default off the scope's other one. */
export async function saveSignature(workspaceId: string, userId: string, input: SignatureInput): Promise<Signature> {
  const { name, text } = cleanSignature(input);
  const db = adminClient();
  const brandId = input.brandId || null;
  if (brandId) {
    const { data: b } = must(await db.from("brands").select("id").eq("id", brandId).eq("workspace_id", workspaceId).maybeSingle());
    if (!b) throw new Error("Brand not found");
  }
  if (input.isDefault) await clearDefault(workspaceId, brandId, input.id ?? null);
  const row = { brand_id: brandId, name, text, is_default: input.isDefault };
  const { data, error } = input.id
    ? await db.from("signatures").update({ ...row, updated_at: new Date().toISOString() }).eq("id", input.id).eq("workspace_id", workspaceId).select(COLS).maybeSingle()
    : await db.from("signatures").insert({ ...row, workspace_id: workspaceId, created_by: userId }).select(COLS).single();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("That signature was deleted");
  return data as Signature;
}

/** Makes this signature the default for its brand (or the workspace), or turns its default off. */
export async function setDefaultSignature(workspaceId: string, id: string, on: boolean) {
  const db = adminClient();
  const { data: s } = must(await db.from("signatures").select("brand_id").eq("id", id).eq("workspace_id", workspaceId).maybeSingle());
  if (!s) throw new Error("That signature was deleted");
  if (on) await clearDefault(workspaceId, (s.brand_id as string | null) ?? null, id);
  const { error } = await db.from("signatures").update({ is_default: on, updated_at: new Date().toISOString() }).eq("id", id).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
}

export async function deleteSignature(workspaceId: string, id: string) {
  const { error } = await adminClient().from("signatures").delete().eq("id", id).eq("workspace_id", workspaceId);
  if (error) throw new Error(error.message);
}

/** Takes the default off the scope's current default, other than `keep`. 053's unique indexes back this up. */
async function clearDefault(workspaceId: string, brandId: string | null, keep: string | null) {
  let q = adminClient().from("signatures").update({ is_default: false }).eq("workspace_id", workspaceId).eq("is_default", true);
  q = brandId ? q.eq("brand_id", brandId) : q.is("brand_id", null);
  if (keep) q = q.neq("id", keep);
  const { error } = await q;
  if (error) throw new Error(error.message);
}
