"use client";

import { Suspense, use, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Bell as BellIcon, CheckCheck, CheckCircle2, Clock, ExternalLink, Plug, RotateCw, Undo2 } from "lucide-react";
import { Badge, Empty, IconButton, IconLink, timeAgo } from "./ui";
import { Loader } from "./Loader";
import { Floating, HoverTip, type Placement } from "./Floating";
import { ChannelFace } from "./NetworkLogo";
import { tell } from "./Dialogs";
import { markBellSeen, retryGroup } from "@/app/(app)/notifications/actions";
import { switchBrand } from "@/app/(app)/actions";
import type { BellGroup } from "@/lib/notificationGroups";
import { NETWORKS, type NetworkId } from "@/lib/networks";
import { fmtDateTime } from "@/lib/format";
import { read } from "@/lib/read";

// The bell in the sidebar: how many problems need the person, and a panel of recent events with a fix on each row.
// The rows and the count come from src/lib/notificationGroups.ts (one row per cause, so 72 failures are one row).
// The sidebar draws it twice, in the phone row and above Settings on a computer; only the one on screen reloads.

type Feed = { groups: BellGroup[]; unread: number };

/** How often the count reloads while the tab is in view. */
const POLL_MS = 120_000;
/** How long the panel stays open before what it shows counts as seen. */
const SEEN_AFTER_MS = 1500;
const PHONE = "(max-width: 767px)";
/** Above this the pill reads "99+". */
const COUNT_MAX = 99;

const time = (at: string) => Date.parse(at);
const shown = (el: HTMLElement | null) => !!el && el.getClientRects().length > 0;

export function NotificationBell({ initial, brand, rail = false, className }: { initial: Promise<Feed>; brand: string | null; rail?: boolean; className: string }) {
  return (
    <Suspense fallback={<BellRow className={className} rail={rail} count={0} open={false} />}>
      <Bell initial={initial} brand={brand} rail={rail} className={className} />
    </Suspense>
  );
}

