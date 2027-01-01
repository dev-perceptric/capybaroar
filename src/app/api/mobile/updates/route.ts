import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { updateFor, type Packed } from "@/lib/mobile/updates";

export const dynamic = "force-dynamic";

// Part of the image, so it's read once. Missing on a computer where nobody packed one.
let packed: Promise<Packed | null> | undefined;

/** The iPhone app asks for its newest screens. Signed out too: it asks before anyone signs in. */
export async function GET(req: Request) {
  packed ??= readFile(join(/* turbopackIgnore: true */ process.cwd(), "public", "phone-update", "update.json"), "utf8").then((t) => JSON.parse(t) as Packed, () => null);
  const r = updateFor(req.headers, await packed, (process.env.APP_URL ?? "https://app.capybaroar.com").replace(/\/+$/, ""));
  return new Response(r.body, r);
}
