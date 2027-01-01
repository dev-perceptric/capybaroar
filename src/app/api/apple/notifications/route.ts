import { NextResponse } from "next/server";
import { ApiError, isObject } from "@/lib/api/input";
import { appleMessage } from "@/lib/apple";
import { trackError } from "@/lib/opsdb";

export const dynamic = "force-dynamic";

/** Apple's messages about plans bought in the iPhone app (App Store Connect, App Information, server notifications).
 *  Each is signed by Apple and checked. Anything we fail on answers 500, so Apple sends it again for three days. */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const payload = isObject(body) ? body.signedPayload : null;
  if (typeof payload !== "string" || payload.length > 200000) return NextResponse.json({ error: "Bad message" }, { status: 400 });
  try {
    await appleMessage(payload);
    return NextResponse.json({ received: true });
  } catch (e) {
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("apple message", e instanceof Error ? e.message : e);
    void trackError(e, "apple message");
    return NextResponse.json({ error: "Try again" }, { status: 500 });
  }
}
