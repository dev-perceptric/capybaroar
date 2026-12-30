import "server-only";
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";
import { adminClient } from "./supabase/server";
import { must } from "./must";
import { StorageFull, assertStorage } from "./storage";
import { linkToMedia } from "./api/upload";
import { makeThumb } from "./media";
import { ApiError } from "./api/input";
import { checkLimits, falCall, fileName, type GenKind, type GenRequest, type GenUse } from "./genRules";
import { creditsOf, hold, settle, type Spender } from "./credits";
import { BadFile, advance, runGenerations as run, type FalApi, type FalAnswer, type GenRow, type GenStore } from "./generator";
import { MOTION_MODEL, isInfoModel } from "./capy/infoModels";
import type { InfoAspect } from "./capy/infographicRules";

// AI pictures and videos through fal.ai's queue (fal.ai/docs/documentation/model-apis/inference/queue). A request is
// saved, sent to fal, and then looked at every few seconds by the runner's own loop until its file is in the library.
// The rules are in generator.ts and genRules.ts. Each request holds its credits (key gen:<id>) when it starts; they're
// charged when the file is in the library and given back when it fails.

const WORKER = `${hostname()}:${process.pid}`;
const FAL_QUEUE = "https://queue.fal.run";

export const aiReady = () => !!process.env.FAL_KEY;

export type GenStatus = "queued" | "running" | "done" | "failed";
export type Generation = { id: string; kind: GenKind; brand_id?: string | null; model: string; prompt: string; status: GenStatus; error: string | null; media_id: string | null; credits: number; reason: string | null; created_at: string };

const COLUMNS = "id, kind, brand_id, model, prompt, status, error, media_id, credits, reason, created_at";

// fal

