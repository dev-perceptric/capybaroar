import { llmsTxt } from "@/lib/agentFiles";
import { publicOrigin } from "@/lib/publicUrl";
import { CORS } from "@/lib/oauth/http";

export const dynamic = "force-dynamic";

// What Capybaroar is and how an AI agent connects to it (llmstxt.org). Open without signing in.
export const GET = (req: Request) => new Response(llmsTxt(publicOrigin(req.headers)), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600", ...CORS } });
