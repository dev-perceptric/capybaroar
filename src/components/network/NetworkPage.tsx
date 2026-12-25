"use client";

// A post that went out, on a copy of its network's own page: the menu, the post, its buttons and the replies, laid out
// like the network does on a computer and on a phone. What's on it is real (the text, files, numbers, comments and
// time); what Capybaroar doesn't know (followers, trends, other people's posts) is left out, never made up.
import {
  ArrowBigDown, ArrowBigUp, ArrowLeft, AtSign, Bell, Bookmark, Briefcase, ChartNoAxesColumn, ChevronDown, CirclePlay, CirclePlus, Clapperboard, Compass, Ellipsis, Forward, Gamepad2, Globe, Hash, Heart, House, List, Menu, MessageCircle, MessageSquareText, Mic, Music2, Newspaper, Paperclip, Phone as PhoneIcon, Pin, Plus, Repeat2, Search, Send, Settings, Share, Share2, Smile, SquarePlay, SquarePlus, Store, ThumbsDown, ThumbsUp, Tv, Upload, UserRound, Users, Video, type LucideIcon,
} from "lucide-react";
import { NetworkLogo } from "../NetworkLogo";
import { networkOf, type NetworkId } from "@/lib/networks";
import { Cut, Decor, File, Me, Missing, Rich, SYSTEM, Shots, Slides, Talk, Write, big, brief, clock, day, handleOf, isVideo, plural, seen, since, useShape, whole, type PageProps, type Voice } from "./parts";

const Glyph = ({ id, size, color = "#000" }: { id: NetworkId; size: number; color?: string }) => (
  <span className="inline-flex [&_path]:fill-(--glyph)" style={{ "--glyph": color } as React.CSSProperties}>
    <NetworkLogo id={id} size={size} />
  </span>
);
/** X's Grok mark: a ring with a slash through it. */
const Grok = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M17.2 7.2A7 7 0 0 0 6.6 16.3M19 12a7 7 0 0 1-10.2 6.2M3 21 21 3" />
  </svg>
);
type Item = [React.ComponentType<{ size?: number }>, string];

/* ---------- X, and the networks built like it ---------- */

type Skin = { voice: Voice; accent: string; bg?: string; post: string; pill: string; title: string; nav: Item[]; font: string };
const FEED_NAV: Item[] = [[House, "Home"], [Search, "Explore"], [Bell, "Notifications"], [MessageCircle, "Messages"], [Bookmark, "Saved"], [UserRound, "Profile"], [Settings, "Settings"]];
const SKINS: Partial<Record<NetworkId, Skin>> = {
  x: {
    voice: "x", accent: "#1d9bf0", post: "Post", pill: "#0f1419", title: "Post", font: `TwitterChirp, ${SYSTEM}`,
    nav: [[House, "Home"], [Search, "Explore"], [Bell, "Notifications"], [MessageCircle, "Chat"], [PhoneIcon, "Calls"], [Grok, "Grok"], [Bookmark, "History"], [Newspaper, "Articles"], [UserRound, "Profile"], [Ellipsis, "More"]],
  },
  bluesky: {
    voice: "bluesky", accent: "#006aff", post: "New post", pill: "#006aff", title: "Post", font: `InterVariable, Inter, ${SYSTEM}`,
    nav: [[House, "Home"], [Search, "Explore"], [Bell, "Notifications"], [MessageCircle, "Chat"], [Hash, "Feeds"], [List, "Lists"], [Bookmark, "Saved"], [UserRound, "Profile"], [Settings, "Settings"]],
  },
  mastodon: {
    voice: "mastodon", accent: "#6364ff", post: "New post", pill: "#6364ff", title: "Back", font: `Roboto, ${SYSTEM}`,
    nav: [[House, "Home"], [Bell, "Notifications"], [Compass, "Explore"], [Users, "Live feeds"], [AtSign, "Private mentions"], [Bookmark, "Bookmarks"], [Heart, "Favorites"], [List, "Lists"], [Settings, "Preferences"]],
  },
  farcaster: { voice: "x", accent: "#7c65c1", post: "Cast", pill: "#7c65c1", title: "Cast", font: SYSTEM, nav: FEED_NAV },
  lens: { voice: "x", accent: "#2f7d4f", post: "Post", pill: "#111", title: "Post", font: SYSTEM, nav: FEED_NAV },
  nostr: { voice: "x", accent: "#8e30eb", post: "Post", pill: "#8e30eb", title: "Note", font: SYSTEM, nav: FEED_NAV },
  vk: { voice: "x", accent: "#0077ff", post: "Create", pill: "#0077ff", title: "Post", font: SYSTEM, nav: FEED_NAV },
};

