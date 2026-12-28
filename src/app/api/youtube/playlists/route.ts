import { NextResponse, type NextRequest } from "next/server";
import { getBrandCtx, mayUseBrand } from "@/lib/brands";
import { adminClient } from "@/lib/supabase/server";
import { must } from "@/lib/must";
import { AuthError } from "@/lib/providers/types";
import { withGoogle } from "@/lib/providers/postforme";
import { playlists, youtube } from "@/lib/providers/youtube";
import { supabaseStore } from "@/lib/runner";

// The channel's own playlists, for the composer's Playlist menu.
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("channel");
  if (!id) return NextResponse.json({ error: "Missing channel" }, { status: 400 });
  const ctx = await getBrandCtx();
  const { data: ch } = must(await adminClient().from("channels").select("id, network, brand_id").eq("id", id).eq("workspace_id", ctx.workspaceId).maybeSingle());
  if (!ch || ch.network !== "youtube" || !mayUseBrand(ctx, (ch.brand_id as string | null) ?? null)) return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  try {
    const s = await supabaseStore.secret(id, youtube);
    return NextResponse.json({ playlists: await withGoogle(s, (g) => playlists(g.accessToken)) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? "Reconnect this YouTube channel" : "Couldn't load playlists" }, { status: e instanceof AuthError ? 401 : 502 });
  }
}
