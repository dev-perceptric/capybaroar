"use client";

// A post that went out, laid out like a watch page: the video or pictures fill the screen, and beside them sit its
// channel, numbers, text and what people said under it. A post of only words is one short column in a small window.
import { useState, useTransition } from "react";
import { ArrowUp, Bookmark, ChevronLeft, ChevronRight, ExternalLink, Eye, FileText, FileX, Heart, MessageCircle, MousePointerClick, Reply, RotateCw, Share2, ThumbsUp } from "lucide-react";
import { HoverTip } from "./Floating";
import { Badge, Button, Empty, Field, IconButton, IconLink, LinkButton, Photo, bareArea, boxClass, timeAgo, type Tone } from "./ui";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { ChannelFace } from "./NetworkLogo";
import { fmtDateTime, fmtNum } from "@/lib/format";
import { networkOf } from "@/lib/networks";
import { threadOf } from "@/lib/thread";
import { conversations, firstTarget } from "@/lib/publishedRules";
import { announceInboxCount } from "@/lib/inboxCount";
import type { Channel } from "@/lib/channels";
import type { Comment, PostRow, TargetResult, TargetRow } from "@/lib/posts";
import type { NetworkComment, Published, PublishedFile } from "@/lib/published";
import { retryFixed } from "@/app/(app)/calendar/actions";
import { like, reply } from "@/app/(app)/inbox/actions";

type Metrics = NonNullable<TargetResult["metrics"]>;
type Draft = { text: string | null; settings: Record<string, string> };

// Only a target that differs from "went out fine" gets a tag; the header already says Published.
const STATE: Partial<Record<TargetRow["status"], { label: string; tone: Tone }>> = {
  failed: { label: "Failed", tone: "red" },
  pending: { label: "Waiting", tone: "gray" },
  publishing: { label: "Publishing", tone: "sky" },
};
const stateOf = (t: TargetRow) => (t.deleted_at ? { label: "Deleted", tone: "gray" as Tone } : STATE[t.status]);

const seenBy = (m: Metrics) => (m.views != null ? { label: "Views", n: m.views } : m.reach != null ? { label: "Reach", n: m.reach } : m.impressions != null ? { label: "Impressions", n: m.impressions } : null);

/** How many saw it, then every number that isn't zero. */
function statsOf(m: Metrics) {
  const seen = seenBy(m);
  const rest = [
    { label: "Likes", icon: <Heart />, n: m.likes },
    { label: "Comments", icon: <MessageCircle />, n: m.comments },
    { label: "Shares", icon: <Share2 />, n: m.shares },
    { label: "Saves", icon: <Bookmark />, n: m.saves },
    { label: "Clicks", icon: <MousePointerClick />, n: m.clicks },
  ].filter((s): s is { label: string; icon: React.ReactElement; n: number } => !!s.n);
  return [...(seen ? [{ ...seen, icon: <Eye /> }] : []), ...rest];
}

/** Whether the post, or any part of its thread, has a video, picture or PDF to show. */
export const hasFiles = (post: PostRow) => !!post.media_ids?.length || threadOf(post.thread).some((p) => p.mediaIds.length);