function Timeline({ p, skin }: { p: PageProps; skin: Skin }) {
  const c = p.channel;
  const views = seen(p.n);
  const poll = (p.settings.poll ?? "").split(/\r?\n/).map((o) => o.trim()).filter(Boolean);
  const count = (n: number | null | undefined) => (n ? <span className="text-[13px]">{big(n)}</span> : null);
  const name = (
    <span className="flex min-w-0 flex-col text-[15px] leading-5">
      <span className="truncate font-bold">{c.name}</span>
      <span className="truncate text-[#536471]">@{handleOf(c)}</span>
    </span>
  );
  return (
    <div className="flex h-full justify-center overflow-y-auto bg-white text-[#0f1419]" style={{ fontFamily: skin.font }}>
      <Decor className="sticky top-0 hidden h-full w-[275px] shrink-0 flex-col items-start px-2 py-1 @4xl:flex">
        <span className="p-3">
          <NetworkLogo id={c.network} size={28} />
        </span>
        {skin.nav.map(([Icon, label]) => (
          <span key={label} className="flex items-center gap-5 px-3 py-[clamp(4px,1dvh,11px)] text-[20px] leading-6">
            <Icon size={26} />
            {label}
          </span>
        ))}
        <span className="mt-3 flex h-[52px] w-[234px] shrink-0 items-center justify-center rounded-full text-[17px] font-bold text-white" style={{ background: skin.pill }}>
          {skin.post}
        </span>
        <span className="mt-auto flex w-[250px] items-center gap-3 p-3">
          <Me c={c} size={40} />
          {name}
          <Ellipsis size={18} className="ml-auto shrink-0" />
        </span>
      </Decor>

      <main className="h-fit min-h-full w-full max-w-[600px] shrink-0 border-x border-[#eff3f4] @max-4xl:shrink @max-4xl:border-0">
        <Decor className="flex h-[53px] items-center gap-8 px-4 text-[20px] font-bold">
          <ArrowLeft size={20} />
          {skin.title}
        </Decor>
        <article className="px-4 pt-1">
          <header className="flex items-center gap-3">
            <Me c={c} size={40} />
            {name}
            <Decor className="ml-auto flex items-center gap-4 text-[#536471]">
              {c.network === "x" ? <Grok size={20} /> : null}
              <Ellipsis size={18} />
            </Decor>
          </header>
          {p.title ? <h3 className="mt-3 text-[20px] font-bold">{p.title}</h3> : null}
          {p.text ? (
            <p className="mt-3 text-[17px] leading-6 wrap-break-word whitespace-pre-wrap">
              <Rich text={p.text} color={skin.accent} />
            </p>
          ) : null}
          {p.files.length || p.gone || p.loading ? (
            <div className="mt-3 overflow-hidden rounded-2xl border border-[#cfd9de]">
              <Shots p={p} className="bg-black/3" />
            </div>
          ) : null}
          {poll.length ? (
            <ul className="mt-3 flex flex-col gap-2">
              {poll.map((o) => (
                <li key={o} className="rounded-sm bg-[#eff3f4] px-3 py-1.5 text-[15px]">
                  {o}
                </li>
              ))}
            </ul>
          ) : null}
          {p.at ? (
            <p className="mt-4 text-[15px] text-[#536471]">
              {clock(p.at)} · {day(p.at)}
              {views != null ? (
                <>
                  {" · "}
                  <span className="font-bold text-[#0f1419]">{big(views)}</span> {views === 1 ? "View" : "Views"}
                </>
              ) : null}
            </p>
          ) : null}
          <div className="mt-4 flex h-12 items-center justify-between border-t border-[#eff3f4] px-1 text-[#536471] [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
            <span aria-label={plural(p.n?.comments ?? 0, "reply", "replies")}>
              <MessageCircle size={22} /> {count(p.n?.comments)}
            </span>
            <span aria-label={plural(p.n?.shares ?? 0, "repost")}>
              <Repeat2 size={22} /> {count(p.n?.shares)}
            </span>
            <span aria-label={plural(p.n?.likes ?? 0, "like")}>
              <Heart size={22} /> {count(p.n?.likes)}
            </span>
            <span aria-label={plural(p.n?.saves ?? 0, "bookmark")}>
              <Bookmark size={22} /> {count(p.n?.saves)}
            </span>
            <span aria-hidden>
              <Upload size={22} />
            </span>
          </div>
          {c.network === "x" ? (
            <Decor className="flex h-9 items-center justify-between text-[15px] font-semibold text-[#536471]">
              <span className="flex items-center gap-1">
                Relevant <ChevronDown size={16} />
              </span>
              <span>View quotes ›</span>
            </Decor>
          ) : null}
        </article>
        <Write p={p} className="flex items-center gap-3 border-y border-[#eff3f4] px-4 py-3 text-[20px] text-[#536471]">
          <Me c={c} size={40} />
          <span className="flex-1 truncate">{c.network === "x" ? "Post your reply" : "Write your reply"}</span>
          <span className="flex h-9 items-center rounded-full px-4 text-[15px] font-bold text-white opacity-50" style={{ background: skin.pill }}>
            Reply
          </span>
        </Write>
        <div className="px-4 pb-16">
          {p.parts.map((part, i) => (
            <div key={i} className="flex gap-3 pt-3">
              <div className="flex flex-col items-center">
                <Me c={c} size={40} />
                {i < p.parts.length - 1 ? <span className="mt-1 w-0.5 flex-1 bg-[#cfd9de]" /> : null}
              </div>
              <div className="min-w-0 flex-1 pb-3 text-[15px] leading-5">
                <p className="truncate">
                  <span className="font-bold">{c.name}</span>{" "}
                  <span className="text-[#536471]">
                    @{handleOf(c)}
                    {p.at ? ` · ${brief(p.at)}` : ""}
                  </span>
                </p>
                <p className="wrap-break-word whitespace-pre-wrap">
                  <Rich text={part.text} color={skin.accent} />
                </p>
                {part.files.length ? (
                  <div className="mt-3 overflow-hidden rounded-2xl border border-[#cfd9de]">
                    <Shots p={p} files={part.files} />
                  </div>
                ) : null}
                <Decor className="mt-3 flex max-w-[425px] justify-between text-[#536471]">
                  <MessageCircle size={18} />
                  <Repeat2 size={18} />
                  <Heart size={18} />
                  <Bookmark size={18} />
                  <Upload size={18} />
                </Decor>
              </div>
            </div>
          ))}
          <Talk p={p} voice={skin.voice} color={skin.accent} />
        </div>
      </main>

      <Decor className="sticky top-0 hidden h-fit w-[350px] shrink-0 pt-1 pl-7 @6xl:block">
        <span className="flex h-11 items-center gap-2 rounded-full border border-[#cfd9de] px-4 text-[15px] text-[#536471]">
          <Search size={18} /> Search
        </span>
        {c.network === "x" ? (
          <div className="mt-4 rounded-2xl border border-[#eff3f4] p-4">
            <p className="text-[20px] font-extrabold">Relevant people</p>
            <span className="mt-3 flex items-center gap-3">
              <Me c={c} size={40} />
              {name}
            </span>
          </div>
        ) : null}
        <p className="mt-4 px-4 text-[13px] leading-5 text-[#536471]">Terms · Privacy · Cookies · Accessibility · Ads info · More</p>
      </Decor>
    </div>
  );
}

/* ---------- Threads ---------- */

function Threads({ p }: { p: PageProps }) {
  const c = p.channel;
  const views = seen(p.n);
  const row = (n?: PageProps["n"]) => (
    <span className="mt-3 flex items-center gap-6 text-[13px] text-[#424242] [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
      <span aria-label={plural(n?.likes ?? 0, "like")}>
        <Heart size={20} /> {n?.likes ? big(n.likes) : null}
      </span>
      <span aria-label={plural(n?.comments ?? 0, "reply", "replies")}>
        <MessageCircle size={20} /> {n?.comments ? big(n.comments) : null}
      </span>
      <span aria-label={plural(n?.shares ?? 0, "repost")}>
        <Repeat2 size={20} /> {n?.shares ? big(n.shares) : null}
      </span>
      <Send size={19} aria-hidden />
    </span>
  );
  return (
    <div className="relative h-full overflow-y-auto bg-[#fafafa] text-black" style={{ fontFamily: SYSTEM }}>
      <Decor className="absolute inset-y-0 left-0 hidden w-[76px] flex-col items-center py-4 @4xl:flex">
        <Glyph id="threads" size={34} />
        <span className="my-auto flex flex-col items-center gap-8 text-[#b8b8b8]">
          <House size={26} />
          <Search size={26} />
          <Plus size={28} />
          <Heart size={26} />
          <UserRound size={26} />
        </span>
        <Menu size={26} className="text-[#b8b8b8]" />
      </Decor>
      <main className="mx-auto w-full max-w-[640px]">
        <Decor className="flex h-[60px] items-center justify-center gap-3 text-[15px] font-semibold">
          Thread {views != null ? <span className="font-normal text-[#999]">{big(views)} views</span> : null}
        </Decor>
        <div className="min-h-[70dvh] rounded-t-3xl border border-[#e5e5e5] bg-white px-6 py-4 @max-4xl:rounded-none @max-4xl:border-x-0 @max-4xl:px-4">
          <article className="text-[15px] leading-[21px]">
            <header className="flex items-center gap-3">
              <Me c={c} size={36} />
              <span className="font-semibold">{handleOf(c)}</span>
              {p.at ? <span className="text-[#999]">{brief(p.at)}</span> : null}
              <Ellipsis size={18} className="ml-auto" aria-hidden />
            </header>
            <p className="mt-2 wrap-break-word whitespace-pre-wrap">
              <Rich text={p.text} color="#0064b8" />
            </p>
            {p.files.length || p.gone || p.loading ? <Shots p={p} className="mt-3 rounded-xl border border-black/10" /> : null}
            {row(p.n)}
          </article>
          {p.parts.map((part, i) => (
            <div key={i} className="mt-4 border-t border-[#e5e5e5] pt-4 text-[15px] leading-[21px]">
              <header className="flex items-center gap-3">
                <Me c={c} size={36} />
                <span className="font-semibold">{handleOf(c)}</span>
                {p.at ? <span className="text-[#999]">{brief(p.at)}</span> : null}
              </header>
              <p className="mt-2 wrap-break-word whitespace-pre-wrap">
                <Rich text={part.text} color="#0064b8" />
              </p>
              <Shots p={p} files={part.files} className="mt-3 rounded-xl border border-black/10" />
              {row()}
            </div>
          ))}
          <Write p={p} className="mt-4 flex items-center gap-3 border-y border-[#e5e5e5] py-3 text-[15px] text-[#999]">
            <Me c={c} size={28} /> Reply to {handleOf(c)}...
          </Write>
          <Talk p={p} voice="threads" color="#0064b8" />
        </div>
      </main>
    </div>
  );
}

/* ---------- YouTube ---------- */

