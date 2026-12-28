import { PostError, call, form, isVideo, qs, type Account, type Provider, type Publishable } from "./types";
import { googleRefresh, googleRevoke } from "./youtube";

// Google Business Profile: Google sign-in + Account Management / Business Information APIs to list locations,
// and the v4 localPosts API to post. Google must approve the project for Business Profile API access first.
const id = () => process.env.GOOGLE_GMB_CLIENT_ID ?? "";
const secret = () => process.env.GOOGLE_GMB_CLIENT_SECRET ?? "";
const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

type Paged<K extends string, T> = { [k in K]?: T[] } & { nextPageToken?: string };

async function all<K extends string, T>(base: string, key: K, token: string, params: Record<string, string>, what: string) {
  const out: T[] = [];
  let page = "";
  do {
    const r = await call<Paged<K, T>>(`${base}?${qs({ ...params, ...(page ? { pageToken: page } : {}) })}`, { headers: auth(token) }, { what });
    out.push(...((r[key] as T[] | undefined) ?? []));
    page = r.nextPageToken ?? "";
  } while (page);
  return out;
}

/** A post's name as publish keeps it: "accounts/{a}/locations/{l}/localPosts/{p}". */
const POST_NAME = /^accounts\/[^/]+\/locations\/[^/]+\/localPosts\/[^/]+$/;

// Post types (v4 accounts.locations.localPosts): STANDARD, EVENT and OFFER. EVENT and OFFER need `event` (a title and
// a full TimeInterval); `offer` (coupon, link, terms) goes on OFFER only; callToAction is ignored on OFFER, and CALL
// takes no url. https://developers.google.com/my-business/reference/rest/v4/accounts.locations.localPosts
const TYPES = new Set(["STANDARD", "EVENT", "OFFER"]);
const BUTTONS = new Set(["BOOK", "ORDER", "SHOP", "LEARN_MORE", "SIGN_UP", "CALL"]);
const typeOf = (st: Record<string, string>) => (TYPES.has(st.post_type) ? st.post_type : "STANDARD");
const https = (u: string) => /^https?:\/\/\S+$/i.test(u);

/** "2027-01-15 18:00" (or with a T) as Google's Date and TimeOfDay, in the location's own time. Null when it isn't one. */
export function gbpWhen(v: string | undefined): { date: { year: number; month: number; day: number }; time: { hours: number; minutes: number; seconds: number; nanos: number } } | null {
  const m = (v ?? "").trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?$/);
  if (!m) return null;
  const [year, month, day, hours, minutes] = [+m[1], +m[2], +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day || hours > 23 || minutes > 59) return null;
  return { date: { year, month, day }, time: { hours, minutes, seconds: 0, nanos: 0 } };
}

const order = (w: NonNullable<ReturnType<typeof gbpWhen>>) => Date.UTC(w.date.year, w.date.month - 1, w.date.day, w.time.hours, w.time.minutes);

/** Why these settings can't make a Google Business post. */
export function gbpProblem(st: Record<string, string>): string | null {
  const type = typeOf(st);
  if (type !== "STANDARD") {
    const kind = type === "EVENT" ? "An event" : "An offer";
    if (!(st.event_title ?? "").trim()) return `${kind} needs a title`;
    if ((st.event_title ?? "").trim().length > 58) return "Google Business titles are up to 58 characters";
    const start = gbpWhen(st.event_start);
    const end = gbpWhen(st.event_end);
    if (!start || !end) return `${kind} needs a start and end, like 2027-01-15 18:00`;
    if (order(end) <= order(start)) return `${kind} must end after it starts`;
  }
  if (type === "OFFER" && st.redeem_url?.trim() && !https(st.redeem_url.trim())) return "The link to redeem must start with https://";
  const button = st.button ?? "none";
  if (type !== "OFFER" && BUTTONS.has(button) && button !== "CALL" && !https((st.button_url ?? "").trim())) return "The button needs a link that starts with https://";
  return null;
}

/** The localPosts body for this post's type, text and picture. */
export function gbpBody(p: Pick<Publishable, "text" | "settings">, imageUrl: string | null): Record<string, unknown> {
  const st = p.settings;
  const type = typeOf(st);
  const body: Record<string, unknown> = { languageCode: "en", summary: p.text, topicType: type };
  if (imageUrl) body.media = [{ mediaFormat: "PHOTO", sourceUrl: imageUrl }];
  if (type !== "STANDARD") {
    const start = gbpWhen(st.event_start)!;
    const end = gbpWhen(st.event_end)!;
    body.event = { title: st.event_title.trim(), schedule: { startDate: start.date, startTime: start.time, endDate: end.date, endTime: end.time } };
  }
  if (type === "OFFER") {
    const offer: Record<string, string> = {};
    if (st.coupon_code?.trim()) offer.couponCode = st.coupon_code.trim();
    if (st.redeem_url?.trim()) offer.redeemOnlineUrl = st.redeem_url.trim();
    if (st.terms?.trim()) offer.termsConditions = st.terms.trim();
    body.offer = offer;
  } else if (BUTTONS.has(st.button ?? "")) {
    body.callToAction = st.button === "CALL" ? { actionType: "CALL" } : { actionType: st.button, url: st.button_url.trim() };
  }
  return body;
}