async function falFetch(url: string, init: { method: string; body?: unknown }, timeoutMs: number): Promise<FalAnswer> {
  const res = await fetch(url, {
    method: init.method,
    headers: { authorization: `Key ${process.env.FAL_KEY}`, ...(init.body === undefined ? {} : { "content-type": "application/json" }) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { detail: text.slice(0, 300) };
  }
  return { status: res.status, body };
}

// Only fal's own addresses get the key.
const falUrl = (u: string) => {
  const url = new URL(u);
  if (url.protocol !== "https:" || url.hostname !== "queue.fal.run") throw new Error("fal sent an unexpected address");
  return url.toString();
};

export const falApi: FalApi = {
  submit: (endpoint, input) => falFetch(`${FAL_QUEUE}/${endpoint}`, { method: "POST", body: input }, 30000),
  get: (url) => falFetch(falUrl(url), { method: "GET" }, 30000),
  async cancel(url) {
    await falFetch(falUrl(url), { method: "PUT" }, 15000);
  },
};

// The store

type Db = {
  id: string;
  workspace_id: string;
  created_by: string | null;
  brand_id?: string | null;
  kind: GenKind;
  prompt: string;
  endpoint: string;
  input: Record<string, unknown>;
  request_id: string | null;
  status_url: string | null;
  response_url: string | null;
  tries: number;
  created_at: string;
};

const toRow = (r: Db): GenRow => ({
  id: r.id,
  workspaceId: r.workspace_id,
  userId: r.created_by,
  brandId: r.brand_id ?? null,
  kind: r.kind,
  prompt: r.prompt,
  endpoint: r.endpoint,
  input: r.input,
  requestId: r.request_id,
  statusUrl: r.status_url,
  responseUrl: r.response_url,
  tries: r.tries,
  createdAt: new Date(r.created_at).getTime(),
});

const iso = (ms: number) => new Date(ms).toISOString();

async function update(id: string, fields: Record<string, unknown>) {
  const { error } = await adminClient().from("generations").update(fields).eq("id", id);
  if (error) throw new Error(error.message);
}

export const genStore: GenStore = {
  async claim(worker, n) {
    const { data, error } = await adminClient().rpc("claim_generations", { worker, n });
    if (error) throw new Error(error.message);
    return ((data ?? []) as Db[]).map(toRow);
  },
  submitted: (id, r, checkAfter) => update(id, { request_id: r.requestId, status_url: r.statusUrl, response_url: r.responseUrl, status: "running", tries: 0, check_after: iso(checkAfter), locked_at: null, locked_by: null }),
  later: (id, checkAfter, tries) => update(id, { check_after: iso(checkAfter), tries, locked_at: null, locked_by: null }),
  async done(id, mediaId) {
    await update(id, { status: "done", media_id: mediaId, error: null, finished_at: iso(Date.now()), locked_at: null, locked_by: null });
    // A hiccup here leaves the hold to the hourly sweep, which settles it the same way.
    await settleGeneration(id).catch((e) => console.error("generation credits:", e instanceof Error ? e.message : e));
    // A draft the agent saved while this was being made gets its file now. The request is already done, so a
    // hiccup here is logged and never makes it run again.
    await attach(id).catch((e) => console.error("attach generation:", e instanceof Error ? e.message : e));
  },
  async failed(id, error) {
    await update(id, { status: "failed", error: error.slice(0, 500), finished_at: iso(Date.now()), locked_at: null, locked_by: null });
    await settleGeneration(id).catch((e) => console.error("generation credits:", e instanceof Error ? e.message : e));
  },
  async saveFile(row, url) {
    try {
      return await linkToMedia(row.workspaceId, row.userId, new URL(url), {
        alt: null,
        brandId: row.brandId ?? null,
        place: (mime) => {
          const name = fileName(row.prompt, mime);
          return { path: `ai-${row.id}-${name}`, name };
        },
      });
    } catch (e) {
      if (e instanceof ApiError && (e.status === 413 || /isn't a JPG/.test(e.message))) throw new BadFile(e.message);
      throw e;
    }
  },
};

/** Adds a finished request's file to the draft it belongs to (attach_generation in 022). Safe to repeat. */
async function attach(id: string) {
  for (let i = 0; ; i++) {
    const { error } = await adminClient().rpc("attach_generation", { g: id });
    if (!error) return;
    if (i >= 2) throw new Error(error.message);
    await new Promise((r) => setTimeout(r, 500 * 3 ** i));
  }
}

/** Ties requests to a draft: each file is added to it when it's done, and at once for those already done. */
export async function attachToPost(workspaceId: string, ids: string[], postId: string) {
  if (!ids.length) return;
  const { error } = await adminClient().from("generations").update({ post_id: postId }).eq("workspace_id", workspaceId).in("id", ids);
  if (error) throw new Error(error.message);
  for (const id of ids) await attach(id);
}

/** Waits up to `ms` for a request to finish (pictures take seconds), looking every 2 seconds. */
export async function waitForGeneration(workspaceId: string, id: string, ms: number): Promise<Generation> {
  const until = Date.now() + ms;
  for (;;) {
    const g = await getGeneration(workspaceId, id);
    if (g.status === "done" || g.status === "failed" || Date.now() + 2000 > until) return g;
    await new Promise((r) => setTimeout(r, 2000));
  }
}

/** The runner's loop: every few seconds, one step for each request that's due. */
export const runGenerations = () => run(genStore, falApi, WORKER);

/** Charges a finished request's credits, or gives them back when it failed. Safe to repeat. */
async function settleGeneration(id: string) {
  const { data } = must(await adminClient().from("generations").select("workspace_id, status, credits, post_id").eq("id", id).maybeSingle());
  if (!data || (data.status !== "done" && data.status !== "failed")) return;
  await settle(data.workspace_id as string, `gen:${id}`, data.status === "done" ? Number(data.credits) : 0, (data.post_id as string | null) ?? null);
}

// Starting one

async function usageOf(workspaceId: string): Promise<GenUse> {
  const { count, error } = await adminClient().from("generations").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId).in("status", ["queued", "running"]);
  if (error) throw new Error(error.message);
  return { open: count ?? 0 };
}

/** The workspace's credits: this period's plan credits and what's left in all (plan and bought). ai: the plan has AI. */
export async function aiCreditsOf(workspaceId: string): Promise<{ ai: boolean; total: number; left: number }> {
  const c = await creditsOf(workspaceId);
  return { ai: c.ai, total: c.planTotal, left: c.left };
}

export type Started = Generation & { creditsLeft: number };

/** Checks the request, holds its credits, saves it and sends it to fal. Returns the request; its file comes later. */
export async function startGeneration(sp: Spender, r: GenRequest): Promise<Started> {
  const capy = isInfoModel(r.model) || r.model === MOTION_MODEL.id;
  if (capy ? !process.env.ANTHROPIC_API_KEY : !aiReady()) throw new ApiError(503, "unavailable", "AI media isn't set up on this server");
  const workspaceId = sp.workspaceId;
  checkLimits(r, await usageOf(workspaceId));
  // Checked before it costs credits. Its own size isn't known yet, so there only has to be some room.
  await assertStorage(workspaceId, 1).catch((e) => {
    throw e instanceof StorageFull ? new ApiError(402, "upgrade_required", e.message) : e;
  });
  const db = adminClient();
  let imageUrl: string | null = null;
  if (r.sourceMediaId && !capy) {
    const { data: m } = must(await db.from("media").select("path, mime").eq("id", r.sourceMediaId).eq("workspace_id", workspaceId).maybeSingle());
    if (!m) throw new ApiError(400, "invalid_request", "That picture isn't in this workspace's media library");
    if (!/^image\/(jpeg|png|webp)$/.test(m.mime as string)) throw new ApiError(400, "invalid_request", "Use a JPG, PNG or WebP picture");
    // fal fetches it when the request starts, which can wait in fal's queue: the link lasts 6 hours.
    const { data: s, error: e } = await db.storage.from("media").createSignedUrl(m.path as string, 6 * 3600);
    if (e || !s) throw new ApiError(503, "unavailable", "Couldn't link the picture. Try again in a moment.");
    imageUrl = s.signedUrl;
  }
  const call = falCall(r, imageUrl);
  const id = randomUUID();
  const key = `gen:${id}`;
  await hold(sp, key, r.credits, { tool: r.kind, model: r.model });
  // Saved locked, so the loop leaves it alone while it's sent here; a crash here lets the loop send it later.
  const { data, error } = await db
    .from("generations")
    .insert({
      id,
      workspace_id: workspaceId,
      created_by: sp.userId,
      brand_id: sp.brandId,
      kind: r.kind,
      model: r.model,
      prompt: r.prompt,
      aspect: r.aspect,
      seconds: r.kind === "image" || r.kind === "infographic" || r.kind === "motion" ? null : r.seconds,
      credits: r.credits,
      reason: r.why,
      source_media_id: r.sourceMediaId,
      endpoint: call.endpoint,
      input: call.input,
      locked_at: new Date().toISOString(),
      locked_by: `start:${WORKER}`,
      // An infographic runs here, not in the loop: kept out of the loop's way for longer than it can take.
      ...(capy ? { status: "running", check_after: new Date(Date.now() + 20 * 60000).toISOString(), input: { website: r.website ?? null } } : {}),
    })
    .select("*")
    .single();
  if (error || !data) {
    await settle(workspaceId, key, 0).catch(() => undefined);
    throw new ApiError(503, "unavailable", "Couldn't save the request. Try again in a moment.");
  }
  if (capy) void (r.kind === "motion" ? runMotion(id, sp, r) : runInfographic(id, sp, r));
  else await advance(genStore, falApi, toRow(data as Db));
  const [g, c] = await Promise.all([getGeneration(workspaceId, id), creditsOf(workspaceId).catch(() => null)]);
  return { ...g, creditsLeft: c?.left ?? 0 };
}

/** Designs, renders and saves one infographic, then finishes its request like any other (credits, attach to post). */
async function runInfographic(id: string, sp: Spender, r: GenRequest) {
  try {
    const { makeInfographic } = await import("./capy/infographic");
    const { infoFileName } = await import("./capy/infographicRules");
    const out = await makeInfographic({ workspaceId: sp.workspaceId, brandId: sp.brandId, model: r.model as Parameters<typeof makeInfographic>[0]["model"], prompt: r.prompt, aspect: r.aspect as InfoAspect, sourceMediaId: r.sourceMediaId, website: r.website ?? null });
    const name = infoFileName(r.prompt);
    const mediaId = await bufferToMedia(sp.workspaceId, sp.userId, out.png, `ai-${id}-${name}`, name, out.alt, "image/png", sp.brandId);
    await genStore.done(id, mediaId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("infographic:", msg);
    await genStore.failed(id, /^[A-Z]/.test(msg) && msg.length < 200 && !/ECONN|ENOENT|spawn|browser|chromium/i.test(msg) ? msg : "Couldn't make the infographic. Try again.").catch((x) => console.error("infographic fail:", x instanceof Error ? x.message : x));
  }
}

/** Plans, renders and saves one CapyMotion video, then finishes its request like any other. */
async function runMotion(id: string, sp: Spender, r: GenRequest) {
  try {
    const { makeMotion } = await import("./capy/motion");
    const { motionFileName } = await import("./capy/motionRules");
    const out = await makeMotion({ workspaceId: sp.workspaceId, brandId: sp.brandId, prompt: r.prompt, aspect: r.aspect as InfoAspect, sourceMediaId: r.sourceMediaId, website: r.website ?? null });
    const name = motionFileName(r.prompt);
    const mediaId = await bufferToMedia(sp.workspaceId, sp.userId, out.mp4, `ai-${id}-${name}`, name, out.alt, "video/mp4", sp.brandId);
    await genStore.done(id, mediaId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("motion:", msg);
    await genStore.failed(id, /^[A-Z]/.test(msg) && msg.length < 200 && !/ECONN|ENOENT|spawn|browser|chromium|remotion/i.test(msg) ? msg : "Couldn't make the video. Try again.").catch((x) => console.error("motion fail:", x instanceof Error ? x.message : x));
  }
}

/** Saves a made file in the media library at a fixed path, so saving it twice keeps one file. */
async function bufferToMedia(workspaceId: string, userId: string | null, png: Buffer, fixed: string, name: string, alt: string, mime: string, brandId: string | null = null): Promise<string> {
  const db = adminClient();
  const path = `${workspaceId}/${fixed}`;
  const { data: had } = must(await db.from("media").select("id").eq("path", path).eq("workspace_id", workspaceId).maybeSingle());
  if (had) return had.id as string;
  const up = await db.storage.from("media").upload(path, png, { contentType: mime, upsert: true });
  if (up.error) throw new Error(`Couldn't save the picture: ${up.error.message}`);
  const { data, error } = await db.from("media").insert({ workspace_id: workspaceId, brand_id: brandId, path, name, mime, size: png.length, alt, created_by: userId }).select("id").single();
  if (error) {
    const { data: first } = must(await db.from("media").select("id").eq("path", path).eq("workspace_id", workspaceId).maybeSingle());
    if (first) return first.id as string;
    throw new Error(`Couldn't save the picture: ${error.message}`);
  }
  await makeThumb(workspaceId, data.id as string, path, mime, png.length, png);
  return data.id as string;
}

export async function getGeneration(workspaceId: string, id: string): Promise<Generation> {
  const { data, error } = await adminClient().from("generations").select(COLUMNS).eq("id", id).eq("workspace_id", workspaceId).maybeSingle();
  if (error) throw new ApiError(503, "unavailable", "Couldn't read the request just now. Try again in a moment.");
  if (!data) throw new ApiError(404, "not_found", "Generation not found");
  return data as Generation;
}

/** Where these requests are, for the app to show progress. */
export async function generationsOf(workspaceId: string, ids: string[]): Promise<Generation[]> {
  if (!ids.length) return [];
  const { data, error } = await adminClient().from("generations").select(COLUMNS).eq("workspace_id", workspaceId).in("id", ids.slice(0, 50));
  if (error) throw new Error(error.message);
  return (data ?? []) as Generation[];
}
