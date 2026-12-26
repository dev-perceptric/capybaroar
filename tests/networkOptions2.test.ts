// Network options added to match Postiz and PostEverywhere: X quotes, Communities and Premium length; Reddit flairs,
// post types and uploads; Google Business events, offers and buttons; TikTok drafts; Discord names. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { PROVIDERS } from "../src/lib/providers";
import { communityId, premiumLimit, statusId, xBody, xLinkProblem, xText } from "../src/lib/providers/x";
import { pickFlair, postIdOf, redditProblem } from "../src/lib/providers/reddit";
import { gbpBody, gbpProblem, gbpWhen } from "../src/lib/providers/gbp";
import { INBOX_NOTE, photoBody, setStatusWait, tiktokProblem } from "../src/lib/providers/tiktok";
import { nameProblem, postAs } from "../src/lib/providers/discord";
import { fieldShown, limitOf, networkOf } from "../src/lib/networks";
import { partSettings } from "../src/lib/thread";
import { PostError, type MediaFile, type Publishable, type Secret } from "../src/lib/providers/types";

// Fixture sizes and limits, named so each check reads plainly.
const SMALL_FILE = 10;
const X_LIMIT = 280;
const X_PREMIUM = 25000;
const BELOW_X = 100;
const LONG_TEXT = 1000;
const TOO_MANY_PICTURES = 21;
const CREATED = 201;
const SERVER_ERROR = 500;
const OVER_NAME = 81;
const STATUS_TRIES = 3;
const STATUS_WAIT_MS = 1;
const DEFAULT_TRIES = 60;
const DEFAULT_WAIT_MS = 5000;
const MS_PER_SECOND = 1000;
// A bake sale on 15 January 2027, 10:00 to 14:00 (and 18:30 for the date reader).
const YEAR = 2027;
const JAN = 1;
const DAY = 15;
const OPEN = 10;
const CLOSE = 14;
const EVENING = 18;
const HALF = 30;
const at = (hours: number, minutes = 0) => ({ hours, minutes, seconds: 0, nanos: 0 });
const day = { year: YEAR, month: JAN, day: DAY };

const secret: Secret = { accessToken: "tok", refreshToken: null, expiresAt: null, extra: {} };
const file = (name: string, mime: string, size = SMALL_FILE): MediaFile => ({ url: `https://cdn.example.com/${name}`, mime, size, name, bytes: async () => Buffer.alloc(size) });
const pic = file("a.jpg", "image/jpeg");
const vid = file("a.mp4", "video/mp4");

/** Runs `fn` with fetch answered by `answer`, and returns every request it made. */
async function withFetch<T>(answer: (url: string, init: RequestInit) => Response | Promise<Response>, fn: () => Promise<T>) {
  const real = globalThis.fetch;
  const calls: { url: string; init: RequestInit }[] = [];
  globalThis.fetch = (async (u: string | URL | Request, init: RequestInit = {}) => {
    calls.push({ url: String(u), init });
    return answer(String(u), init);
  }) as typeof fetch;
  try {
    return { result: await fn(), calls };
  } finally {
    globalThis.fetch = real;
  }
}

// X