export const gbp: Provider = {
  network: "gbp",
  oauth: {
    configured: () => Boolean(id() && secret()),
    authUrl: ({ state, redirect }) =>
      `https://accounts.google.com/o/oauth2/v2/auth?${qs({
        client_id: id(),
        redirect_uri: redirect,
        response_type: "code",
        scope: "https://www.googleapis.com/auth/business.manage https://www.googleapis.com/auth/userinfo.profile",
        access_type: "offline",
        prompt: "consent",
        state,
      })}`,
    exchange: async ({ code, redirect }): Promise<Account[]> => {
      const t = await call<{ access_token: string; expires_in: number; refresh_token?: string }>(
        "https://oauth2.googleapis.com/token",
        { method: "POST", body: form({ grant_type: "authorization_code", code, redirect_uri: redirect, client_id: id(), client_secret: secret() }) },
        { what: "Google Business sign-in" },
      );
      const accounts = await all<"accounts", { name: string; accountName?: string }>(
        "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
        "accounts",
        t.access_token,
        { pageSize: "20" },
        "Google Business accounts",
      );
      const out: Account[] = [];
      for (const a of accounts) {
        const locations = await all<"locations", { name: string; title?: string }>(
          `https://mybusinessbusinessinformation.googleapis.com/v1/${a.name}/locations`,
          "locations",
          t.access_token,
          { readMask: "name,title", pageSize: "100" },
          "Google Business locations",
        );
        for (const l of locations) {
          // a.name is "accounts/{a}", l.name is "locations/{l}"; the v4 localPosts parent needs both.
          out.push({
            accountId: `${a.name}/${l.name}`,
            name: l.title || a.accountName || l.name,
            accessToken: t.access_token,
            refreshToken: t.refresh_token ?? null,
            expiresAt: new Date(Date.now() + t.expires_in * 1000),
          });
        }
      }
      if (!out.length) throw new PostError("This Google account doesn't manage any Business Profile");
      return out;
    },
  },
  refresh: (s) => googleRefresh(s, id(), secret(), "Google Business"),
  revoke: (s) => googleRevoke(s, "Google Business"),
  check: (p) => (p.text.length > 1500 ? "Google Business posts are up to 1,500 characters" : p.media.some(isVideo) ? "Google Business posts take pictures only" : gbpProblem(p.settings)),
  publish: async (s, accountId, p) => {
    const problem = gbpProblem(p.settings);
    if (problem) throw new PostError(problem);
    const image = p.media.find((m) => !isVideo(m));
    // Google fetches sourceUrl when the post is created, so the 1-hour signed link is enough.
    await p.sending?.();
    const r = await call<{ name: string; searchUrl?: string }>(
      `https://mybusiness.googleapis.com/v4/${accountId}/localPosts`,
      {
        method: "POST",
        headers: { ...auth(s.accessToken), "Content-Type": "application/json" },
        body: JSON.stringify(gbpBody(p, image?.url ?? null)),
      },
      { what: "Google Business post" },
    );
    return { id: r.name, url: r.searchUrl ?? null };
  },
  unpublishable: (_s, r) => (POST_NAME.test(r.id) ? null : "Capybaroar didn't keep this post's id"),
  // PATCH /v4/{name}?updateMask=summary: the text. Every changed field must be named in the mask.
  edit: async (s, _accountId, r, p) => {
    if (!POST_NAME.test(r.id)) throw new PostError("Capybaroar didn't keep this post's id");
    if (p.text.length > 1500) throw new PostError("Google Business posts are up to 1,500 characters");
    await call(
      `https://mybusiness.googleapis.com/v4/${r.id}?${qs({ updateMask: "summary" })}`,
      { method: "PATCH", headers: { ...auth(s.accessToken), "Content-Type": "application/json" }, body: JSON.stringify({ summary: p.text }) },
      { what: "Google Business edit" },
    );
  },
  unpublish: async (s, _accountId, r) => {
    // The name keeps its slashes: it is the path.
    await call(`https://mybusiness.googleapis.com/v4/${r.id}`, { method: "DELETE", headers: auth(s.accessToken) }, { what: "Google Business delete" });
  },
};
