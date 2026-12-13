import { skillsIndex } from "@/lib/agentFiles";
import { agentSkills } from "@/lib/agentSkills";
import { publicOrigin } from "@/lib/publicUrl";
import { CORS, preflight } from "@/lib/oauth/http";

export const dynamic = "force-dynamic";

// The Claude plugin's skills, each with the address of its SKILL.md.
export async function GET(req: Request) {
  return Response.json(skillsIndex(publicOrigin(req.headers), await agentSkills()), { headers: { "cache-control": "public, max-age=3600", ...CORS } });
}
export const OPTIONS = preflight;
