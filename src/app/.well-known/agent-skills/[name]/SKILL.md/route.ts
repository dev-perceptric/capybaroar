import { agentSkills } from "@/lib/agentSkills";
import { CORS } from "@/lib/oauth/http";

export const dynamic = "force-dynamic";

// One skill's SKILL.md, as written in claude-plugin/skills. Only names the index lists.
export async function GET(_req: Request, ctx: RouteContext<"/.well-known/agent-skills/[name]/SKILL.md">) {
  const { name } = await ctx.params;
  const skill = (await agentSkills()).find((s) => s.name === name);
  if (!skill) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(skill.text, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=3600", ...CORS } });
}
