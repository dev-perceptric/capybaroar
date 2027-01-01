import { PHONE_OLD_REDIRECT } from "@/lib/oauth/rules";

export const dynamic = "force-dynamic";

/** Our Apple team. Every iPhone app shows its own, so it's no secret. */
const TEAM = "M6RAW57Q8T";

/** Tells iPhones that our app may open the address its sign-in ends on. */
export function GET() {
  const team = process.env.APPLE_TEAM_ID?.trim() || TEAM;
  const appID = `${team}.com.capybaroar.app`;
  return Response.json({
    applinks: { details: [{ appIDs: [appID], components: [{ "/": new URL(PHONE_OLD_REDIRECT).pathname }] }] },
    webcredentials: { apps: [appID] },
  });
}
