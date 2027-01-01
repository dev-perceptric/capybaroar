import { PHONE_REDIRECT } from "@/lib/oauth/rules";

export const dynamic = "force-dynamic";

/** Tells iPhones that our app may open the address its sign-in ends on. Needs the team id from our Apple account. */
export function GET() {
  const team = process.env.APPLE_TEAM_ID?.trim();
  if (!team) return new Response("Not found", { status: 404 });
  const appID = `${team}.com.capybaroar.app`;
  return Response.json({
    applinks: { details: [{ appIDs: [appID], components: [{ "/": new URL(PHONE_REDIRECT).pathname }] }] },
    webcredentials: { apps: [appID] },
  });
}