export function PublishedPost({
  post,
  channels,
  approvals,
  went,
  drafts,
  canWrite,
  settingsFor,
  onReset,
  onDraft,
  onDone,
  onReload,
}: {
  post: PostRow;
  channels: Channel[];
  /** What reviewers said before it went out. */
  approvals: Comment[];
  /** Its numbers, files and comments; null while they load. */
  went: Published | null;
  drafts: Record<string, Draft>;
  /** Clients look; the team also replies and sends failed channels again. */
  canWrite: boolean;
  /** A channel's settings, open for changes. */
  settingsFor: (c: Channel) => React.ReactNode;
  /** Puts a channel's draft back to what's saved. */
  onReset: (channelId: string) => void;
  onDraft: (channelId: string, d: Partial<Draft>) => void;
  onDone: () => void;
  onReload: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [fixing, setFixing] = useState(false);
  const chan = (t: TargetRow) => channels.find((c) => c.id === t.channel_id) ?? null;
  const target = post.post_targets.find((t) => t.id === picked) ?? firstTarget(post.post_targets);
  if (!target) return null;
  const channel = chan(target);
  const network = channel ? networkOf(channel.network).name : "the network";
  const result = went?.results.find((r) => r.targetId === target.id) ?? null;
  const metrics = result?.metrics ?? null;
  // A failure says so in its own box, with the reason.
  const failed = target.status === "failed" && !target.deleted_at;
  const state = failed ? undefined : stateOf(target);
  const live = target.status === "published" && !target.deleted_at;
  const text = target.text ?? post.text;
  const title = target.settings?.title?.trim() ?? "";
  const parts = threadOf(post.thread);

  const wanted = [...new Set([...(post.media_ids ?? []), ...parts.flatMap((p) => p.mediaIds)])];
  const file = (id: string) => went?.files.find((f) => f.id === id);
  const files = wanted.map(file).filter((f): f is PublishedFile => !!f);
  const textOnly = !hasFiles(post);
  const said = went?.comments.filter((c) => c.targetId === target.id) ?? [];
  const hint = (t: TargetRow) => {
    const s = stateOf(t);
    const m = went?.results.find((r) => r.targetId === t.id)?.metrics;
    const seen = m ? seenBy(m) : null;
    return s ? s.label : seen ? `${fmtNum(seen.n)} ${seen.label.toLowerCase()}` : undefined;
  };

  return (
    <div className={`min-h-0 flex-1 ${textOnly ? "overflow-y-auto" : "max-lg:overflow-y-auto lg:grid"} ${textOnly ? "" : fixing ? "lg:grid-cols-[minmax(0,1fr)_minmax(400px,560px)]" : "lg:grid-cols-[minmax(0,1fr)_400px]"}`}>
      {textOnly ? null : <Stage files={files} cover={file(target.settings?.cover ?? "") ?? null} loading={!went} wide={channel?.network === "youtube" || channel?.network === "vimeo"} />}

      <aside className={`flex min-h-0 flex-col ${textOnly ? "" : "lg:overflow-y-auto lg:border-l lg:border-line"}`} aria-label="About this post">
        <div className="flex flex-col gap-4 p-5">
          {post.post_targets.length > 1 ? (
            <Select<string>
              ariaLabel="Channel"
              value={target.id}
              onChange={(id) => {
                setPicked(id);
                setFixing(false);
              }}
              options={post.post_targets.map((t) => {
                const c = chan(t);
                return { value: t.id, label: c?.name ?? "Removed channel", icon: c ? <ChannelFace channel={c} size={18} badge={9} /> : undefined, hint: hint(t) };
              })}
            />
          ) : null}
          {title ? <h3 className="text-[18px] leading-snug font-semibold tracking-[-0.02em] wrap-break-word">{title}</h3> : null}
          {post.post_targets.length > 1 && failed ? null : (
            <div className="flex min-h-9 items-center gap-3">
              {/* With several channels the picker above already names this one. */}
              {post.post_targets.length > 1 ? (
                <>
                  {state ? <Badge tone={state.tone}>{state.label}</Badge> : null}
                  <span className="min-w-0 flex-1 truncate text-[13px] text-muted">{result?.publishedAt ? fmtDateTime(result.publishedAt) : null}</span>
                </>
              ) : (
                <>
                  {channel ? <ChannelFace channel={channel} size={36} badge={14} /> : null}
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[14px] font-medium">{channel?.name ?? "Removed channel"}</span>
                    {result?.publishedAt ? <span className="text-[12px] text-muted">{fmtDateTime(result.publishedAt)}</span> : null}
                  </span>
                  {state ? <Badge tone={state.tone}>{state.label}</Badge> : null}
                </>
              )}
              {target.url && live ? (
                <IconLink href={target.url} label={`Open on ${network}`}>
                  <ExternalLink />
                </IconLink>
              ) : null}
            </div>
          )}

          {textOnly && !fixing ? <Words list={[text, ...parts.map((p) => p.text)].filter(Boolean)} poll={(target.settings?.poll ?? "").split(/\r?\n/).map((o) => o.trim()).filter(Boolean)} /> : null}

          {live && metrics ? (
            <div className="flex flex-wrap gap-1.5">
              {statsOf(metrics).map((s) => (
                <span key={s.label} tabIndex={0} aria-label={`${s.label}: ${s.n}`} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-paper-deep px-3 text-[13px] font-medium tabular-nums outline-none focus-visible:shadow-focus [&_svg]:size-4 [&_svg]:text-muted">
                  {s.icon}
                  {fmtNum(s.n)}
                  <HoverTip text={`${s.label}, updated ${fmtDateTime(metrics.fetchedAt)}`} />
                </span>
              ))}
            </div>
          ) : null}

          {failed ? (
            <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-[13px] wrap-break-word text-danger">
              <span className="block font-medium">{`Didn't go out on ${network}`}</span>
              {target.error}
            </p>
          ) : target.error ? (
            <p className="text-[13px] text-danger">{target.error}</p>
          ) : null}
          {target.note ? <p className="text-[13px] text-warning">{target.note}</p> : null}
          {canWrite && post.status === "partial" && target.status === "failed" && channel ? (
            <SendAgain key={target.id} post={post} channel={channel} draft={drafts[channel.id]} open={fixing} onOpen={setFixing} settings={settingsFor(channel)} onReset={onReset} onDraft={onDraft} onDone={onDone} />
          ) : null}

          {text && !textOnly && !fixing ? <About key={target.id} text={text} /> : null}
          {!textOnly ? parts.map((p, i) => (p.text ? <About key={`${target.id}:${i}`} text={p.text} /> : null)) : null}
          {target.parts?.some((p) => p.url) ? (
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
              {target.parts.map((p, i) =>
                p.url ? (
                  <a key={p.id} href={p.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    Post {i + 2}
                  </a>
                ) : null,
              )}
            </div>
          ) : null}
        </div>

        {live && went && channel && canWrite && networkOf(channel.network).inbox && (!textOnly || said.length || metrics?.comments) ? (
          <Comments key={target.id} list={said} channel={channel} total={metrics?.comments ?? 0} url={target.url} onReload={onReload} />
        ) : null}

        {approvals.length ? (
          <section className="flex flex-col gap-3 border-t border-line p-5">
            <h4 className="text-[13px] font-semibold">Approval</h4>
            {approvals.map((c) => (
              <div key={c.id} className="flex flex-col gap-0.5 text-[13px]">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{c.author_name || "Review link"}</span>
                  {c.kind === "approved" ? <Badge tone="green">Approved</Badge> : c.kind === "rejected" ? <Badge tone="red">Changes asked</Badge> : null}
                  <span className="text-[12px] text-faint">{fmtDateTime(c.created_at)}</span>
                </span>
                {c.body ? <p className="whitespace-pre-line">{c.body}</p> : null}
              </div>
            ))}
          </section>
        ) : null}
      </aside>
    </div>
  );
}

const isVideo = (f: PublishedFile) => f.mime.startsWith("video/");

/** The files, as large as the screen allows in their own shape. The space around one is its own picture, blurred. */
function Stage({ files, cover, loading, wide }: { files: PublishedFile[]; cover: PublishedFile | null; loading: boolean; wide: boolean }) {
  const [at, setAt] = useState(0);
  // Its shape (width / height): on a phone the stage takes it, so a wide video isn't boxed in.
  const [ratio, setRatio] = useState<number | null>(null);
  const f = files[Math.min(at, files.length - 1)];
  // A video's small picture, when it has one of its own.
  const still = f ? (isVideo(f) ? (cover?.thumb ?? (f.tile !== f.thumb ? f.tile : null)) : f.thumb) : null;
  const size = (w: number, h: number) => at === 0 && w > 0 && h > 0 && setRatio(Math.min(1.91, Math.max(0.8, w / h)));
  const go = (n: number) => setAt((at + n + files.length) % files.length);
  const fill = "absolute inset-0 size-full object-contain";

  return (
    <div className="relative min-h-0 overflow-hidden bg-black max-lg:aspect-[var(--shape)] max-lg:max-h-[70dvh] max-lg:w-full" style={{ "--shape": ratio ?? (wide ? 16 / 9 : 1) } as React.CSSProperties}>
      {still ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={f && !isVideo(f) ? (f.tile ?? still) : still} alt="" aria-hidden className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-3xl" />
      ) : null}
      {!f ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[13px] text-white/70">
          {loading ? (
            <Loader />
          ) : (
            <>
              <FileX size={28} />
              This file is no longer in your library
            </>
          )}
        </div>
      ) : isVideo(f) ? (
        <video key={f.id} src={f.thumb ?? undefined} poster={still ?? undefined} controls playsInline preload="metadata" aria-label={f.alt ?? "Video"} onLoadedMetadata={(e) => size(e.currentTarget.videoWidth, e.currentTarget.videoHeight)} className={fill} />
      ) : f.mime === "application/pdf" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-white/70">
          <FileText size={40} />
          {f.thumb ? (
            <LinkButton href={f.thumb} external variant="ghost">
              <ExternalLink />
              Open PDF
            </LinkButton>
          ) : null}
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={f.id} src={f.thumb ?? ""} alt={f.alt ?? ""} onLoad={(e) => size(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)} className={fill} />
      )}
      {files.length > 1 ? (
        <>
          <IconButton label="Previous file" onClick={() => go(-1)} className="!absolute top-1/2 left-3 -translate-y-1/2 bg-panel shadow-chip">
            <ChevronLeft />
          </IconButton>
          <IconButton label="Next file" onClick={() => go(1)} className="!absolute top-1/2 right-3 -translate-y-1/2 bg-panel shadow-chip">
            <ChevronRight />
          </IconButton>
          <span className="absolute top-3 right-3 rounded-full bg-panel px-2.5 py-1 text-[12px] font-medium tabular-nums shadow-chip">
            {Math.min(at, files.length - 1) + 1}/{files.length}
          </span>
        </>
      ) : null}
    </div>
  );
}

