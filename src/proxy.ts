import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { publicUrl } from "./lib/publicUrl";
import { sessionClaims } from "./lib/jwt";
import { REF_COOKIE, cleanRef } from "./lib/referral";

// Keeps the Supabase session fresh and sends signed-out people to /login. Invites, review links, report links, connect links and
// link-in-bio pages open signed out. /mfa and /mfa/setup need a session at any level; getCtx (src/lib/session.ts)
// decides who has to go there.
const OPEN = ["/login", "/signup", "/reset", "/auth/", "/secure/", "/l/", "/invite/", "/review/", "/r/", "/b/", "/connect", "/.well-known/"];

const HOME = "/calendar";
const site = () => process.env.APP_URL || "http://localhost:3000";

/** Only paths on this site, so a link can't send someone elsewhere after signing in. Browsers drop tabs and line
 * breaks from addresses and read "\\" as "/", so "/\t/evil.com" would leave: anything with those is refused, and
 * what's left must resolve to this site's own origin. */
export function safeNext(v: string | null | undefined): string {
  if (!v || v.length > 2000 || !v.startsWith("/") || /[\u0000-\u0020\u007f-\u009f\\]/.test(v) || /^\/[/\\]/.test(v)) return HOME;
  // Encoded slashes and backslashes right after the first one ("/%2F/evil.com") read as another site in some places.
  if (/^\/%(2f|5c)/i.test(v)) return HOME;
  try {
    const base = new URL(site());
    const u = new URL(v, base);
    if (u.origin !== base.origin) return HOME;
    return u.pathname + u.search + u.hash;
  } catch {
    return HOME;
  }
}

/** Set on every request the proxy sees (PATH_HEADER in src/lib/session.ts), replacing any a visitor sent: the path
 *  being opened, so the two-factor step in getCtx can bring people back to it. */
const PATH_HEADER = "x-cb-path";

// Where an affiliate's link can land. Never people's own public pages (/b, /l, /r): those set no cookies of ours.
const ENTRY = ["/", "/signup", "/login"];

/** Keeps ?via= (an affiliate's link) for a day, so it's still there after Google or an email link brings them back. */
export async function proxy(request: NextRequest) {
  const response = await route(request);
  const via = ENTRY.includes(request.nextUrl.pathname) ? cleanRef(request.nextUrl.searchParams.get("via")) : null;
  if (via && via !== request.cookies.get(REF_COOKIE)?.value) {
    const domain = /(^|\.)capybaroar\.com$/.test(new URL(site()).hostname) ? ".capybaroar.com" : undefined;
    response.cookies.set(REF_COOKIE, via, { maxAge: 86400, path: "/", sameSite: "lax", secure: site().startsWith("https:"), domain });
  }
  return response;
}

async function route(request: NextRequest): Promise<NextResponse> {
  request.headers.set(PATH_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  let response = NextResponse.next({ request });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // Refreshes the session when it has expired, then checks the token here with SUPABASE_JWT_SECRET (src/lib/jwt.ts),
  // so a page doesn't wait on a round trip to Supabase Auth.
  const user = await sessionClaims(sb);
  const path = request.nextUrl.pathname;
  const open = OPEN.some((p) => path === p || path.startsWith(p));
  if (!user && !open) {
    const url = publicUrl("/login", request.headers);
    // An app's sign-in request (OAuth) comes back here after logging in, with all its parameters.
    url.search = path === "/oauth/authorize" ? `?next=${encodeURIComponent(path + request.nextUrl.search)}` : "";
    return NextResponse.redirect(url);
  }
  if (user && (path === "/login" || path === "/signup")) {
    const url = publicUrl(safeNext(request.nextUrl.searchParams.get("next")), request.headers);
    return NextResponse.redirect(url);
  }
  return response;
}

// OAuth returns, API routes for jobs and static files skip the check.
export const config = {
  matcher: ["/((?!api/|integrations/|_next/|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)"],
};
