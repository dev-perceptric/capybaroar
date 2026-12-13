import { serverCard } from "@/lib/agentFiles";
import { publicOrigin } from "@/lib/publicUrl";
import { CORS, preflight } from "@/lib/oauth/http";

export const dynamic = "force-dynamic";

// The MCP server card: the server, where it answers, how to sign in, and its tools from the server's own list.
export const GET = (req: Request) => Response.json(serverCard(publicOrigin(req.headers)), { headers: { "cache-control": "public, max-age=3600", ...CORS } });
export const OPTIONS = preflight;
