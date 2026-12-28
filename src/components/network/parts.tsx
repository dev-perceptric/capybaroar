"use client";

// The pieces the network pages (NetworkPage.tsx) share: text with its links, files, numbers, times and comments.
// These copy each network's own look on purpose, so their colors are the networks', not Capybaroar's.
import { useEffect, useState, useTransition } from "react";
import { ArrowBigDown, ArrowBigUp, Bookmark, ChevronLeft, ChevronRight, FileText, FileX, Heart, MessageCircle, Repeat2, ThumbsDown, ThumbsUp, Upload } from "lucide-react";
import { Loader } from "../Loader";
import { Photo } from "../ui";
import { fmtParts } from "@/lib/format";
import { networkOf, textLength } from "@/lib/networks";
import { conversations } from "@/lib/publishedRules";
import { isCapy } from "@/lib/viral";
import { announceInboxCount } from "@/lib/inboxCount";
import type { Channel } from "@/lib/channels";
import type { TargetResult } from "@/lib/posts";
import type { NetworkComment, PublishedFile } from "@/lib/published";
import { like, reply } from "@/app/(app)/inbox/actions";

export type PageProps = {
  channel: Channel;
  text: string;
  title: string;
  settings: Record<string, string>;
  files: PublishedFile[];
  /** The post had files that left the library. */
  gone: boolean;
  loading: boolean;
  cover: PublishedFile | null;
  /** A thread's posts after the first. */
  parts: { text: string; files: PublishedFile[] }[];
  url: string | null;
  at: string | null;
  n: TargetResult["metrics"];
  comments: NetworkComment[];
  /** Replies and likes can be sent from here. */
  canTalk: boolean;
  onReload: () => void;
};

export const SYSTEM = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

/** "588.1K", like the networks write big numbers. */
export const big = (n: number | null | undefined) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n ?? 0);
export const whole = (n: number | null | undefined) => (n ?? 0).toLocaleString("en-US");
export const plural = (n: number, one: string, many = `${one}s`) => `${whole(n)} ${n === 1 ? one : many}`;
export const seen = (n: PageProps["n"]) => n?.views ?? n?.impressions ?? n?.reach ?? null;
export const handleOf = (c: Channel) => (c.username || c.name.toLowerCase().replace(/[^a-z0-9_.]+/g, "")).replace(/^@/, "");

export const clock = (at: string) => fmtParts(at, { hour: "numeric", minute: "2-digit" });
export const day = (at: string, month: "short" | "long" = "short") => fmtParts(at, { month, day: "numeric", year: "numeric" });
const minutes = (at: string) => Math.max(1, Math.round((Date.now() - new Date(at).getTime()) / 60000));
/** "5m", "3h", "2d", "4w". */
export function brief(at: string) {
  const m = minutes(at);
  return m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : m < 10080 ? `${Math.round(m / 1440)}d` : `${Math.round(m / 10080)}w`;
}
/** "3 hours ago". */
export function since(at: string) {
  const m = minutes(at);
  const [n, u] = m < 60 ? [m, "minute"] : m < 1440 ? [Math.round(m / 60), "hour"] : m < 43200 ? [Math.round(m / 1440), "day"] : m < 525600 ? [Math.round(m / 43200), "month"] : [Math.round(m / 525600), "year"];
  return `${n} ${u}${n === 1 ? "" : "s"} ago`;
}

/** The network's own buttons and menus around the post: there to look at, so they take no clicks and stay out of the
 *  way of screen readers and the keyboard. */
export const Decor = ({ children, className = "contents" }: { children: React.ReactNode; className?: string }) => (
  <div aria-hidden className={`pointer-events-none select-none ${className}`}>
    {children}
  </div>
);

export const Me = ({ c, size }: { c: Channel; size: number }) => <Photo src={c.avatar} label={c.name} size={size} />;

