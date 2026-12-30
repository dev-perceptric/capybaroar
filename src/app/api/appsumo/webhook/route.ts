import { NextResponse, type NextRequest } from "next/server";
import { applyEvent } from "@/lib/appsumo";
import { readEvent, signedByAppsumo } from "@/lib/appsumoRules";
import { trackError } from "@/lib/opsdb";

// AppSumo's messages about licenses: bought, turned on, upgraded, downgraded, refunded. Success is only said once the
// change is saved; anything else makes AppSumo send it again. The signature and the body are never logged.
export async function POST(request: NextRequest) {
  // The signature covers the exact bytes, so they're read before anything parses them.
  const raw = Buffer.from(await request.arrayBuffer());
  if (!signedByAppsumo(raw, request.headers.get("x-appsumo-timestamp"), request.headers.get("x-appsumo-signature"), process.env.APPSUMO_PRIVATE_KEY)) return NextResponse.json({ success: false, error: "Bad signature" }, { status: 401 });
  let event = "";
  try {
    const body = JSON.parse(raw.toString("utf8")) as { event?: unknown };
    event = String(body.event ?? "").slice(0, 40);
    const e = readEvent(body);
    if (e) await applyEvent(e);
    return NextResponse.json({ success: true, event });
  } catch (e) {
    await trackError(e, `appsumo webhook: ${event}`);
    return NextResponse.json({ success: false, event }, { status: 500 });
  }
}