/** A post without files: its words, a little larger when they're few. A thread's posts follow each other. */
function Words({ list, poll }: { list: string[]; poll: string[] }) {
  const few = list.every((t) => t.length <= 220);
  return (
    <div className={`flex flex-col gap-4 ${few ? "text-[20px] leading-[1.4] tracking-[-0.015em]" : "text-[15px] leading-[1.6]"}`}>
      {list.map((t, i) => (
        <p key={i} className={`wrap-break-word whitespace-pre-wrap ${i ? "border-t border-line pt-4" : ""}`}>
          {t}
        </p>
      ))}
      {poll.length ? (
        <ul className="flex flex-col gap-2 text-[14px] leading-normal tracking-normal">
          {poll.map((o) => (
            <li key={o} className="rounded-full bg-paper px-4 py-2 shadow-chip">
              {o}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** The post's text in a soft box, like a video's description: long ones open with a click. */
function About({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.split("\n").length > 6 || text.length > 320;
  return (
    <div className="rounded-lg bg-paper-deep px-4 py-3 text-[13px] leading-relaxed">
      <p className={`wrap-break-word whitespace-pre-wrap ${long && !open ? "line-clamp-5" : ""}`}>{text}</p>
      {long ? (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 rounded-xs font-medium outline-none focus-visible:shadow-focus">
          {open ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}

/** A channel that didn't get the post: correct it and send it to that channel again. */
function SendAgain({ post, channel, draft, open, onOpen, settings, onReset, onDraft, onDone }: { post: PostRow; channel: Channel; draft?: Draft; open: boolean; onOpen: (v: boolean) => void; settings: React.ReactNode; onReset: (channelId: string) => void; onDraft: (channelId: string, d: Partial<Draft>) => void; onDone: () => void }) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const send = () =>
    start(async () => {
      setError("");
      const r = await retryFixed(post.id, { channelId: channel.id, text: draft?.text ?? null, settings: draft?.settings ?? {} });
      if (r.error) return setError(r.error);
      onDone();
    });
  if (!open)
    return (
      <Button className="w-fit" onClick={() => onOpen(true)}>
        <RotateCw />
        Fix and send again
      </Button>
    );
  return (
    <div className="flex flex-col gap-4">
      <Field label="Text">
        <div className={boxClass}>
          <textarea rows={6} aria-label={`Text for ${channel.name}`} value={draft?.text ?? post.text} onChange={(e) => onDraft(channel.id, { text: e.target.value })} className={`${bareArea} resize-y text-[14px] leading-relaxed`} />
        </div>
      </Field>
      {settings}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {error ? <span className="mr-auto text-[12.5px] text-danger">{error}</span> : null}
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => {
            onReset(channel.id);
            onOpen(false);
          }}
        >
          Cancel
        </Button>
        <Button disabled={busy} onClick={send}>
          {busy ? <Loader /> : null}
          Send again
        </Button>
      </div>
    </div>
  );
}

/** What people wrote under the post, with replies sent from here. The same comments as in the Inbox. */
function Comments({ list, channel, total, url, onReload }: { list: NetworkComment[]; channel: Channel; total: number; url: string | null; onReload: () => void }) {
  const net = networkOf(channel.network);
  const [to, setTo] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const threads = conversations(list);

  const send = (id: string) => {
    const body = text.trim();
    if (!body || busy) return;
    start(async () => {
      setError("");
      const r = await reply(id, body);
      if (r.error) return setError(r.error);
      announceInboxCount(r.open);
      setText("");
      setTo(null);
      onReload();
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

  return (
    <section className="flex flex-1 flex-col gap-4 border-t border-line p-5">
      <h4 className="flex items-center gap-2 text-[13px] font-semibold">
        Comments
        {list.length ? <span className="font-normal text-muted tabular-nums">{fmtNum(Math.max(total, list.length))}</span> : null}
      </h4>
      {error ? (
        <p role="alert" className="text-[12.5px] text-danger">
          {error}
        </p>
      ) : null}
      {!list.length ? (
        total && url ? (
          <LinkButton href={url} external variant="ghost" className="w-fit">
            <ExternalLink />
            Read {fmtNum(total)} on {net.name}
          </LinkButton>
        ) : (
          <div className="m-auto">
            <Empty small figure="loupe" title="No comments yet" />
          </div>
        )
      ) : null}
      {threads.map((t) => {
        // An answer goes to the newest message the channel didn't write.
        const last = [...t].reverse().find((c) => !c.mine);
        return (
          <div key={t[0].threadId} className="flex flex-col gap-3">
            {t.map((c, i) => (
              <div key={c.id} className={`flex gap-3 ${i ? "ml-10" : ""}`}>
                <Photo src={c.avatar ?? (c.mine ? channel.avatar : null)} label={c.name} size={i ? 22 : 28} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2">
                    <span className="truncate text-[12.5px] font-medium">{c.name}</span>
                    <span className="shrink-0 text-[11.5px] text-faint">{timeAgo(c.at)}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed wrap-break-word whitespace-pre-wrap">{c.text || "No text"}</p>
                  {!c.mine && (net.inbox?.like || c.id === last?.id) ? (
                    <div className="mt-0.5 -ml-2 flex items-center">
                      {net.inbox?.like ? (
                        <IconButton label={(likes[c.id] ?? c.liked) ? "Unlike" : "Like"} aria-pressed={likes[c.id] ?? c.liked} onClick={() => void toggle(c)}>
                          <ThumbsUp fill={(likes[c.id] ?? c.liked) ? "currentColor" : "none"} />
                        </IconButton>
                      ) : null}
                      {c.id === last?.id ? (
                        <IconButton
                          label="Reply"
                          aria-expanded={to === c.id}
                          onClick={() => {
                            setTo(to === c.id ? null : c.id);
                            setText("");
                            setError("");
                          }}
                        >
                          <Reply />
                        </IconButton>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {last && to === last.id ? (
              <form
                className={`ml-10 flex items-end ${boxClass}`}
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
                  className={bareArea}
                />
                <IconButton label="Send" variant="primary" type="submit" className="m-1.5" disabled={!text.trim() || busy || [...text].length > net.limit}>
                  {busy ? <Loader /> : <ArrowUp />}
                </IconButton>
              </form>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