function Bell({ initial, brand, rail, className }: { initial: Promise<Feed>; brand: string | null; rail: boolean; className: string }) {
  const first = use(initial);
  // A reload replaces the layout's first answer until the layout sends a new one (a brand or workspace switch).
  const [live, setLive] = useState<{ from: Promise<Feed>; feed: Feed } | null>(null);
  const feed = live && live.from === initial ? live.feed : first;
  // "Seen up to" in this browser, so the pill clears at once without waiting for the next reload.
  const [seen, setSeen] = useState<string | null>(null);
  const count = seen ? feed.groups.filter((g) => g.unread && time(g.at) > time(seen)).length : feed.unread;
  const [open, setOpen] = useState<Placement | null>(null);
  const row = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const from = useRef(initial);
  useEffect(() => {
    from.current = initial;
  }, [initial]);

  const reload = useCallback(async () => {
    const at = from.current;
    try {
      setLive({ from: at, feed: await read("loadBell") });
    } catch {
      /* a missed reload keeps the rows on screen; the next one catches up */
    }
  }, []);

  // Every 2 minutes while the tab is in view (and on coming back to it), only for the copy that's on screen.
  useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      if (shown(row.current)) void reload();
    };
    const start = () => {
      clearInterval(t);
      t = setInterval(tick, POLL_MS);
    };
    const change = () => {
      if (document.visibilityState !== "visible") return clearInterval(t);
      tick();
      start();
    };
    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", change);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", change);
    };
  }, [reload]);

  const markSeen = useCallback(async (at: string) => {
    setSeen((s) => (s && time(s) >= time(at) ? s : at));
    try {
      await markBellSeen(at);
    } catch {
      /* not saved: the count comes back on the next reload, nothing to fix by hand */
    }
  }, []);

  // Open for 1.5 seconds: everything up to the newest row on screen is seen. A reload that brings a newer row starts
  // the wait again, so only rows that were in view that long count.
  const newest = feed.groups[0]?.at ?? null;
  useEffect(() => {
    if (!open || !newest || !count) return;
    const t = setTimeout(() => void markSeen(newest), SEEN_AFTER_MS);
    return () => clearTimeout(t);
  }, [open, newest, count, markSeen]);

  // Moving to another page closes the panel.
  const path = usePathname();
  const [openedOn, setOpenedOn] = useState(path);
  if (open && openedOn !== path) setOpen(null);

  const close = () => {
    // Escape (or anything that closes it while focus is inside) puts focus back on the bell.
    const inside = !!panel.current && panel.current.contains(document.activeElement);
    setOpen(null);
    if (inside) row.current?.focus();
  };
  const toggle = () => {
    if (open) return setOpen(null);
    setOpenedOn(path);
    setOpen(window.matchMedia(PHONE).matches ? "bottom-start" : "right-start");
    void reload();
  };
  // Focus moves into the panel once it's placed, so Tab goes through its rows.
  useEffect(() => {
    if (!open) return;
    const f = requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(f);
  }, [open]);

  const markAll = () => {
    if (!newest) return;
    void markSeen(newest);
    setLive({ from: from.current, feed: { groups: feed.groups.map((g) => (g.unread ? { ...g, unread: false } : g)), unread: 0 } });
  };

  return (
    <>
      <BellRow ref={row} className={className} rail={rail} count={count} open={!!open} onClick={toggle} />
      {open ? (
        <Floating anchor={row} placement={open} onClose={close} role="dialog" aria-label="Notifications" className="w-[380px] max-w-[calc(100vw-16px)] rounded-lg bg-panel shadow-menu">
          <div ref={panel} tabIndex={-1} className="flex max-h-[70dvh] flex-col outline-none">
            <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line pr-1.5 pl-3">
              <h2 className="text-[17px]">Notifications</h2>
              <IconButton label="Mark all read" align="end" onClick={markAll} disabled={!count}>
                <CheckCheck />
              </IconButton>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {feed.groups.length ? (
                <ul className="flex flex-col p-1.5">
                  {feed.groups.map((g) => (
                    <BellItem key={g.key} g={g} brand={brand} seen={seen} onDone={() => void reload()} onLeave={() => setOpen(null)} />
                  ))}
                </ul>
              ) : (
                <Empty compact figure="dish" title="No notifications" />
              )}
            </div>
          </div>
        </Floating>
      ) : null}
    </>
  );
}

/** The sidebar row: the bell, "Notifications" and the blue count (the inbox count's look). */
function BellRow({ ref, className, rail, count, open, onClick }: { ref?: React.Ref<HTMLButtonElement>; className: string; rail: boolean; count: number; open: boolean; onClick?: () => void }) {
  return (
    <button ref={ref} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={onClick} className={`${className} aria-expanded:text-ink`}>
      <span className={`flex size-[26px] shrink-0 items-center justify-center rounded-[3px] transition-colors duration-[var(--duration-instant)] [&_svg]:size-[15px] ${open ? "px-fill text-on-signal" : "bg-panel text-muted shadow-chip group-hover:text-ink"}`}>
        <BellIcon />
      </span>
      <span className="rail:sr-only">Notifications</span>
      {count ? (
        <span
          aria-label={`${count} unread`}
          className="ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center bg-signal px-1.5 font-mono text-[12px] leading-none tracking-normal text-on-signal rail:absolute rail:-top-0.5 rail:-right-0.5 rail:h-4 rail:min-w-4 rail:px-1 rail:text-[11px]"
        >
          {count > COUNT_MAX ? `${COUNT_MAX}+` : count}
        </span>
      ) : null}
      {rail ? <HoverTip text="Notifications" placement="right-start" /> : null}
    </button>
  );
}

const channelOf = (g: BellGroup) => g.channel_name ?? "a channel";

const TITLES: Record<BellGroup["type"], (g: BellGroup) => string> = {
  "post.failed": (g) => (g.count > 1 ? `${g.count} posts to ${channelOf(g)} failed` : `Post to ${channelOf(g)} failed`),
  "channel.reconnect": (g) => (g.resolved ? `${channelOf(g)} was reconnected` : `Reconnect ${channelOf(g)}`),
  "post.in_review": () => "Post waiting for approval",
  "post.rejected": () => "Post sent back",
  "post.approved": () => "Post approved",
  "post.published": (g) => `Posted to ${channelOf(g)}`,
};

