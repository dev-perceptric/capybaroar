import "server-only";
import type { Shown } from "@/components/AgentChat";
import { generationsOf } from "./generations";
import { modelOf } from "./genRules";
import { mediaThumbs } from "./media";
import { actionLabel, attachedNames } from "./agentTools";
import { isHereNote } from "./agentHere";

// A chat's saved rows as the thread shows them: the Agents page and the dock (AgentDock.tsx) both draw these. Text,
// files added with +, a line per action and the pictures and videos the agent made. The dock's on-screen note
// (agentHere.ts) stays out of sight.

type Block = { type: string; id?: string; text?: string; name?: string; input?: Record<string, unknown>; tool_use_id?: string; content?: unknown; is_error?: boolean };

const genIdOf = (content: unknown): string | null => {
  try {
    const v = JSON.parse(typeof content === "string" ? content : "");
    const g = v?.generation?.id ?? v?.generation_id;
    return typeof g === "string" ? g : null;
  } catch {
    return null;
  }
};

type Row = { id: number | string; role: string; content: unknown };

export async function shownOf(workspaceId: string, chatRows: Row[]): Promise<Shown[]> {
  const rows = chatRows.map((r) => ({ ...r, blocks: (Array.isArray(r.content) ? r.content : [{ type: "text", text: String(r.content) }]) as Block[] }));
  // Pictures and videos the agent made: each generate_media call's answer names its request.
  const genOf = new Map<string, string>();
  // Actions that failed show no "done" line.
  const failed = new Set<string>();
  for (const r of rows) for (const b of r.blocks) if (b.type === "tool_result" && b.tool_use_id) {
    if (b.is_error) failed.add(b.tool_use_id);
    const g = genIdOf(b.content);
    if (g) genOf.set(b.tool_use_id, g);
  }
  const gens = new Map((await generationsOf(workspaceId, [...new Set(genOf.values())])).map((g) => [g.id, g]));
  const thumbs = new Map((await mediaThumbs(workspaceId, [...gens.values()].map((g) => g.media_id).filter((x): x is string => !!x))).map((m) => [m.id, m]));
  return rows.flatMap((r) =>
    r.blocks.flatMap((b, i): Shown[] => {
      const key = `${r.id}-${i}`;
      if (b.type === "text" && b.text?.trim()) {
        if (r.role === "user" && isHereNote(b.text)) return [];
        const files = r.role === "user" ? attachedNames(b.text) : null;
        if (files) return [{ key, role: "files", text: files.join(", "), files }];
        return [{ key, role: r.role as "user" | "assistant", text: b.text }];
      }
      const label = b.type === "tool_use" && b.name && b.id && !failed.has(b.id) ? actionLabel(b.name, b.input) : null;
      if (label) return [{ key, role: "tool", text: label, href: /webhook/.test(b.name!) ? "/settings" : b.name === "upload_media" ? "/media" : "/calendar" }];
      if (b.type === "tool_use" && b.name === "generate_media" && b.id) {
        const g = gens.get(genOf.get(b.id) ?? "");
        if (!g) return [];
        const m = g.media_id ? thumbs.get(g.media_id) : undefined;
        return [{ key, role: "media", text: g.prompt, media: { kind: g.kind, status: g.status, error: g.error, thumb: m?.tile ?? null, mime: m?.mime ?? null, model: modelOf(g.model)?.name ?? g.model, credits: g.credits, reason: g.reason } }];
      }
      return [];
    }),
  );
}
