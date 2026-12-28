"use client";

// A post that went out, on its network's own page (network/NetworkPage.tsx). Capybaroar's side of it stays in one bar:
// which channel, its full numbers, the approval notes and the link. A channel that failed gets a strip with the reason.
import { useRef, useState, useTransition } from "react";
import { Bookmark, ChartNoAxesColumn, ClipboardCheck, ExternalLink, Eye, Heart, MessageCircle, MousePointerClick, PartyPopper, Rocket, RotateCw, Share2, ThumbsUp, TriangleAlert, X } from "lucide-react";
import { Floating } from "./Floating";
import { Badge, Button, Field, IconButton, IconLink, bareArea, boxClass, type Tone } from "./ui";
import { Select } from "./Select";
import { Loader } from "./Loader";
import { UnsureNotice } from "./UnsureNotice";
import { ChannelFace } from "./NetworkLogo";
import { NetworkPage, hasNumbers } from "./network/NetworkPage";
import { setViral, useGrow, useViral } from "./viralMode";
import { fmtDateTime, fmtNum } from "@/lib/format";
import { networkOf } from "@/lib/networks";
import { threadOf } from "@/lib/thread";
import { capyComments, viralNumbers } from "@/lib/viral";
import { firstTarget } from "@/lib/publishedRules";
import type { Channel } from "@/lib/channels";
import type { Comment, PostRow, TargetResult, TargetRow } from "@/lib/posts";
import type { Published, PublishedFile } from "@/lib/published";
import { retryFixed } from "@/app/(app)/calendar/actions";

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

/** The channel on screen: the one picked, else one that needs attention, else the first. */
export const targetOn = (post: PostRow, picked: string | null) => post.post_targets.find((t) => t.id === picked) ?? firstTarget(post.post_targets);

/** The bar's part for a post that went out: its channels, numbers, approval notes and link. */
export function PublishedBar({ post, channels, approvals, went, target, canWrite, onPick }: { post: PostRow; channels: Channel[]; approvals: Comment[]; went: Published | null; target: TargetRow; canWrite: boolean; onPick: (id: string) => void }) {
  const [open, setOpen] = useState<"numbers" | "approval" | null>(null);
  const numbers = useRef<HTMLButtonElement>(null);
  const notes = useRef<HTMLButtonElement>(null);
  const chan = (t: TargetRow) => channels.find((c) => c.id === t.channel_id) ?? null;
  const channel = chan(target);
  const viral = useViral();
  const live = target.status === "published" && !target.deleted_at;
  const m = live ? (went?.results.find((r) => r.targetId === target.id)?.metrics ?? null) : null;
  const seen = m ? seenBy(m) : null;
  const rows = m
    ? [
        ...(seen ? [{ label: seen.label, icon: <Eye />, n: seen.n as number | null }] : []),
        { label: "Likes", icon: <Heart />, n: m.likes },
        { label: "Comments", icon: <MessageCircle />, n: m.comments },
        { label: "Shares", icon: <Share2 />, n: m.shares },
        { label: "Saves", icon: <Bookmark />, n: m.saves },
        { label: "Clicks", icon: <MousePointerClick />, n: m.clicks },
      ].filter((r) => r.n != null)
    : [];
  const hint = (t: TargetRow) => {
    const s = stateOf(t);
    const r = went?.results.find((x) => x.targetId === t.id)?.metrics;
    const v = r ? seenBy(r) : null;
    return s ? s.label : v ? `${fmtNum(v.n)} ${v.label.toLowerCase()}` : undefined;
  };
  const box = "w-64 rounded-lg bg-panel p-1.5 text-[14px] shadow-menu";
  return (
    <>
      {post.post_targets.length > 1 ? (
        <Select<string>
          size="sm"
          ariaLabel="Channel"
          className="max-w-56 min-w-0 max-sm:max-w-16"
          value={target.id}
          onChange={onPick}
          options={post.post_targets.map((t) => {
            const c = chan(t);
            return { value: t.id, label: c?.name ?? "Removed channel", icon: c ? <ChannelFace channel={c} size={18} badge={9} /> : undefined, hint: hint(t) };
          })}
        />
      ) : null}
      <span className="flex-1" />
      {approvals.length ? (
        <IconButton ref={notes} label="Approval notes" aria-haspopup="dialog" aria-expanded={open === "approval"} on={open === "approval"} onClick={() => setOpen(open === "approval" ? null : "approval")}>
          <ClipboardCheck size={16} />
        </IconButton>
      ) : null}
      {canWrite && live && channel && hasNumbers(channel.network) ? (
        <span className="max-sm:hidden">
          <IconButton label="Go viral" aria-pressed={viral} on={viral} onClick={() => setViral(!viral)}>
            <Rocket size={16} />
          </IconButton>
        </span>
      ) : null}
      {m && rows.length ? (
        <IconButton ref={numbers} label="Numbers" aria-haspopup="dialog" aria-expanded={open === "numbers"} on={open === "numbers"} onClick={() => setOpen(open === "numbers" ? null : "numbers")}>
          <ChartNoAxesColumn size={16} />
        </IconButton>
      ) : null}
      {target.url && live ? (
        <IconLink href={target.url} label={`Open on ${channel ? networkOf(channel.network).name : "the network"}`}>
          <ExternalLink size={16} />
        </IconLink>
      ) : null}
      {open === "numbers" && m ? (
        <Floating anchor={numbers} placement="bottom-end" onClose={() => setOpen(null)} role="dialog" aria-label="Numbers" className={box}>
          {rows.map((r) => (
            <p key={r.label} className="flex h-8 items-center gap-2.5 px-2.5 [&_svg]:size-4 [&_svg]:text-muted">
              {r.icon}
              <span className="flex-1">{r.label}</span>
              <span className="font-medium tabular-nums">{fmtNum(r.n)}</span>
            </p>
          ))}
          <p className="px-2.5 pt-1.5 pb-1 text-[12px] text-faint">Updated {fmtDateTime(m.fetchedAt)}</p>
        </Floating>
      ) : null}
      {open === "approval" ? (
        <Floating anchor={notes} placement="bottom-end" onClose={() => setOpen(null)} role="dialog" aria-label="Approval notes" className={`${box} max-h-80 overflow-y-auto`}>
          {approvals.map((c) => (
            <div key={c.id} className="flex flex-col gap-0.5 px-2.5 py-2">
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{c.author_name || "Review link"}</span>
                {c.kind === "approved" ? <Badge tone="green">Approved</Badge> : c.kind === "rejected" ? <Badge tone="red">Changes asked</Badge> : null}
              </span>
              <span className="text-[13px] text-faint">{fmtDateTime(c.created_at)}</span>
              {c.body ? <p className="whitespace-pre-line">{c.body}</p> : null}
            </div>
          ))}
        </Floating>
      ) : null}
    </>
  );
}