const isNetwork = (id: string | null): id is NetworkId => NETWORKS.some((n) => n.id === id);
const APPROVAL_ICON = { "post.in_review": <Clock />, "post.rejected": <Undo2 />, "post.approved": <CheckCircle2 /> } as const;

function Face({ g }: { g: BellGroup }) {
  if (isNetwork(g.network)) return <ChannelFace channel={{ name: g.channel_name ?? "", avatar: null, network: g.network }} size={28} />;
  const icon = g.type in APPROVAL_ICON ? APPROVAL_ICON[g.type as keyof typeof APPROVAL_ICON] : <BellIcon />;
  return <span className="flex size-7 shrink-0 items-center justify-center rounded-[3px] bg-panel text-muted shadow-chip [&_svg]:size-3.5">{icon}</span>;
}

function BellItem({ g, brand, seen, onDone, onLeave }: { g: BellGroup; brand: string | null; seen: string | null; onDone: () => void; onLeave: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const a = g.action;

  const retry = async (postIds: string[], channelId: string) => {
    setBusy(true);
    try {
      const r = await retryGroup(postIds, channelId);
      if (r.failed.length) await tell("Some posts didn't retry", r.failed[0].error);
    } catch (e) {
      await tell("Some posts didn't retry", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      onDone();
    }
  };

  // The calendar and channels show the brand picked in the switcher: move to the row's brand first when one other brand is picked.
  const go = async (href: string) => {
    setBusy(true);
    try {
      if (brand && g.brand_id && g.brand_id !== brand) {
        const r = await switchBrand(g.brand_id);
        if (r.error) return await tell("Couldn't switch brand", r.error);
      }
      onLeave();
      router.push(href);
    } catch (e) {
      await tell("Couldn't switch brand", e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const button = () => {
    if (a?.kind === "retry")
      return (
        <IconButton label={g.count > 1 ? "Retry all" : "Retry"} variant="ghost" align="end" disabled={busy} onClick={() => void retry(a.postIds, a.channelId)}>
          {busy ? <Loader /> : <RotateCw />}
        </IconButton>
      );
    if (a?.kind === "reconnect")
      return (
        <IconButton label="Reconnect" variant="ghost" align="end" disabled={busy} onClick={() => void go("/channels")}>
          {busy ? <Loader /> : <Plug />}
        </IconButton>
      );
    if (a?.kind === "open")
      return (
        <IconButton label="Open" align="end" disabled={busy} onClick={() => void go(`/calendar?post=${encodeURIComponent(a.postId)}`)}>
          {busy ? <Loader /> : <ArrowRight />}
        </IconButton>
      );
    if (a?.kind === "link")
      return (
        <IconLink href={a.url} label="View">
          <ExternalLink />
        </IconLink>
      );
    return null;
  };

  const unread = g.unread && (!seen || time(g.at) > time(seen));
  const title = TITLES[g.type](g);
  const detail = g.reason ?? g.text;
  return (
    <li tabIndex={0} aria-label={unread ? `${title}, unread` : title} className="relative flex gap-3 rounded-md py-2.5 pr-2 pl-4 outline-none focus-visible:shadow-focus">
      {unread ? <span aria-hidden="true" className="absolute top-[22px] left-1.5 size-1.5 bg-signal" /> : null}
      <Face g={g} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="min-w-0 truncate text-[14px] font-medium">{title}</p>
          {g.resolved ? <Badge tone="green">Fixed</Badge> : null}
          <time dateTime={g.at} title={fmtDateTime(g.at)} className="ml-auto shrink-0 text-[12px] text-faint">
            {timeAgo(g.at)}
          </time>
        </div>
        {detail ? <p className="mt-0.5 line-clamp-2 text-[13px] text-muted">{detail}</p> : null}
      </div>
      <div className="flex shrink-0 self-center">{button()}</div>
    </li>
  );
}