const YT = `Roboto, Arial, ${SYSTEM}`;
const ytId = (url: string | null) => /(?:[?&]v=|youtu\.be\/|\/shorts\/)([\w-]{6,})/.exec(url ?? "")?.[1] ?? null;

function YouTubeBar({ p }: { p: PageProps }) {
  return (
    <Decor className="flex h-14 shrink-0 items-center gap-4 bg-white px-4 text-[#0f0f0f]">
      <Menu size={22} className="@max-4xl:hidden" />
      <span className="flex items-center gap-1 text-[19px] font-bold tracking-[-0.07em]">
        <NetworkLogo id="youtube" size={30} /> YouTube
      </span>
      <span className="mx-auto hidden w-full max-w-[600px] items-center gap-3 @4xl:flex">
        <span className="flex h-10 flex-1 overflow-hidden rounded-full border border-[#ccc]">
          <span className="flex flex-1 items-center pl-4 text-[16px] text-[#888]">Search</span>
          <span className="flex w-16 items-center justify-center border-l border-[#d3d3d3] bg-[#f8f8f8]">
            <Search size={20} />
          </span>
        </span>
        <span className="flex size-10 items-center justify-center rounded-full bg-[#f2f2f2]">
          <Mic size={18} />
        </span>
      </span>
      <span className="flex items-center gap-4 @max-4xl:ml-auto">
        <span className="hidden h-9 items-center gap-1.5 rounded-full bg-[#f2f2f2] px-4 text-[14px] font-medium @4xl:flex">
          <Plus size={20} /> Create
        </span>
        <Search size={22} className="@4xl:hidden" />
        <Bell size={22} />
        <Me c={p.channel} size={32} />
      </span>
    </Decor>
  );
}

function YouTube({ p }: { p: PageProps }) {
  const shape = useShape(p.files[0]);
  // The API doesn't say what became a Short; YouTube makes one of any upright or square video up to 3 minutes.
  if (shape && shape.ratio <= 1 && shape.secs <= 180) return <Upright p={p} />;
  const id = ytId(p.url);
  const views = seen(p.n);
  const pill = "flex h-9 items-center gap-2 rounded-full bg-[#f2f2f2] px-4 text-[14px] font-medium";
  const own = "flex h-9 items-center rounded-full bg-[#0f0f0f] px-4 text-[14px] font-medium text-white transition-transform active:scale-[0.97]";
  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white text-[#0f0f0f]" style={{ fontFamily: YT }}>
      <YouTubeBar p={p} />
      <div className="mx-auto grid w-full max-w-[1500px] gap-6 pb-10 @4xl:grid-cols-[minmax(0,1fr)_380px] @4xl:px-6 @4xl:pt-3">
        <main className="min-w-0">
          <div className="flex aspect-video w-full items-center justify-center overflow-hidden bg-black @4xl:rounded-xl">{p.files[0] ? <File f={p.files[0]} cover={p.cover} className="size-full" /> : <Missing loading={p.loading} dark />}</div>
          <div className="@max-4xl:px-3">
            <h3 className="mt-3 text-[20px] leading-7 font-bold wrap-break-word">{p.title}</h3>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Me c={p.channel} size={40} />
              <span className="truncate text-[16px] font-medium">{p.channel.name}</span>
              {id ? (
                <span className="flex gap-2 @4xl:ml-3">
                  <a href={`https://studio.youtube.com/video/${id}/analytics`} target="_blank" rel="noreferrer" className={own}>
                    Analytics
                  </a>
                  <a href={`https://studio.youtube.com/video/${id}/edit`} target="_blank" rel="noreferrer" className={own}>
                    Edit video
                  </a>
                </span>
              ) : null}
              <span className="ml-auto flex gap-2 @max-4xl:ml-0">
                <span className={`${pill} !gap-0 !px-0`} aria-label={plural(p.n?.likes ?? 0, "like")}>
                  <span className="flex items-center gap-2 border-r border-black/15 pr-3 pl-4">
                    <ThumbsUp size={19} /> {p.n?.likes ? big(p.n.likes) : null}
                  </span>
                  <span className="pr-4 pl-3">
                    <ThumbsDown size={19} />
                  </span>
                </span>
                <Decor className="flex gap-2">
                  <span className={pill}>
                    <Forward size={19} /> Share
                  </span>
                  <span className={`${pill} !px-2`}>
                    <Ellipsis size={20} />
                  </span>
                </Decor>
              </span>
            </div>
            <div className="mt-3 rounded-xl bg-[#f2f2f2] p-3 text-[14px] leading-5">
              <p className="font-medium">
                {[views != null ? plural(views, "view") : null, p.at ? day(p.at) : null].filter(Boolean).join("  ")}
                {p.settings.privacy && p.settings.privacy !== "public" ? <span className="ml-2 font-normal text-[#606060] capitalize">{p.settings.privacy}</span> : null}
              </p>
              <Cut text={p.text} lines={3} more="...more" color="#065fd4" times moreClass="font-medium" />
            </div>
          </div>
        </main>
        <section className="flex min-w-0 flex-col @max-4xl:px-3 @4xl:max-h-[calc(100dvh-150px)] @4xl:rounded-xl @4xl:border @4xl:border-[#e5e5e5]">
          <header className="flex items-center gap-2 py-3 text-[18px] font-bold @4xl:border-b @4xl:border-[#e5e5e5] @4xl:px-4">
            Comments {p.n?.comments ? <span className="text-[14px] font-normal text-[#606060]">{whole(p.n.comments)}</span> : null}
          </header>
          <div className="min-h-0 flex-1 @4xl:overflow-y-auto @4xl:px-4 @4xl:py-2">
            <Talk p={p} voice="youtube" color="#065fd4" />
            {p.comments.length || p.n?.comments ? null : <p className="py-10 text-center text-[14px] text-[#606060]">No comments yet</p>}
          </div>
          <Write p={p} className="flex items-center gap-3 py-3 text-[14px] text-[#606060] @4xl:border-t @4xl:border-[#e5e5e5] @4xl:px-4">
            <Me c={p.channel} size={28} />
            <span className="flex-1 border-b border-[#ccc] pb-1">Add a comment...</span>
          </Write>
        </section>
      </div>
    </div>
  );
}

/* ---------- TikTok, Shorts and Facebook reels ---------- */

const UPRIGHT: Partial<Record<NetworkId, { nav: Item[]; voice: Voice; color: string; font: string }>> = {
  tiktok: {
    voice: "tiktok", color: "#fe2c55", font: `TikTokFont, ${SYSTEM}`,
    nav: [[Search, "Search"], [House, "For You"], [Compass, "Explore"], [Users, "Following"], [UserRound, "Friends"], [Tv, "LIVE"], [Send, "Messages"], [Bell, "Activity"], [SquarePlus, "Upload"], [UserRound, "Profile"], [Ellipsis, "More"]],
  },
  youtube: { voice: "youtube", color: "#065fd4", font: YT, nav: [[House, "Home"], [Clapperboard, "Shorts"], [SquarePlay, "Subscriptions"], [UserRound, "You"]] },
  facebook: { voice: "facebook", color: "#0866ff", font: SYSTEM, nav: [[House, "Home"], [Video, "Reels"], [Bookmark, "Saved"], [UserRound, "Profile"]] },
};