/** Text with its links, tags and mentions in the network's color. */
export function Rich({ text, color, times = false }: { text: string; color: string; times?: boolean }) {
  const find = times ? /(https?:\/\/\S+|[#@][\p{L}\p{N}_.]+|\b\d{1,2}:\d{2}(?::\d{2})?\b)/gu : /(https?:\/\/\S+|[#@][\p{L}\p{N}_.]+)/gu;
  return text.split(find).map((s, i) =>
    i % 2 ? (
      <span key={i} style={{ color }}>
        {s}
      </span>
    ) : (
      s
    ),
  );
}

/** Text cut at `lines`, with the network's own word to open it. */
export function Cut({ text, lines, more, color, times, className = "", moreClass = "" }: { text: string; lines: number; more: string; color: string; times?: boolean; className?: string; moreClass?: string }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = text.split("\n").length > lines || text.length > lines * 75;
  return (
    <div className={className}>
      <p className="wrap-break-word whitespace-pre-wrap" style={long && !open ? { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" } : undefined}>
        <Rich text={text} color={color} times={times} />
      </p>
      {long && !open ? (
        <button type="button" onClick={() => setOpen(true)} className={moreClass}>
          {more}
        </button>
      ) : null}
    </div>
  );
}

/* ---------- Files ---------- */

export const isVideo = (f: PublishedFile) => f.mime.startsWith("video/");
const isPdf = (f: PublishedFile) => f.mime === "application/pdf";
/** A video's own picture, when it has one. */
export const stillOf = (f: PublishedFile, cover?: PublishedFile | null) => (isVideo(f) ? (cover?.thumb ?? (f.tile !== f.thumb ? f.tile : null)) : f.thumb);

/** One file as it is, filling its box without cutting it (`cover` cuts it to fill). */
export function File({ f, cover, fit = "object-contain", className = "" }: { f: PublishedFile; cover?: PublishedFile | null; fit?: string; className?: string }) {
  if (isPdf(f))
    return (
      <div className={`flex min-h-60 flex-col items-center justify-center gap-3 bg-[#f3f3f3] text-[14px] text-[#555] ${className}`}>
        <FileText size={40} />
        {f.thumb ? (
          <a href={f.thumb} target="_blank" rel="noreferrer" className="underline">
            Open PDF
          </a>
        ) : null}
      </div>
    );
  return isVideo(f) ? (
    <video src={f.thumb ?? undefined} poster={stillOf(f, cover) ?? undefined} controls playsInline preload="metadata" aria-label={f.alt ?? "Video"} className={`${fit} ${className}`} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={f.thumb ?? ""} alt={f.alt ?? ""} className={`${fit} ${className}`} />
  );
}

export function Missing({ loading, dark = false }: { loading: boolean; dark?: boolean }) {
  return (
    <div className={`flex min-h-60 w-full flex-1 flex-col items-center justify-center gap-3 text-[13px] ${dark ? "text-white/70" : "bg-[#f3f3f3] text-[#555]"}`}>
      {loading ? (
        <Loader />
      ) : (
        <>
          <FileX size={28} />
          This file is no longer in your library
        </>
      )}
    </div>
  );
}

/** Files in a feed post: one in its own shape, several as a grid of up to four. */
export function Shots({ p, files = p.files, className = "" }: { p: PageProps; files?: PublishedFile[]; className?: string }) {
  if (!files.length) return (p.gone || p.loading) && files === p.files ? <Missing loading={p.loading} /> : null;
  if (files.length === 1) return <File f={files[0]} cover={p.cover} fit="object-contain" className={`max-h-[600px] w-full ${className}`} />;
  return (
    <div className={`grid grid-cols-2 gap-0.5 overflow-hidden ${className}`}>
      {files.slice(0, 4).map((f, i) => (
        <div key={f.id} className={`relative ${files.length === 3 && i === 0 ? "row-span-2" : ""}`}>
          <File f={f} fit="object-cover" className={files.length === 3 && i === 0 ? "size-full" : "aspect-square size-full"} />
          {i === 3 && files.length > 4 ? <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-[28px] font-semibold text-white">+{files.length - 4}</span> : null}
        </div>
      ))}
    </div>
  );
}

/** Files one at a time on black, with arrows and dots. */
export function Slides({ p, blur = false, className = "" }: { p: PageProps; blur?: boolean; className?: string }) {
  const [at, setAt] = useState(0);
  const i = Math.min(at, p.files.length - 1);
  const f = p.files[i];
  if (!f)
    return (
      <div className={`flex bg-black ${className}`}>
        <Missing loading={p.loading} dark />
      </div>
    );
  const still = stillOf(f, p.cover);
  const arrow = "absolute top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow transition-transform active:scale-95";
  return (
    <div className={`relative overflow-hidden bg-black ${className}`}>
      {blur && still ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={still} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-3xl" />
      ) : null}
      <File key={f.id} f={f} cover={p.cover} className="relative size-full @4xl:absolute @4xl:inset-0" />
      {i > 0 ? (
        <button type="button" aria-label="Previous picture" onClick={() => setAt(i - 1)} className={`${arrow} left-3`}>
          <ChevronLeft size={18} />
        </button>
      ) : null}
      {i < p.files.length - 1 ? (
        <button type="button" aria-label="Next picture" onClick={() => setAt(i + 1)} className={`${arrow} right-3`}>
          <ChevronRight size={18} />
        </button>
      ) : null}
      {p.files.length > 1 ? (
        <span className="absolute inset-x-0 bottom-4 z-10 flex justify-center gap-1.5" aria-label={`${i + 1} of ${p.files.length}`}>
          {p.files.map((x, j) => (
            <span key={x.id} className={`size-1.5 rounded-full ${j === i ? "bg-white" : "bg-white/40"}`} />
          ))}
        </span>
      ) : null}
    </div>
  );
}

/** A video's shape (width / height) and length in seconds, once it's known. */
export function useShape(f: PublishedFile | undefined) {
  const src = f && isVideo(f) ? f.thumb : null;
  const [shape, setShape] = useState<{ src: string; ratio: number; secs: number } | null>(null);
  useEffect(() => {
    if (!src) return;
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => setShape({ src, ratio: v.videoWidth / (v.videoHeight || 1), secs: v.duration });
    v.src = src;
    return () => {
      v.onloadedmetadata = null;
      v.removeAttribute("src");
      v.load();
    };
  }, [src]);
  return shape && shape.src === src ? shape : null;
}

/* ---------- Comments ---------- */

export type Voice = "x" | "threads" | "bluesky" | "mastodon" | "youtube" | "instagram" | "facebook" | "linkedin" | "tiktok" | "plain";

/** What people wrote under the post, drawn like the network draws it. Reply (and like, where the network allows it)
 *  really work: they go out on the network, like from the Inbox. */
export function Talk({ p, voice, color }: { p: PageProps; voice: Voice; color: string }) {
  const net = networkOf(p.channel.network);
  const [to, setTo] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const total = p.n?.comments ?? 0;

  const send = (id: string) => {
    const body = text.trim();
    if (!body || busy || textLength(net.id, body) > net.limit) return;
    start(async () => {
      setError("");
      const r = await reply(id, body);
      if (r.error) return setError(r.error);
      announceInboxCount(r.open);
      setText("");
      setTo(null);
      p.onReload();
    });
  };
  const toggle = async (c: NetworkComment) => {
    const on = !(likes[c.id] ?? c.liked);
    setLikes((l) => ({ ...l, [c.id]: on }));
    const r = await like(c.id, on);
    if (r.error) {
      setLikes((l) => ({ ...l, [c.id]: !on }));
      setError(r.error);
    }
  };

  // The network counts more than the Inbox has read (or this network's comments can't be read): send people there.
  const rest =
    total > p.comments.filter((c) => !c.mine).length && !p.comments.length && p.url ? (
      <a href={p.url} target="_blank" rel="noreferrer" className="block py-3 text-[14px] font-medium" style={{ color }}>
        View {total === 1 ? "1 comment" : `all ${whole(total)} comments`} on {net.name}
      </a>
    ) : null;

  const line = voice === "x" || voice === "threads" || voice === "bluesky" || voice === "mastodon";
  return (
    <>
      {error ? (
        <p role="alert" className="py-2 text-[13px] text-[#c00]">
          {error}
        </p>
      ) : null}
      {rest}
      {conversations(p.comments).map((t) => {
        const last = [...t].reverse().find((c) => !c.mine && !isCapy(c.id));
        return (
          <div key={t[0].threadId} className={line ? "border-b border-[#eff3f4] py-3" : "py-2"}>
            {t.map((c, i) => {
              const on = likes[c.id] ?? c.liked;
              const canLike = p.canTalk && !c.mine && !isCapy(c.id) && !!net.inbox?.like;
              const canReply = p.canTalk && c.id === last?.id;
              const open = () => {
                setTo(to === c.id ? null : c.id);
                setText("");
                setError("");
              };
              const isLast = i === t.length - 1;
              return <Said key={c.id} c={c} me={p.channel} voice={voice} deep={i > 0} joined={!isLast} liked={on} onLike={canLike ? () => void toggle(c) : undefined} onReply={canReply ? open : undefined} replying={to === c.id} color={color} />;
            })}
            {last && to === last.id ? (
              <form
                className={`mt-2 flex items-end gap-2 ${line ? "pl-[52px]" : "pl-11"}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  send(last.id);
                }}
              >
                <textarea
                  autoFocus
                  rows={2}
                  aria-label={`Reply to ${last.name}`}
                  placeholder={`Reply to ${last.name}`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      send(last.id);
                    }
                  }}
                  className="min-w-0 flex-1 resize-none rounded-xl border border-black/15 bg-white px-3 py-2 text-[14px] outline-none focus:border-black/40"
                />
                <button type="submit" disabled={!text.trim() || busy || textLength(net.id, text) > net.limit} className="flex h-9 items-center rounded-full px-4 text-[14px] font-semibold text-white transition-transform active:scale-[0.97] disabled:opacity-40" style={{ background: color }}>
                  {busy ? <Loader /> : "Reply"}
                </button>
              </form>
            ) : null}
          </div>
        );
      })}
    </>
  );
}

type SaidProps = { c: NetworkComment; me: Channel; voice: Voice; deep: boolean; joined: boolean; liked: boolean; onLike?: () => void; onReply?: () => void; replying: boolean; color: string };

function Said({ c, me, voice, deep, joined, liked, onLike, onReply, replying, color }: SaidProps) {
  const face = (size: number) => <Photo src={c.avatar ?? (c.mine ? me.avatar : null)} label={c.name} size={size} />;
  const at = c.handle ?? (c.mine ? handleOf(me) : null);
  const heart = (size: number) =>
    onLike ? (
      <button type="button" aria-label={liked ? "Unlike" : "Like"} aria-pressed={liked} onClick={onLike} className={liked ? "text-[#f91880]" : ""}>
        <Heart size={size} fill={liked ? "currentColor" : "none"} />
      </button>
    ) : (
      <span aria-hidden>
        <Heart size={size} />
      </span>
    );
  const word = (cls: string, label = "Reply") =>
    onReply ? (
      <button type="button" aria-expanded={replying} onClick={onReply} className={cls}>
        {label}
      </button>
    ) : null;
  const likeWord = (cls: string) =>
    onLike ? (
      <button type="button" aria-pressed={liked} onClick={onLike} className={cls} style={liked ? { color } : undefined}>
        Like
      </button>
    ) : null;
  const body = c.text || "No text";

  if (voice === "x" || voice === "threads" || voice === "bluesky" || voice === "mastodon")
    return (
      <div className="flex gap-3">
        <div className="flex flex-col items-center">
          {face(40)}
          {joined ? <span className="mt-1 w-0.5 flex-1 bg-[#cfd9de]" /> : null}
        </div>
        <div className={`min-w-0 flex-1 ${joined ? "pb-3" : ""}`}>
          <p className="flex items-center gap-1 text-[15px] leading-5">
            <span className={`truncate ${voice === "x" ? "font-bold" : "font-semibold"}`}>{voice === "threads" ? (at ?? c.name) : c.name}</span>
            <span className="min-w-0 truncate text-[#536471]">
              {at && voice !== "threads" ? `@${at} · ` : ""}
              {brief(c.at)}
            </span>
          </p>
          <p className="text-[15px] leading-5 wrap-break-word whitespace-pre-wrap">
            <Rich text={body} color={color} />
          </p>
          <div className={`mt-2 flex items-center text-[#536471] ${voice === "threads" ? "gap-5" : "max-w-[425px] justify-between"}`}>
            {voice === "threads" ? heart(18) : null}
            {onReply ? (
              <button type="button" aria-label="Reply" aria-expanded={replying} onClick={onReply} className="hover:text-black">
                <MessageCircle size={18} />
              </button>
            ) : (
              <MessageCircle size={18} aria-hidden />
            )}
            <Repeat2 size={18} aria-hidden />
            {voice === "threads" ? null : heart(18)}
            {voice === "threads" ? null : <Bookmark size={18} aria-hidden />}
            <Upload size={18} aria-hidden />
          </div>
        </div>
      </div>
    );

  if (voice === "facebook")
    return (
      <div className={`flex gap-2 pt-1 ${deep ? "ml-10" : ""}`}>
        {face(deep ? 24 : 32)}
        <div className="min-w-0">
          <div className="w-fit max-w-full rounded-[18px] bg-[#f0f2f5] px-3 py-2 text-[15px] leading-5">
            <p className="text-[13px] font-semibold">{c.name}</p>
            <p className="wrap-break-word whitespace-pre-wrap">
              <Rich text={body} color={color} />
            </p>
          </div>
          <p className="flex gap-3 px-3 pt-0.5 text-[12px] text-[#65686c]">
            <span>{brief(c.at)}</span>
            {likeWord("font-semibold")}
            {word("font-semibold")}
          </p>
        </div>
      </div>
    );

  if (voice === "instagram")
    return (
      <div className={`flex gap-3 py-2 text-[14px] leading-[18px] ${deep ? "ml-11" : ""}`}>
        {face(deep ? 24 : 32)}
        <div className="min-w-0 flex-1">
          <p className="wrap-break-word whitespace-pre-wrap">
            <span className="font-semibold">{at ?? c.name}</span> <Rich text={body} color={color} />
          </p>
          <p className="mt-2 flex gap-3 text-[12px] text-[#737373]">
            <span>{brief(c.at)}</span>
            {word("font-semibold")}
          </p>
        </div>
        <span className="pt-2">{heart(12)}</span>
      </div>
    );

  if (voice === "linkedin")
    return (
      <div className={`flex gap-2 py-1.5 ${deep ? "ml-10" : ""}`}>
        {face(deep ? 24 : 32)}
        <div className="min-w-0 flex-1 text-[14px] leading-5 text-black/90">
          <p className="flex items-center gap-2">
            <span className="truncate font-semibold">{c.name}</span>
            {c.mine ? <span className="rounded-sm bg-[#56687a] px-1 text-[11px] font-semibold text-white">Author</span> : null}
            <span className="ml-auto shrink-0 text-[12px] text-black/60">{brief(c.at)}</span>
          </p>
          <p className="mt-1 wrap-break-word whitespace-pre-wrap">
            <Rich text={body} color={color} />
          </p>
          <p className="mt-1 flex gap-3 text-[12px] font-semibold text-black/60">
            {likeWord("")}
            {word("")}
          </p>
        </div>
      </div>
    );

  if (voice === "tiktok")
    return (
      <div className={`flex gap-3 py-2 ${deep ? "ml-12" : ""}`}>
        {face(deep ? 24 : 36)}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-black/50">{c.name}</p>
          <p className="text-[15px] leading-5 wrap-break-word whitespace-pre-wrap">{body}</p>
          <p className="mt-1 flex gap-4 text-[13px] text-black/50">
            <span>{brief(c.at)} ago</span>
            {word("")}
          </p>
        </div>
        <span className="pt-3 text-black/50">{heart(16)}</span>
      </div>
    );

  // YouTube, and the plain one for the rest.
  return (
    <div className={`flex gap-3 py-2 ${deep ? "ml-[52px]" : ""}`}>
      {face(deep ? 24 : 40)}
      <div className="min-w-0 flex-1 text-[14px] leading-5">
        <p className="flex items-center gap-1 text-[13px]">
          <span className={`truncate font-medium ${c.mine ? "rounded-full bg-[#888] px-1.5 text-white" : ""}`}>{at ? `@${at}` : c.name}</span>
          <span className="shrink-0 text-[12px] text-[#606060]">{since(c.at)}</span>
        </p>
        <p className="mt-0.5 wrap-break-word whitespace-pre-wrap">
          <Rich text={body} color={color} times={voice === "youtube"} />
        </p>
        <div className="mt-1 flex h-8 items-center gap-4">
          {voice === "youtube" ? (
            <span aria-hidden className="flex gap-4">
              <ThumbsUp size={16} />
              <ThumbsDown size={16} />
            </span>
          ) : (
            <span aria-hidden className="flex gap-2">
              <ArrowBigUp size={18} />
              <ArrowBigDown size={18} />
            </span>
          )}
          {word("rounded-full px-3 py-1.5 text-[12px] font-medium hover:bg-black/5")}
        </div>
      </div>
    </div>
  );
}

/** "Post your reply": the networks don't let apps open a new comment everywhere, so this goes to the post itself. */
export function Write({ p, children, className = "" }: { p: PageProps; children: React.ReactNode; className?: string }) {
  return p.url ? (
    <a href={p.url} target="_blank" rel="noreferrer" title={`Write it on ${networkOf(p.channel.network).name}`} className={className}>
      {children}
    </a>
  ) : (
    <div aria-hidden className={className}>
      {children}
    </div>
  );
}
