import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { handleSigninHook } from "@/lib/signinEmail";

export const dynamic = "force-dynamic";

// Supabase Auth calls this for every email it wants sent, signed with SEND_EMAIL_HOOK_SECRET. ops/emails.sh turns it on.
export async function POST(request: Request) {
  const { status, body } = await handleSigninHook(request.headers, await request.text(), {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    template: (name) => readFile(join(process.cwd(), "public", "email-templates", `${name}.html`), "utf8"),
  });
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