/** One upright video filling the height, its buttons down the side, and the comments beside it. */
function Upright({ p }: { p: PageProps }) {
  const c = p.channel;
  const skin = UPRIGHT[c.network] ?? UPRIGHT.tiktok!;
  const yt = c.network === "youtube";
  const rail: [LucideIcon, number | null | undefined, string][] = yt
    ? [[ThumbsUp, p.n?.likes, "Like"], [ThumbsDown, null, "Dislike"], [MessageSquareText, p.n?.comments, "Comments"], [Forward, null, "Share"]]
    : [[Heart, p.n?.likes, "Likes"], [MessageCircle, p.n?.comments, "Comments"], [Bookmark, p.n?.saves, "Saved"], [Forward, p.n?.shares, "Shares"]];
  return (
    <div className="flex h-full flex-col bg-white text-black" style={{ fontFamily: skin.font }}>
      {yt ? <YouTubeBar p={p} /> : null}
      <div className="flex min-h-0 flex-1 @max-4xl:flex-col @max-4xl:overflow-y-auto">
        <Decor className="hidden w-[210px] shrink-0 flex-col gap-1 px-3 py-4 text-[16px] font-semibold @4xl:flex">
          {yt ? null : (
            <span className="flex items-center gap-2 px-2 pb-4 text-[22px] font-bold tracking-[-0.04em]">
              <NetworkLogo id={c.network} size={28} /> {networkOf(c.network).name}
            </span>
          )}
          {skin.nav.map(([Icon, label], i) => (
            <span key={label} className="flex h-10 items-center gap-3 rounded-lg px-2" style={i === 1 ? { color: yt ? undefined : skin.color, background: yt ? "#f2f2f2" : undefined } : undefined}>
              <Icon size={24} /> {label}
            </span>
          ))}
        </Decor>
        <main className="flex min-h-0 min-w-0 flex-1 items-end @max-4xl:min-h-fit @max-4xl:flex-none justify-center gap-4 @4xl:p-4">
          <div className="relative flex aspect-[9/16] overflow-hidden bg-black @max-4xl:max-h-[72dvh] @max-4xl:w-full @4xl:h-full @4xl:rounded-2xl">
            {p.files[0] ? <File f={p.files[0]} cover={p.cover} fit={isVideo(p.files[0]) ? "object-contain" : "object-cover"} className="size-full" /> : <Missing loading={p.loading} dark />}
          </div>
          <div className="hidden flex-col items-center gap-4 pb-4 text-[12px] font-semibold text-black/75 @4xl:flex">
            {yt ? null : <Me c={c} size={48} />}
            {rail.map(([Icon, n, label]) => (
              <span key={label} className="flex flex-col items-center gap-1.5" aria-label={n != null ? `${label}: ${n}` : label}>
                <span className="flex size-12 items-center justify-center rounded-full bg-[#f1f1f2] text-black">
                  <Icon size={22} fill={yt ? "none" : "currentColor"} />
                </span>
                {n ? big(n) : yt || label === "Share" ? label : 0}
              </span>
            ))}
          </div>
        </main>
        <aside className="flex shrink-0 flex-col @4xl:w-[400px] @4xl:border-l @4xl:border-black/10">
          <div className="border-b border-black/10 p-4">
            <span className="flex items-center gap-3">
              <Me c={c} size={40} />
              <span className="flex min-w-0 flex-col leading-5">
                <span className="truncate text-[16px] font-bold">{yt ? `@${handleOf(c)}` : handleOf(c)}</span>
                <span className="truncate text-[14px] text-black/60">
                  {c.name}
                  {p.at ? ` · ${since(p.at)}` : ""}
                </span>
              </span>
            </span>
            {p.title ? <p className="mt-3 text-[15px] font-semibold">{p.title}</p> : null}
            <Cut text={p.text} lines={4} more="more" color={skin.color} className="mt-3 text-[15px] leading-5" moreClass="font-semibold" />
            {c.network === "tiktok" && p.files[0] && isVideo(p.files[0]) ? (
              <p className="mt-2 flex items-center gap-1.5 text-[14px]">
                <Music2 size={14} /> original sound - {c.name}
              </p>
            ) : null}
            {seen(p.n) != null ? <p className="mt-2 text-[13px] text-black/50">{plural(seen(p.n)!, "view")}</p> : null}
          </div>
          <p className="px-4 pt-3 text-[15px] font-semibold">Comments{p.n?.comments ? ` (${whole(p.n.comments)})` : ""}</p>
          <div className="min-h-0 flex-1 px-4 py-1 @4xl:overflow-y-auto">
            <Talk p={p} voice={skin.voice} color={skin.color} />
            {p.comments.length || p.n?.comments ? null : <p className="py-10 text-center text-[14px] text-black/50">No comments yet</p>}
          </div>
          <Write p={p} className="m-3 flex items-center justify-between rounded-full bg-[#f1f1f2] px-4 py-2.5 text-[14px] text-black/50">
            Add comment... <Smile size={20} />
          </Write>
        </aside>
      </div>
    </div>
  );
}

/* ---------- Instagram ---------- */

function Instagram({ p }: { p: PageProps }) {
  const c = p.channel;
  const nav = [House, Clapperboard, Send, Search, Compass, Heart, SquarePlus];
  const likes = p.n?.likes ?? 0;
  const ring = (size: number) => (
    <span className="shrink-0 rounded-full bg-[conic-gradient(#f9ce34,#ee2a7b,#6228d7,#f9ce34)] p-[2px]">
      <span className="block rounded-full bg-white p-[2px]">
        <Me c={c} size={size} />
      </span>
    </span>
  );
  return (
    <div className="flex h-full bg-white text-[14px] leading-[18px] text-black @max-4xl:flex-col @max-4xl:overflow-y-auto" style={{ fontFamily: SYSTEM }}>
      <Decor className="hidden w-[72px] shrink-0 flex-col items-center border-r border-[#dbdbdb] py-6 @4xl:flex">
        <Glyph id="instagram" size={24} />
        <span className="my-auto flex flex-col items-center gap-7">
          {nav.map((Icon, i) => (
            <Icon key={i} size={25} />
          ))}
          <Me c={c} size={26} />
        </span>
        <Menu size={25} />
      </Decor>
      <header className="flex items-center gap-3 px-3 py-2.5 @4xl:hidden">
        {ring(30)} <span className="font-semibold">{handleOf(c)}</span> <Ellipsis size={20} className="ml-auto" aria-hidden />
      </header>
      <Slides p={p} className="min-w-0 @max-4xl:shrink-0 @4xl:flex-1" />
      <section className="flex shrink-0 flex-col @4xl:w-[440px]">
        <header className="flex items-center gap-3 border-b border-[#efefef] p-4 @max-4xl:hidden">
          {ring(32)} <span className="font-semibold">{handleOf(c)}</span> <Ellipsis size={22} className="ml-auto" aria-hidden />
        </header>
        <div className="flex min-h-0 flex-1 flex-col px-4 py-3 @max-4xl:order-2 @4xl:overflow-y-auto">
          {p.text ? (
            <div className="flex gap-3 pb-3">
              <span className="@max-4xl:hidden">
                <Me c={c} size={32} />
              </span>
              <div className="min-w-0">
                <p className="wrap-break-word whitespace-pre-wrap">
                  <span className="font-semibold">{handleOf(c)}</span> <Rich text={p.text} color="#00376b" />
                </p>
                {p.at ? <p className="mt-2 text-[12px] text-[#737373]">{brief(p.at)}</p> : null}
              </div>
            </div>
          ) : null}
          <Talk p={p} voice="instagram" color="#0095f6" />
          {p.comments.length || p.n?.comments || p.loading ? null : (
            <div className="m-auto py-8 text-center">
              <p className="text-[24px] leading-8 font-bold">No comments yet.</p>
              <p className="mt-1">Start the conversation.</p>
            </div>
          )}
        </div>
        <div className="border-[#efefef] px-4 pt-3 pb-3 @max-4xl:order-1 @4xl:border-t">
          <Decor className="flex items-center gap-4">
            <Heart size={25} />
            <MessageCircle size={25} />
            <Repeat2 size={25} />
            <Send size={24} />
            <Bookmark size={25} className="ml-auto" />
          </Decor>
          <p className="mt-3 font-semibold">{likes ? plural(likes, "like") : "Be the first to like this"}</p>
          {p.at ? <p className="mt-1 text-[12px] text-[#737373]">{since(p.at)}</p> : null}
        </div>
        <Write p={p} className="flex items-center gap-3 border-t border-[#efefef] px-4 py-3.5 text-[#737373] @max-4xl:order-3">
          <Smile size={24} className="text-black" /> <span className="flex-1">Add a comment...</span> <span className="font-semibold text-[#0095f6] opacity-40">Post</span>
        </Write>
      </section>
    </div>
  );
}

