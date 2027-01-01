import "server-only";
import { bearer, charge, errorResponse, json } from "../api/http";
import { ApiError } from "../api/input";
import { isAccessToken } from "../oauth/rules";
import { tokenCtx, type TokenCtx } from "../oauth/store";
import { runAs } from "../auditActor";

// /api/mobile: what only our iPhone app may do, on top of /api/v1. Clients are welcome here, and no API key or other
// app's sign-in works: an AI app must never approve a post that a person was asked to check.

export type MobileCtx = TokenCtx;

async function phoneCtx(req: Request): Promise<MobileCtx> {
  const token = bearer(req);
  if (!token) throw new ApiError(401, "unauthorized", "Sign in again");
  const ctx = isAccessToken(token) ? await tokenCtx(token) : null;
  if (!ctx?.phone) throw new ApiError(403, "forbidden", "This address is for the Capybaroar app");
  await charge(ctx, 1);
  return ctx;
}

/** A route for the app: signed in, counted, and recorded as the person holding the phone. */
export function mobileRoute<P = Record<string, never>>(fn: (a: { req: Request; ctx: MobileCtx; params: P; query: URLSearchParams }) => Promise<{ status?: number; body: unknown }>) {
  return async (req: Request, context: { params: Promise<P> }) => {
    try {
      const ctx = await phoneCtx(req);
      const params = (await context?.params) ?? ({} as P);
      const r = await runAs({ id: ctx.userId, kind: "user", label: null }, () => fn({ req, ctx, params, query: new URL(req.url).searchParams }));
      return json(r.body, r.status ?? 200);
    } catch (e) {
      const res = errorResponse(e);
      const wait = (e as { wait?: number }).wait;
      if (wait) res.headers.set("retry-after", String(wait));
      return res;
    }
  };
}

/** Everything a client can't do: a 403 in words the app can show. */
export function noClients(ctx: MobileCtx) {
  if (ctx.role === "client") throw new ApiError(403, "forbidden", "Clients can only approve posts or ask for changes");
}