export function PublishedPost({
  post,
  channels,
  target,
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
  target: TargetRow;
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
  const [fixing, setFixing] = useState(false);
  const [now] = useState(() => Date.now());
  const { grow, burst } = useGrow();
  const on = useViral();
  const channel = channels.find((c) => c.id === target.channel_id) ?? null;
  const network = channel ? networkOf(channel.network).name : "the network";
  const result = went?.results.find((r) => r.targetId === target.id) ?? null;
  const failed = target.status === "failed" && !target.deleted_at;
  const live = target.status === "published" && !target.deleted_at;
  // Only for the team, never for a client: they'd take the numbers for real.
  const viral = on && canWrite && live && !!channel && hasNumbers(channel.network);
  const settings = target.settings ?? {};
  const file = (id: string) => went?.files.find((f) => f.id === id);
  const filesOf = (ids: string[]) => ids.map(file).filter((f): f is PublishedFile => !!f);
  const files = filesOf(post.media_ids ?? []);
  const canFix = canWrite && post.status === "partial" && failed && !!channel;
  const said = went?.comments.filter((c) => c.targetId === target.id) ?? [];
  const links = target.parts?.filter((x) => x.url) ?? [];
  const waiting = target.deleted_at ? `Deleted on ${network}` : target.status === "pending" || target.status === "publishing" ? `Not on ${network} yet` : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {viral ? (
        <div className="flex min-h-10 shrink-0 items-center gap-2 bg-signal-soft px-5 text-[14px] max-sm:px-3">
          <PartyPopper size={16} className="shrink-0" />
          <span className="min-w-0 flex-1 truncate">Just for fun: made-up numbers</span>
          <button type="button" onClick={() => setViral(false)} className="shrink-0 font-medium underline underline-offset-2">
            Show real ones
          </button>
        </div>
      ) : null}
      {failed && target.unsure ? (
        <UnsureNotice key={target.id} postId={post.id} channelId={target.channel_id} channel={channel} canWrite={canWrite} onDone={onDone} />
      ) : failed && !fixing ? (
        <div role="alert" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 bg-danger-soft px-5 py-2.5 text-[14px] text-danger max-sm:px-3">
          <TriangleAlert size={16} className="shrink-0" />
          <p className="min-w-0 flex-1 wrap-break-word">
            <span className="font-medium">{`Didn't go out on ${network}.`}</span> {target.error}
          </p>
          {canFix ? (
            <Button size="sm" onClick={() => setFixing(true)}>
              <RotateCw />
              Fix and send again
            </Button>
          ) : null}
        </div>
      ) : waiting ? (
        <p className="shrink-0 bg-paper-deep px-5 py-2.5 text-[14px] text-muted">{waiting}</p>
      ) : !failed && (target.error || target.note) ? (
        <p className="shrink-0 bg-signal-pale px-5 py-2.5 text-[14px]">{target.error || target.note}</p>
      ) : null}
      {links.length ? (
        <p className="flex shrink-0 flex-wrap gap-x-3 border-b border-line px-5 py-2 text-[13px]">
          {target.parts.map((x, i) =>
            x.url ? (
              <a key={x.id} href={x.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                Post {i + 2}
              </a>
            ) : null,
          )}
        </p>
      ) : null}
      <div className="flex min-h-0 flex-1">
        <div className={`@container relative min-w-0 flex-1 ${fixing ? "max-lg:hidden" : ""}`}>
          {channel ? (
            <NetworkPage
              key={target.id}
              channel={channel}
              text={target.text ?? post.text}
              title={settings.title?.trim() ?? ""}
              settings={settings}
              files={files}
              gone={!!went && !!post.media_ids?.length && !files.length}
              loading={!went && !!post.media_ids?.length}
              cover={file(settings.cover ?? "") ?? null}
              parts={threadOf(post.thread).map((x) => ({ text: x.text, files: filesOf(x.mediaIds) }))}
              url={live ? target.url : null}
              at={result?.publishedAt ?? null}
              n={viral ? viralNumbers(target.id, result?.metrics ?? null, grow) : live ? (result?.metrics ?? null) : null}
              comments={viral ? [...said, ...capyComments(target.id, now)] : live ? said : []}
              canTalk={canWrite && live}
              onReload={onReload}
            />
          ) : (
            <p className="h-full overflow-y-auto p-6 text-[15px] leading-relaxed whitespace-pre-wrap">{target.text ?? post.text}</p>
          )}
          {viral && burst ? <Hearts key={burst} /> : null}
        </div>
        {fixing && canFix ? (
          <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-line p-5 lg:w-[440px] lg:border-l" aria-label="Fix and send again">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px]">Fix and send again</h3>
              <IconButton
                label="Close"
                align="end"
                onClick={() => {
                  onReset(channel.id);
                  setFixing(false);
                }}
              >
                <X />
              </IconButton>
            </div>
            <p className="rounded-lg bg-danger-soft px-4 py-3 text-[14px] wrap-break-word text-danger">{target.error || `Didn't go out on ${network}`}</p>
            <SendAgain
              post={post}
              channel={channel}
              draft={drafts[channel.id]}
              settings={settingsFor(channel)}
              onDraft={onDraft}
              onDone={onDone}
              onCancel={() => {
                onReset(channel.id);
                setFixing(false);
              }}
            />
          </aside>
        ) : null}
      </div>
    </div>
  );
}

/** Hearts and likes floating up over the post, once. */
function Hearts() {
  const look: [typeof Heart, string][] = [[Heart, "#f91880"], [ThumbsUp, "#0a66c2"], [Heart, "#ff4500"], [PartyPopper, "#e6bd00"]];
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const [Icon, color] = look[i % look.length];
        return (
          <span key={i} className="float-up absolute bottom-0" style={{ left: `${(i * 37 + 6) % 96}%`, color, "--d": `${(i * 53) % 700}ms`, "--x": `${((i * 29) % 80) - 40}px` } as React.CSSProperties}>
            <Icon size={20 + ((i * 7) % 22)} fill={Icon === PartyPopper ? "none" : "currentColor"} />
          </span>
        );
      })}
    </div>
  );
}

/** A channel that didn't get the post: correct it and send it to that channel again. */
function SendAgain({ post, channel, draft, settings, onDraft, onDone, onCancel }: { post: PostRow; channel: Channel; draft?: Draft; settings: React.ReactNode; onDraft: (channelId: string, d: Partial<Draft>) => void; onDone: () => void; onCancel: () => void }) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const send = () =>
    start(async () => {
      setError("");
      const r = await retryFixed(post.id, { channelId: channel.id, text: draft?.text ?? null, settings: draft?.settings ?? {} });
      if (r.error) return setError(r.error);
      onDone();
    });
  return (
    <div className="flex flex-col gap-4">
      <Field label="Text">
        <div className={boxClass}>
          <textarea rows={6} aria-label={`Text for ${channel.name}`} value={draft?.text ?? post.text} onChange={(e) => onDraft(channel.id, { text: e.target.value })} className={`${bareArea} resize-y text-[14px] leading-relaxed`} />
        </div>
      </Field>
      {settings}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {error ? <span className="mr-auto text-[13px] text-danger">{error}</span> : null}
        <Button variant="ghost" disabled={busy} onClick={onCancel}>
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