/** An Instagram or Facebook story: dark, one upright picture or video with its bar on top. */
function Story({ p }: { p: PageProps }) {
  return (
    <div className="flex h-full items-center justify-center bg-[#1a1a1a] p-4 text-white" style={{ fontFamily: SYSTEM }}>
      <Decor className="absolute top-20 left-8 hidden text-[22px] font-semibold @4xl:block">{networkOf(p.channel.network).name}</Decor>
      <div className="relative flex aspect-[9/16] h-full max-w-full overflow-hidden rounded-xl bg-black">
        {p.files[0] ? <File f={p.files[0]} cover={p.cover} className="size-full" /> : <Missing loading={p.loading} dark />}
        <div className="pointer-events-none absolute inset-x-3 top-3">
          <span className="block h-0.5 rounded bg-white/90" />
          <span className="mt-3 flex items-center gap-2 text-[14px] font-semibold">
            <Me c={p.channel} size={32} /> {handleOf(p.channel)} {p.at ? <span className="font-normal opacity-70">{brief(p.at)}</span> : null}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Facebook ---------- */

function Facebook({ p }: { p: PageProps }) {
  const c = p.channel;
  const { likes, comments, shares } = p.n ?? {};
  const media = p.files.length > 0 || p.gone || p.loading;
  const round = "flex size-10 items-center justify-center rounded-full bg-[#e2e5e9]";
  const post = (
    <>
      <div className="p-4 pb-0">
        <header className="flex items-center gap-2">
          <Me c={c} size={40} />
          <span className="min-w-0 flex-1 leading-5">
            <span className="block truncate text-[15px] font-semibold">{c.name}</span>
            <span className="flex items-center gap-1 text-[13px] text-[#65686c]">
              {p.at ? `${day(p.at, "long").replace(/, \d{4}$/, "")} at ${clock(p.at)}` : ""} · <Globe size={12} />
            </span>
          </span>
          <Ellipsis size={20} className="text-[#65686c]" aria-hidden />
        </header>
        <Cut text={p.text} lines={media ? 8 : 14} more="See more" color="#0064d1" className={`pt-3 ${!media && p.text.length < 85 && !p.text.includes("\n") ? "text-[24px] leading-7" : "text-[15px] leading-5"}`} moreClass="font-semibold" />
        <div className="flex h-11 items-center gap-1.5 text-[15px] text-[#65686c]">
          {likes ? (
            <span className="flex items-center gap-1.5" aria-label={plural(likes, "like")}>
              <span className="flex size-[18px] items-center justify-center rounded-full bg-[#0866ff] text-white">
                <ThumbsUp size={10} fill="currentColor" />
              </span>
              {big(likes)}
            </span>
          ) : null}
          <span className="ml-auto flex gap-3">
            {comments ? <span>{plural(comments, "comment")}</span> : null}
            {shares ? <span>{plural(shares, "share")}</span> : null}
          </span>
        </div>
        <Decor className="flex justify-around border-y border-[#ced0d4] py-1 text-[15px] font-semibold text-[#65686c] [&>span]:flex [&>span]:h-9 [&>span]:items-center [&>span]:gap-2">
          <span>
            <ThumbsUp size={19} /> Like
          </span>
          <span>
            <MessageCircle size={19} /> Comment
          </span>
          <span>
            <Forward size={19} /> Share
          </span>
        </Decor>
      </div>
      <div className="min-h-0 flex-1 px-4 py-2 @4xl:overflow-y-auto">
        <Talk p={p} voice="facebook" color="#0866ff" />
      </div>
      <Write p={p} className="flex items-center gap-2 px-4 pt-1 pb-4">
        <Me c={c} size={32} /> <span className="flex h-9 flex-1 items-center rounded-full bg-[#f0f2f5] px-3 text-[15px] text-[#65686c]">Write a comment...</span>
      </Write>
    </>
  );
  return (
    <div className="flex h-full flex-col bg-[#f2f4f7] text-[#080809]" style={{ fontFamily: SYSTEM }}>
      <Decor className="flex h-14 shrink-0 items-center gap-2 bg-white px-4 shadow-[0_1px_2px_rgba(0,0,0,.1)]">
        <NetworkLogo id="facebook" size={40} />
        <span className="hidden h-10 w-60 items-center gap-2 rounded-full bg-[#f0f2f5] px-3 text-[15px] text-[#65686c] @4xl:flex">
          <Search size={16} /> Search Facebook
        </span>
        <span className="mx-auto hidden h-full items-center gap-16 text-[#65686c] @4xl:flex">
          <span className="flex h-full items-center border-b-[3px] border-[#0866ff] px-4 text-[#0866ff]">
            <House size={26} />
          </span>
          <Video size={26} />
          <Store size={26} />
          <Users size={26} />
          <Gamepad2 size={26} />
        </span>
        <span className="flex items-center gap-2 @max-4xl:ml-auto">
          <span className={round}>
            <Menu size={20} />
          </span>
          <span className={round}>
            <MessageCircle size={20} />
          </span>
          <span className={round}>
            <Bell size={20} />
          </span>
          <Me c={c} size={40} />
        </span>
      </Decor>
      {media ? (
        <div className="flex min-h-0 flex-1 @max-4xl:flex-col @max-4xl:overflow-y-auto">
          <Slides p={p} blur className="min-w-0 @max-4xl:shrink-0 @4xl:flex-1" />
          <section className="flex shrink-0 flex-col bg-white @4xl:w-[380px]">{post}</section>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto @4xl:py-6">
          <section className="mx-auto flex w-full max-w-[680px] flex-col bg-white @4xl:rounded-lg @4xl:shadow-[0_1px_2px_rgba(0,0,0,.2)]">{post}</section>
        </div>
      )}
    </div>
  );
}

/* ---------- LinkedIn ---------- */

function LinkedIn({ p }: { p: PageProps }) {
  const c = p.channel;
  const { likes, comments, shares } = p.n ?? {};
  const views = seen(p.n);
  const card = "overflow-hidden bg-white @4xl:rounded-lg @4xl:border @4xl:border-[#dfdeda]";
  const nav: Item[] = [[House, "Home"], [Users, "My Network"], [Briefcase, "Jobs"], [MessageSquareText, "Messaging"], [Bell, "Notifications"]];
  return (
    <div className="h-full overflow-y-auto bg-[#f4f2ee] text-black/90" style={{ fontFamily: SYSTEM }}>
      <Decor className="sticky top-0 z-20 block border-b border-[#e0dfdc] bg-white">
        <span className="mx-auto flex h-[52px] max-w-[1128px] items-center gap-2 px-4 @4xl:px-0">
          <NetworkLogo id="linkedin" size={34} />
          <span className="flex h-[34px] w-[280px] items-center gap-2 rounded-full border border-[#8c8c8c] px-3 text-[14px] text-black/60 @max-4xl:flex-1">
            <Search size={16} /> Search
          </span>
          <span className="ml-auto hidden h-full items-center @4xl:flex">
            {nav.map(([Icon, label], i) => (
              <span key={label} className={`flex h-full w-20 flex-col items-center justify-center text-[12px] ${i ? "text-black/60" : "border-b-2 border-black"}`}>
                <Icon size={22} /> {label}
              </span>
            ))}
            <span className="flex w-20 flex-col items-center text-[12px] text-black/60">
              <Me c={c} size={24} />
              Me ▾
            </span>
          </span>
        </span>
      </Decor>
      <div className="mx-auto grid max-w-[1128px] items-start gap-6 @4xl:grid-cols-[225px_minmax(0,1fr)] @4xl:py-6 @6xl:grid-cols-[225px_minmax(0,555px)_300px]">
        <Decor className={`${card} sticky top-[77px] hidden @4xl:block`}>
          <span className="block h-14 bg-[#a0b4b7]" />
          <span className="-mt-9 flex flex-col px-3 pb-4">
            <span className="w-fit rounded-full border-2 border-white">
              <Me c={c} size={72} />
            </span>
            <span className="mt-3 text-[18px] leading-6 font-semibold">{c.name}</span>
          </span>
          <span className="flex items-center gap-2 border-t border-[#e8e8e8] px-3 py-3 text-[12px] font-semibold">
            <Bookmark size={15} /> Saved items
          </span>
        </Decor>
        <article className={card}>
          <header className="flex gap-2 px-4 pt-3">
            <Me c={c} size={48} />
            <span className="min-w-0 flex-1 text-[12px] leading-4 text-black/60">
              <span className="block truncate text-[14px] leading-5 font-semibold text-black/90">{c.name}</span>
              {p.at ? (
                <span className="flex items-center gap-1">
                  {brief(p.at)} · <Globe size={12} />
                </span>
              ) : null}
            </span>
            <Ellipsis size={22} className="text-black/60" aria-hidden />
          </header>
          <Cut text={p.text} lines={8} more="…more" color="#0a66c2" className="px-4 py-3 text-[14px] leading-5" moreClass="text-black/60" />
          <Shots p={p} />
          {likes || comments || shares ? (
            <p className="flex items-center gap-1.5 px-4 py-2 text-[12px] text-black/60">
              {likes ? (
                <>
                  <span className="flex size-4 items-center justify-center rounded-full bg-[#378fe9] text-white">
                    <ThumbsUp size={9} fill="currentColor" />
                  </span>
                  {whole(likes)}
                </>
              ) : null}
              <span className="ml-auto">{[comments ? plural(comments, "comment") : null, shares ? plural(shares, "repost") : null].filter(Boolean).join(" · ")}</span>
            </p>
          ) : null}
          <Decor className="mx-4 flex justify-around border-t border-[#e8e8e8] py-1 text-[14px] font-semibold text-black/60 [&>span]:flex [&>span]:h-11 [&>span]:items-center [&>span]:gap-1.5">
            <span>
              <ThumbsUp size={19} /> Like
            </span>
            <span>
              <MessageSquareText size={19} /> Comment
            </span>
            <span>
              <Repeat2 size={19} /> Repost
            </span>
            <span>
              <Send size={18} /> Send
            </span>
          </Decor>
          {views != null ? (
            <p className="mx-4 flex items-center gap-2 border-t border-[#e8e8e8] py-2.5 text-[12px] font-semibold text-black/60">
              <ChartNoAxesColumn size={16} /> {plural(views, "impression")}
            </p>
          ) : null}
          <Write p={p} className="flex items-center gap-2 px-4 py-2">
            <Me c={c} size={32} />
            <span className="flex h-10 flex-1 items-center rounded-full border border-[#8c8c8c] px-4 text-[14px] text-black/60">Add a comment…</span>
          </Write>
          <div className="px-4 pb-3">
            <Talk p={p} voice="linkedin" color="#0a66c2" />
          </div>
        </article>
        <Decor className="sticky top-[77px] hidden text-center text-[12px] leading-6 text-black/60 @6xl:block">
          About &nbsp; Accessibility &nbsp; Help Center
          <br />
          Privacy & Terms &nbsp; Ad Choices &nbsp; Advertising
          <br />
          <span className="font-semibold text-[#0a66c2]">LinkedIn</span> Corporation
        </Decor>
      </div>
    </div>
  );
}

/* ---------- Reddit and Pinterest ---------- */

function Reddit({ p }: { p: PageProps }) {
  const sub = (p.settings.subreddit ?? "").replace(/^\/?r\//, "");
  const pill = "flex h-8 items-center gap-1.5 rounded-full bg-[#e5ebee] px-3 text-[12px] font-semibold";
  const nav: Item[] = [[House, "Home"], [CirclePlay, "Popular"], [Search, "Explore"], [ChartNoAxesColumn, "All"]];
  return (
    <div className="flex h-full flex-col bg-white text-[#0f1a1c]" style={{ fontFamily: SYSTEM }}>
      <Decor className="flex h-14 shrink-0 items-center gap-3 border-b border-[#e5ebee] px-4">
        <NetworkLogo id="reddit" size={32} />
        <span className="text-[22px] font-extrabold tracking-[-0.05em] text-[#ff4500]">reddit</span>
        <span className="mx-auto hidden h-10 w-full max-w-[560px] items-center gap-2 rounded-full bg-[#e5ebee] px-4 text-[14px] text-[#5c6c74] @4xl:flex">
          <Search size={18} /> {sub ? `r/${sub}` : "Search Reddit"}
        </span>
        <span className="ml-auto flex items-center gap-4 @4xl:ml-0">
          <MessageCircle size={20} />
          <Plus size={22} />
          <Bell size={20} />
          <Me c={p.channel} size={32} />
        </span>
      </Decor>
      <div className="flex min-h-0 flex-1">
        <Decor className="hidden w-[250px] shrink-0 flex-col gap-1 border-r border-[#e5ebee] p-4 text-[14px] @4xl:flex">
          {nav.map(([Icon, label]) => (
            <span key={label} className="flex h-10 items-center gap-3 px-3">
              <Icon size={20} /> {label}
            </span>
          ))}
        </Decor>
        <main className="min-w-0 flex-1 overflow-y-auto px-4 py-5">
          <article className="mx-auto w-full max-w-[760px]">
            <header className="flex items-center gap-2 text-[12px]">
              <Glyph id="reddit" size={32} color="#ff4500" />
              <span className="leading-4">
                <span className="font-bold">{sub ? `r/${sub}` : "Reddit"}</span>
                {p.at ? <span className="text-[#5c6c74]"> · {since(p.at)}</span> : null}
                <span className="block">{handleOf(p.channel)}</span>
              </span>
              <Ellipsis size={18} className="ml-auto" aria-hidden />
            </header>
            <h3 className="mt-3 text-[24px] leading-7 font-bold wrap-break-word">{p.title}</h3>
            {p.settings.flair ? <span className="mt-2 inline-block rounded-full bg-[#e5ebee] px-2 py-0.5 text-[12px] font-semibold">{p.settings.flair}</span> : null}
            <Shots p={p} className="mt-3 rounded-2xl bg-black/5" />
            {p.text ? (
              <p className="mt-3 text-[14px] leading-5 wrap-break-word whitespace-pre-wrap">
                <Rich text={p.text} color="#115bca" />
              </p>
            ) : null}
            <div className="mt-4 flex gap-2">
              <span className={pill} aria-label={plural(p.n?.likes ?? 0, "upvote")}>
                <ArrowBigUp size={18} /> {big(p.n?.likes)} <ArrowBigDown size={18} />
              </span>
              <span className={pill} aria-label={plural(p.n?.comments ?? 0, "comment")}>
                <MessageCircle size={16} /> {big(p.n?.comments)}
              </span>
              <span className={pill} aria-hidden>
                <Share size={16} /> Share
              </span>
            </div>
            <Write p={p} className="mt-4 flex h-11 items-center rounded-full border border-[#b7cad4] px-4 text-[14px] text-[#5c6c74]">
              Join the conversation
            </Write>
            <Talk p={p} voice="plain" color="#115bca" />
          </article>
        </main>
      </div>
    </div>
  );
}

function Pinterest({ p }: { p: PageProps }) {
  return (
    <div className="flex h-full bg-white text-[#111]" style={{ fontFamily: SYSTEM }}>
      <Decor className="hidden w-[72px] shrink-0 flex-col items-center gap-9 border-r border-[#e9e9e9] py-6 @4xl:flex">
        <NetworkLogo id="pinterest" size={26} />
        <House size={24} />
        <Compass size={24} />
        <Pin size={24} />
        <Plus size={26} />
        <Bell size={24} />
        <MessageCircle size={24} />
      </Decor>
      <div className="flex min-w-0 flex-1 flex-col">
        <Decor className="flex items-center gap-4 px-4 py-4">
          <span className="flex h-12 flex-1 items-center gap-2 rounded-2xl bg-[#f1f1f1] px-4 text-[16px] text-[#767676]">
            <Search size={18} /> Search
          </span>
          <Me c={p.channel} size={32} />
        </Decor>
        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
          <article className="mx-auto grid max-w-[1016px] overflow-hidden rounded-[32px] shadow-[0_1px_20px_rgba(0,0,0,.1)] @4xl:grid-cols-2">
            <div className="bg-[#f1f1f1]">
              <Shots p={p} className="max-h-none" />
            </div>
            <div className="flex flex-col gap-4 p-8 @max-4xl:p-5">
              <Decor className="flex items-center gap-5">
                <Heart size={22} />
                <MessageCircle size={22} />
                <Upload size={22} />
                <Ellipsis size={22} />
                <span className="ml-auto rounded-2xl bg-[#e60023] px-4 py-3 text-[16px] font-semibold text-white">Save</span>
              </Decor>
              {p.title ? <h3 className="text-[28px] leading-9 font-semibold wrap-break-word">{p.title}</h3> : null}
              <Cut text={p.text} lines={8} more="More" color="#0074e8" className="text-[16px] leading-6" moreClass="font-semibold" />
              <span className="flex items-center gap-3">
                <Me c={p.channel} size={48} /> <span className="font-semibold">{p.channel.name}</span>
              </span>
              <p className="text-[16px] font-semibold">{p.n?.comments ? plural(p.n.comments, "Comment") : "No comments yet"}</p>
              <Write p={p} className="mt-auto flex h-12 items-center rounded-full bg-[#f1f1f1] px-4 text-[16px] text-[#767676]">
                Add a comment
              </Write>
            </div>
          </article>
        </main>
      </div>
    </div>
  );
}

/* ---------- Chat apps ---------- */

const CHATS: Partial<Record<NetworkId, { side: string; sideText: string; bg: string; bubble?: string; top: string; accent: string }>> = {
  telegram: { side: "#ffffff", sideText: "#000", bg: "#c3d6a9", bubble: "#ffffff", top: "#ffffff", accent: "#3390ec" },
  line: { side: "#ffffff", sideText: "#111", bg: "#8cabd8", bubble: "#ffffff", top: "#ffffff", accent: "#06c755" },
  discord: { side: "#f2f3f5", sideText: "#313338", bg: "#ffffff", top: "#ffffff", accent: "#5865f2" },
  slack: { side: "#4a154b", sideText: "#ffffff", bg: "#ffffff", top: "#ffffff", accent: "#1264a3" },
};

function Chat({ p }: { p: PageProps }) {
  const c = p.channel;
  const s = CHATS[c.network]!;
  const who = p.settings.username || c.name;
  const body = (
    <>
      {p.title ? <p className={`font-semibold ${s.bubble ? "px-3 py-2" : ""}`}>{p.title}</p> : null}
      {p.files.length || p.gone || p.loading ? <Shots p={p} className={`max-w-[480px] ${s.bubble ? "" : "my-1 rounded-lg"}`} /> : null}
      {p.text ? (
        <p className={`text-[15px] leading-[21px] wrap-break-word whitespace-pre-wrap ${s.bubble ? "px-3 pt-2" : ""}`}>
          <Rich text={p.text} color={s.accent} />
        </p>
      ) : null}
    </>
  );
  return (
    <div className="flex h-full text-[#1d1c1d]" style={{ fontFamily: SYSTEM }}>
      <Decor className="hidden w-[280px] shrink-0 flex-col gap-1 border-r border-black/10 p-3 @4xl:flex">
        <span className="-m-3 mb-0 flex h-14 items-center gap-2 px-4 text-[17px] font-bold" style={{ background: s.side, color: s.sideText }}>
          {c.network === "slack" ? <Glyph id="slack" size={22} color="#fff" /> : <NetworkLogo id={c.network} size={22} />} {networkOf(c.network).name}
        </span>
        <span className="my-2 flex h-9 items-center gap-2 rounded-full bg-black/5 px-3 text-[14px] text-black/50">
          <Search size={16} /> Search
        </span>
        <span className="flex items-center gap-3 rounded-lg px-2 py-2 text-[15px] font-semibold" style={{ background: s.accent, color: "#fff" }}>
          {s.bubble ? <Me c={c} size={44} /> : <Hash size={18} />} <span className="truncate">{c.name}</span>
        </span>
      </Decor>
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-black/10 px-4 text-[16px] font-semibold" style={{ background: s.top }}>
          {s.bubble ? <Me c={c} size={38} /> : <Hash size={20} className="text-black/50" />} <span className="truncate">{c.name}</span>
          <Decor className="ml-auto flex gap-5 text-black/50">
            <Search size={20} />
            <Ellipsis size={20} />
          </Decor>
        </header>
        <div className="flex min-h-0 flex-1 flex-col justify-end overflow-y-auto p-5" style={{ background: s.bg }}>
          {s.bubble ? (
            <div className="w-fit max-w-[480px] overflow-hidden rounded-2xl rounded-bl-md shadow-sm" style={{ background: s.bubble }}>
              {body}
              <p className="px-3 pb-1.5 text-right text-[12px] text-black/40">
                {seen(p.n) != null ? `${big(seen(p.n))} views  ` : ""}
                {p.at ? clock(p.at) : ""}
              </p>
            </div>
          ) : (
            <div className="flex gap-3">
              <Me c={c} size={40} />
              <div className="min-w-0">
                <p className="text-[15px]">
                  <span className="font-bold">{who}</span> {p.at ? <span className="text-[12px] text-black/50">{clock(p.at)}</span> : null}
                </p>
                {body}
              </div>
            </div>
          )}
        </div>
        <Write p={p} className="m-3 flex h-12 shrink-0 items-center gap-3 rounded-xl border border-black/15 bg-white px-4 text-[15px] text-black/45">
          {s.bubble ? <Paperclip size={20} /> : <CirclePlus size={20} />} <span className="flex-1 truncate">{s.bubble ? "Message" : `Message #${c.name}`}</span> <Smile size={20} />
        </Write>
      </main>
    </div>
  );
}

/* ---------- Google Business Profile ---------- */

/** The business on Google Search, with the update as people read it there. */
function Google({ p }: { p: PageProps }) {
  const c = p.channel;
  const s = p.settings;
  const special = s.post_type === "EVENT" || s.post_type === "OFFER";
  const dates = special ? [s.event_start, s.event_end].filter(Boolean).join(" to ") : "";
  const button = s.post_type !== "OFFER" && s.button && s.button !== "none" ? networkOf("gbp").fields?.find((f) => f.key === "button")?.options?.find((o) => o.value === s.button)?.label : null;
  return (
    <div className="h-full overflow-y-auto bg-white text-[#1f1f1f]" style={{ fontFamily: `Roboto, Arial, ${SYSTEM}` }}>
      <Decor className="block border-b border-[#ebebeb]">
        <span className="flex items-center gap-6 px-4 pt-5 pb-3 @4xl:px-8">
          <NetworkLogo id="gbp" size={32} />
          <span className="flex h-11 min-w-0 flex-1 items-center gap-4 rounded-full border border-[#dfe1e5] px-5 text-[16px] shadow-sm @4xl:max-w-[690px]">
            <span className="flex-1 truncate">{c.name}</span>
            <Mic size={20} className="text-[#4285f4]" />
            <Search size={20} className="text-[#4285f4]" />
          </span>
          <span className="ml-auto @max-4xl:hidden">
            <Me c={c} size={32} />
          </span>
        </span>
        <span className="flex gap-6 px-4 text-[14px] text-[#5e5e5e] @4xl:pl-24">
          {["All", "Images", "Videos", "News", "Maps"].map((t, i) => (
            <span key={t} className={`pb-3 ${i ? "" : "border-b-[3px] border-[#1f1f1f] text-[#1f1f1f]"}`}>
              {t}
            </span>
          ))}
        </span>
      </Decor>
      <main className="mx-auto w-full max-w-[652px] px-4 py-6 @4xl:mx-0 @4xl:ml-20">
        <h3 className="text-[28px] leading-9">{c.name}</h3>
        <Decor className="mt-3 flex gap-6 border-b border-[#dadce0] text-[14px] font-medium text-[#5e5e5e]">
          {["Overview", "Reviews", "Photos", "Updates"].map((t, i) => (
            <span key={t} className={`pb-3 ${i === 3 ? "border-b-[3px] border-[#1a73e8] text-[#1a73e8]" : ""}`}>
              {t}
            </span>
          ))}
        </Decor>
        <article className="mt-5 overflow-hidden rounded-xl border border-[#dadce0]">
          <header className="flex items-center gap-3 p-4">
            <Me c={c} size={40} />
            <span className="min-w-0 flex-1 leading-5">
              <span className="block truncate text-[16px] font-medium">{c.name}</span>
              {p.at ? <span className="text-[14px] text-[#5e5e5e]">{since(p.at)}</span> : null}
            </span>
            <Share2 size={20} className="text-[#5e5e5e]" aria-hidden />
          </header>
          <Shots p={p} />
          <div className="p-4 text-[16px] leading-6">
            {special && s.event_title ? <p className="text-[20px]">{s.event_title}</p> : null}
            {dates ? <p className="mb-2 text-[14px] text-[#5e5e5e]">{dates}</p> : null}
            <Cut text={p.text} lines={10} more="Read more" color="#1a73e8" moreClass="text-[#1a73e8]" />
            {s.post_type === "OFFER" && s.coupon_code ? <p className="mt-3 w-fit rounded-md border border-dashed border-[#9aa0a6] px-3 py-1 text-[14px]">{s.coupon_code}</p> : null}
            {button ? (
              <Decor className="mt-4 flex h-9 w-fit items-center rounded-full border border-[#dadce0] px-4 text-[14px] font-medium text-[#1a73e8]">{button}</Decor>
            ) : null}
          </div>
        </article>
      </main>
    </div>
  );
}

/* ---------- Blogs, newsletters and Vimeo ---------- */

function Article({ p }: { p: PageProps }) {
  const c = p.channel;
  const serif = ["ghost", "wordpress", "beehiiv"].includes(c.network);
  return (
    <div className="h-full overflow-y-auto bg-white text-[#15171a]" style={{ fontFamily: SYSTEM }}>
      <Decor className="flex h-16 items-center gap-3 border-b border-black/10 px-5 text-[18px] font-bold @4xl:px-10">
        <Me c={c} size={30} /> <span className="truncate">{c.name}</span>
        <span className="ml-auto flex items-center gap-5">
          <Search size={20} />
          <NetworkLogo id={c.network} size={20} />
        </span>
      </Decor>
      <article className="mx-auto w-full max-w-[720px] px-5 py-10 @4xl:py-14">
        {p.title ? <h1 className="text-[32px] leading-[1.15] font-bold tracking-[-0.02em] wrap-break-word @4xl:text-[44px]">{p.title}</h1> : null}
        <p className="mt-5 flex items-center gap-3 text-[14px] text-black/60">
          <Me c={c} size={40} />
          <span>
            <span className="block font-semibold text-[#15171a]">{c.name}</span>
            {p.at ? day(p.at) : null}
          </span>
        </p>
        <Shots p={p} className="mt-8 rounded-lg" />
        <div className="mt-8 text-[18px] leading-[1.65] wrap-break-word whitespace-pre-wrap" style={serif ? { fontFamily: "Georgia, serif" } : undefined}>
          <Rich text={p.text} color="#0066cc" />
        </div>
        {p.n?.likes || p.n?.comments ? (
          <p className="mt-10 flex gap-6 border-t border-black/10 pt-5 text-[15px] text-black/60">
            {p.n.likes ? <span className="flex items-center gap-2"><Heart size={18} /> {big(p.n.likes)}</span> : null}
            {p.n.comments ? <span className="flex items-center gap-2"><MessageCircle size={18} /> {big(p.n.comments)}</span> : null}
          </p>
        ) : null}
      </article>
    </div>
  );
}

function Vimeo({ p }: { p: PageProps }) {
  const views = seen(p.n);
  return (
    <div className="h-full overflow-y-auto bg-white text-[#141a20]" style={{ fontFamily: SYSTEM }}>
      <Decor className="flex h-14 items-center gap-4 px-5">
        <span className="flex items-center gap-2 text-[20px] font-bold tracking-[-0.03em]">
          <NetworkLogo id="vimeo" size={24} /> vimeo
        </span>
        <span className="mx-auto hidden h-9 w-80 items-center gap-2 rounded-md bg-black/5 px-3 text-[14px] text-black/50 @4xl:flex">
          <Search size={16} /> Search videos
        </span>
        <Me c={p.channel} size={32} />
      </Decor>
      <div className="flex h-[min(62dvh,620px)] justify-center bg-black @max-4xl:aspect-video @max-4xl:h-auto">{p.files[0] ? <File f={p.files[0]} cover={p.cover} className="size-full" /> : <Missing loading={p.loading} dark />}</div>
      <main className="mx-auto max-w-[960px] px-5 py-6">
        <h3 className="text-[24px] font-bold wrap-break-word">{p.title}</h3>
        <p className="mt-1 text-[14px] text-black/60">{[p.at ? since(p.at) : null, views != null ? plural(views, "view") : null].filter(Boolean).join(" · ")}</p>
        <p className="mt-4 flex items-center gap-3 text-[15px] font-semibold">
          <Me c={p.channel} size={40} /> {p.channel.name}
        </p>
        <Cut text={p.text} lines={8} more="Read more" color="#1a73e8" className="mt-4 text-[15px] leading-6" moreClass="font-semibold" />
      </main>
    </div>
  );
}

/* ---------- Which page a post gets ---------- */

/** Pages with no likes, views or comments on them: nothing there can go viral. */
export const hasNumbers = (id: NetworkId) => !["slack", "discord", "line", "gbp"].includes(id);

export function NetworkPage(p: PageProps) {
  const id = p.channel.network;
  if ((id === "instagram" || id === "facebook") && p.settings.format === "story") return <Story p={p} />;
  if (id === "tiktok" || (id === "facebook" && p.settings.format === "reel")) return <Upright p={p} />;
  if (id === "youtube") return <YouTube p={p} />;
  if (id === "instagram") return <Instagram p={p} />;
  if (id === "facebook") return <Facebook p={p} />;
  if (id === "linkedin" || id === "linkedin-page") return <LinkedIn p={p} />;
  if (id === "threads") return <Threads p={p} />;
  if (id === "reddit") return <Reddit p={p} />;
  if (id === "pinterest") return <Pinterest p={p} />;
  if (id === "gbp") return <Google p={p} />;
  if (id === "vimeo") return <Vimeo p={p} />;
  if (CHATS[id]) return <Chat p={p} />;
  const skin = SKINS[id];
  return skin ? <Timeline p={p} skin={skin} /> : <Article p={p} />;
}