test("X: a post or Community is named by its link or its id", () => {
  assert.equal(statusId("https://x.com/capy/status/1790000000000000001?s=20"), "1790000000000000001");
  assert.equal(statusId("https://twitter.com/capy/status/42"), "42");
  assert.equal(statusId("42"), "42");
  // statusId accepts only x.com or twitter.com post links: "https://x.com/a/status/42" matches, "https://example.com/capy/status/42" doesn't.
  assert.equal(statusId("https://example.com/capy/status/42"), null);
  assert.equal(communityId("https://x.com/i/communities/1500000000000000000"), "1500000000000000000");
  assert.equal(communityId("not a link"), null);
  assert.equal(xLinkProblem({ quote: "nope" }), "Paste the link of the X post to quote");
  // The reason asks for the link: "Paste the X Community's link, like ..." matches, "Paste the link of the X post to quote" doesn't.
  assert.match(xLinkProblem({ community: "nope" })!, /Community's link/);
  assert.equal(xLinkProblem({ quote: "42", community: "7" }), null);
});

test("X: a quote is the post's link at the end, and the Community goes on the first post only", () => {
  const p: Publishable = { text: "So true ", media: [], settings: { quote: "https://x.com/a/status/42", community: "https://x.com/i/communities/7" } };
  assert.equal(xText(p), "So true https://x.com/i/status/42");
  assert.equal(xText({ text: "", settings: { quote: "42" } }), "https://x.com/i/status/42");
  assert.deepEqual(xBody(p, []), { text: "So true https://x.com/i/status/42", community_id: "7" });
  assert.deepEqual(xBody({ ...p, reply: { parent: "9", root: "9" } }, []).community_id, undefined);
  assert.deepEqual(partSettings({ quote: "42", community: "7", reply_settings: "following" }), { reply_settings: "following" });
});

test("X: Premium accounts get 25,000 characters, others the network's 280", () => {
  assert.equal(premiumLimit("Premium"), X_PREMIUM);
  assert.equal(premiumLimit("PremiumPlus"), X_PREMIUM);
  assert.equal(premiumLimit("Basic"), null);
  assert.equal(premiumLimit(undefined), null);
  assert.equal(limitOf({ network: "x" }), X_LIMIT);
  assert.equal(limitOf({ network: "x", text_limit: X_PREMIUM }), X_PREMIUM);
  assert.equal(limitOf({ network: "x", text_limit: BELOW_X }), X_LIMIT);
  // The provider no longer caps at 280 itself: saving checks the channel's own limit.
  assert.equal(PROVIDERS.x.check!({ text: "a".repeat(LONG_TEXT), media: [], settings: {} }), null);
});

// Reddit

test("Reddit: link, gallery, video and labels are checked before anything is sent", () => {
  const base = { subreddit: "r/bread", title: "Rye" };
  assert.equal(redditProblem({ media: [], settings: base }), null);
  assert.equal(redditProblem({ media: [], settings: { ...base, link: "ftp://x" } }), "The Reddit link must start with https://");
  assert.equal(redditProblem({ media: [pic], settings: { ...base, link: "https://a.com" } }), "A Reddit post has a link or files, not both");
  assert.equal(redditProblem({ media: [pic, pic, pic], settings: base }), null);
  assert.equal(redditProblem({ media: Array(TOO_MANY_PICTURES).fill(pic), settings: base }), "Reddit takes up to 20 pictures");
  assert.equal(redditProblem({ media: [vid, pic], settings: base }), "Reddit takes one video on its own, or up to 20 pictures");
  assert.equal(redditProblem({ media: [vid], settings: base }), "Select a cover picture for the Reddit video");
  assert.equal(redditProblem({ media: [vid], settings: base, cover: pic }), null);
  assert.equal(redditProblem({ media: [file("a.gif", "image/gif"), pic], settings: base }), "A Reddit gallery can't hold GIFs");
});

test("Reddit: flairs match by name, and a post's id comes from its address", () => {
  const flairs = [{ id: "f1", text: "Recipe" }, { id: "f2", text: "Show  and Tell" }];
  assert.equal(pickFlair(flairs, "recipe")?.id, "f1");
  assert.equal(pickFlair(flairs, "show and tell")?.id, "f2");
  assert.equal(pickFlair(flairs, "Question"), null);
  assert.equal(postIdOf("https://www.reddit.com/r/bread/comments/abc123/rye/"), "abc123");
  assert.equal(postIdOf(null), null);
});

test("Reddit: a picture is uploaded to Reddit and the post id comes back from the user's posts when the websocket is quiet", async () => {
  const { result, calls } = await withFetch(
    (url) => {
      if (url.includes("/api/media/asset.json"))
        return Response.json({ args: { action: "//reddit-uploaded-media.s3.amazonaws.com", fields: [{ name: "key", value: "rte_images/abc" }, { name: "policy", value: "p" }] }, asset: { asset_id: "abc" } });
      if (url.startsWith("https://reddit-uploaded-media")) return new Response(null, { status: CREATED });
      if (url.includes("link_flair_v2")) return Response.json([{ id: "f1", text: "Recipe" }]);
      if (url.endsWith("/api/submit")) return Response.json({ json: { errors: [], data: { websocket_url: null } } });
      if (url.includes("/user/baker/submitted"))
        return Response.json({ data: { children: [{ data: { name: "t3_zz", title: "Rye", subreddit: "bread", permalink: "/r/bread/comments/zz/rye/", created_utc: Date.now() / MS_PER_SECOND } }] } });
      return new Response("unexpected", { status: SERVER_ERROR });
    },
    () => PROVIDERS.reddit.publish(secret, "baker", { text: "Crumb shot", media: [pic], settings: { subreddit: "bread", title: "Rye", flair: "recipe", nsfw: "yes" } }),
  );
  assert.deepEqual(result, { id: "t3_zz", url: "https://www.reddit.com/r/bread/comments/zz/rye/" });
  const submit = calls.find((c) => c.url.endsWith("/api/submit"))!;
  const body = new URLSearchParams(String(submit.init.body));
  assert.equal(body.get("kind"), "image");
  assert.equal(body.get("url"), "https://reddit-uploaded-media.s3.amazonaws.com/rte_images/abc");
  assert.equal(body.get("flair_id"), "f1");
  assert.equal(body.get("nsfw"), "true");
  assert.equal(body.get("text"), "Crumb shot");
});

test("Reddit: an unknown flair fails for good and lists the subreddit's flairs, before any upload", async () => {
  const { calls } = await withFetch(
    (url) => (url.includes("link_flair_v2") ? Response.json([{ id: "f1", text: "Recipe" }]) : new Response("no", { status: SERVER_ERROR })),
    // The error names the flairs there: "r/bread has no flair "Meme". Its flairs: Recipe" matches, "r/bread has no post flairs" doesn't.
    () => assert.rejects(PROVIDERS.reddit.publish(secret, "baker", { text: "", media: [pic], settings: { subreddit: "bread", title: "Rye", flair: "Meme" } }), (e: Error) => e instanceof PostError && /Its flairs: Recipe/.test(e.message)),
  );
  assert.ok(!calls.some((c) => c.url.includes("asset.json")));
});

test("Reddit: a link post sends the link and links to the comments page", async () => {
  const { result, calls } = await withFetch(
    () => Response.json({ json: { errors: [], data: { name: "t3_ab", url: "https://bread.example.com" } } }),
    () => PROVIDERS.reddit.publish(secret, "baker", { text: "", media: [], settings: { subreddit: "bread", title: "Rye", link: "https://bread.example.com" } }),
  );
  const body = new URLSearchParams(String(calls[0].init.body));
  assert.equal(body.get("kind"), "link");
  assert.equal(body.get("url"), "https://bread.example.com");
  assert.deepEqual(result, { id: "t3_ab", url: "https://www.reddit.com/comments/ab" });
});

// Google Business

test("Google Business: dates are read strictly", () => {
  assert.deepEqual(gbpWhen("2027-01-15 18:30"), { date: day, time: at(EVENING, HALF) });
  assert.deepEqual(gbpWhen("2027-01-15")?.time.hours, 0);
  assert.equal(gbpWhen("2027-02-30 10:00"), null);
  assert.equal(gbpWhen("15/01/2027"), null);
  assert.equal(gbpWhen("2027-01-15 24:00"), null);
});

test("Google Business: events and offers need a title and a start before the end; buttons need a link", () => {
  const ev = { post_type: "EVENT", event_title: "Bake sale", event_start: "2027-01-15 10:00", event_end: "2027-01-15 14:00" };
  assert.equal(gbpProblem(ev), null);
  assert.equal(gbpProblem({ ...ev, event_title: "" }), "An event needs a title");
  assert.equal(gbpProblem({ ...ev, post_type: "OFFER", event_end: "" }), "An offer needs a start and end, like 2027-01-15 18:00");
  assert.equal(gbpProblem({ ...ev, event_end: "2027-01-15 09:00" }), "An event must end after it starts");
  assert.equal(gbpProblem({ button: "BOOK" }), "The button needs a link that starts with https://");
  assert.equal(gbpProblem({ button: "CALL" }), null);
  assert.equal(gbpProblem({ ...ev, post_type: "OFFER", button: "BOOK" }), null);
});

test("Google Business: the body carries the event, the offer or the button", () => {
  const ev = gbpBody({ text: "Come by", settings: { post_type: "EVENT", event_title: "Bake sale", event_start: "2027-01-15 10:00", event_end: "2027-01-15 14:00", button: "LEARN_MORE", button_url: "https://a.com" } }, "https://cdn/x.jpg");
  assert.equal(ev.topicType, "EVENT");
  assert.deepEqual(ev.event, { title: "Bake sale", schedule: { startDate: day, startTime: at(OPEN), endDate: day, endTime: at(CLOSE) } });
  assert.deepEqual(ev.callToAction, { actionType: "LEARN_MORE", url: "https://a.com" });
  assert.deepEqual(ev.media, [{ mediaFormat: "PHOTO", sourceUrl: "https://cdn/x.jpg" }]);
  const offer = gbpBody({ text: "10% off", settings: { post_type: "OFFER", event_title: "Sale", event_start: "2027-01-15", event_end: "2027-01-20", coupon_code: "RYE10", button: "BOOK", button_url: "https://a.com" } }, null);
  assert.deepEqual(offer.offer, { couponCode: "RYE10" });
  assert.equal(offer.callToAction, undefined);
  assert.deepEqual(gbpBody({ text: "Hi", settings: { button: "CALL" } }, null), { languageCode: "en", summary: "Hi", topicType: "STANDARD", callToAction: { actionType: "CALL" } });
  assert.deepEqual(gbpBody({ text: "Hi", settings: {} }, null), { languageCode: "en", summary: "Hi", topicType: "STANDARD" });
});

test("fields show for one value or a list of values, falling back to the default", () => {
  const fields = networkOf("gbp").fields!;
  const title = fields.find((f) => f.key === "event_title")!;
  assert.equal(fieldShown(title, {}, fields), false);
  assert.equal(fieldShown(title, { post_type: "EVENT" }, fields), true);
  assert.equal(fieldShown(title, { post_type: "OFFER" }, fields), true);
  const tt = networkOf("tiktok").fields!;
  const privacy = tt.find((f) => f.key === "privacy")!;
  assert.equal(fieldShown(privacy, {}, tt), true);
  assert.equal(fieldShown(privacy, { mode: "inbox" }, tt), false);
});

// TikTok

test("TikTok: a draft needs no privacy, and is refused while the switch is off", () => {
  const p = { text: "x", media: [vid], settings: { mode: "inbox" } };
  const was = process.env.TIKTOK_INBOX;
  try {
    delete process.env.TIKTOK_INBOX;
    assert.equal(tiktokProblem(p), "Sending to the TikTok inbox isn't switched on yet");
    process.env.TIKTOK_INBOX = "1";
    assert.equal(tiktokProblem({ ...p, settings: { mode: "inbox", brand: "branded", privacy: "SELF_ONLY" } }), null);
  } finally {
    if (was === undefined) delete process.env.TIKTOK_INBOX;
    else process.env.TIKTOK_INBOX = was;
  }
});

test("TikTok: a photo draft goes as MEDIA_UPLOAD with only the title and caption", () => {
  const b = photoBody({ text: "Loaves", settings: { title: "Rye" } }, [{ url: "https://cdn/a.jpg" }], null, null);
  assert.deepEqual(b, { post_info: { title: "Rye", description: "Loaves" }, source_info: { source: "PULL_FROM_URL", photo_cover_index: 0, photo_images: ["https://cdn/a.jpg"] }, post_mode: "MEDIA_UPLOAD", media_type: "PHOTO" });
});

test("TikTok: a video draft uses the inbox upload and is done once it reaches the inbox", async () => {
  const was = process.env.TIKTOK_INBOX;
  process.env.TIKTOK_INBOX = "1";
  setStatusWait(STATUS_TRIES, STATUS_WAIT_MS);
  try {
    const { result, calls } = await withFetch(
      (url) => {
        if (url.includes("/inbox/video/init/")) return Response.json({ data: { publish_id: "v_inbox_file~1", upload_url: "https://upload.example.com/x" }, error: { code: "ok" } });
        if (url.startsWith("https://upload.example.com")) return new Response(null, { status: CREATED });
        if (url.includes("/status/fetch/")) return Response.json({ data: { status: "SEND_TO_USER_INBOX" }, error: { code: "ok" } });
        if (url.includes("/user/info/")) return Response.json({ data: { user: { username: "baker" } }, error: { code: "ok" } });
        return new Response("unexpected", { status: SERVER_ERROR });
      },
      () => PROVIDERS.tiktok.publish(secret, "open1", { text: "Loaves", media: [vid], settings: { mode: "inbox" } }),
    );
    assert.deepEqual(result, { id: "v_inbox_file~1", url: "https://www.tiktok.com/@baker", note: INBOX_NOTE });
    assert.ok(!calls.some((c) => c.url.includes("creator_info")));
    const init = JSON.parse(String(calls.find((c) => c.url.includes("/inbox/video/init/"))!.init.body));
    assert.equal(init.post_info, undefined);
    assert.equal(init.source_info.source, "FILE_UPLOAD");
  } finally {
    setStatusWait(DEFAULT_TRIES, DEFAULT_WAIT_MS);
    if (was === undefined) delete process.env.TIKTOK_INBOX;
    else process.env.TIKTOK_INBOX = was;
  }
});

// Discord

test("Discord: the post's name and picture win over the channel's, and Discord's name rules apply", () => {
  assert.deepEqual(postAs({ username: "Bakery Bot" }, { username: "Old", avatar_url: "https://a.com/x.png" }), { username: "Bakery Bot", avatar_url: "https://a.com/x.png" });
  assert.deepEqual(postAs({}, {}), {});
  // The reason says the name is refused: "Discord names can't contain ..." matches, "Discord names are up to 80 characters" doesn't.
  assert.match(nameProblem({ username: "My Discord Bot" })!, /can't contain/);
  assert.equal(nameProblem({ username: "x".repeat(OVER_NAME) }), "Discord names are up to 80 characters");
  assert.equal(nameProblem({ avatar_url: "http://a.com/x.png" }), "The Discord picture link must start with https://");
  assert.equal(nameProblem({ username: "Bakery", avatar_url: "https://a.com/x.png", thread_name: "Weekly" }), null);
});

test("Discord: the message carries the name, picture and forum title", async () => {
  const { calls } = await withFetch(
    () => Response.json({ id: "1", channel_id: "2", guild_id: "3" }),
    () => PROVIDERS.discord.publish({ ...secret, accessToken: "https://discord.com/api/webhooks/1/abc", extra: { username: "Channel name" } }, "1", { text: "Fresh", media: [], settings: { avatar_url: "https://a.com/x.png", thread_name: "Weekly bake" } }),
  );
  const fd = calls[0].init.body as FormData;
  assert.deepEqual(JSON.parse(String(fd.get("payload_json"))), { content: "Fresh", attachments: [], username: "Channel name", avatar_url: "https://a.com/x.png", thread_name: "Weekly bake" });
});
