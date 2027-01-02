"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { usePathname } from "next/navigation";
import { BarChart3, Bot, CalendarDays, Check, ChevronsUpDown, FileText, Image as ImageIcon, Inbox, Link2, Lock, LogOut, MessageCircle, PanelLeftClose, PanelLeftOpen, Plug, Settings, Sparkles } from "lucide-react";
import { Avatar, IconButton, Input } from "./ui";
import { Floating, HoverTip } from "./Floating";
import { tell } from "./Dialogs";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { MORE, MoreCard, usePerks } from "./Perks";
import { signOut } from "@/app/login/actions";
import { switchBrand, switchWorkspace } from "@/app/(app)/actions";
import type { Brand } from "@/lib/brands";
import type { PerkKey } from "@/lib/perks";
import type { Role } from "@/lib/session";
import type { BellGroup } from "@/lib/notificationGroups";
import { onInboxCount } from "@/lib/inboxCount";
import { openSupportChat, resumeSupportChat } from "@/lib/supportChat";

/** `perk`: the plan perk a tool needs; its link carries a small lock without it, and still opens. */
const ITEMS: { href: string; label: string; icon: React.ReactNode; client?: boolean; perk?: PerkKey }[] = [
  { href: "/calendar", label: "Calendar", icon: <CalendarDays />, client: true },
  { href: "/inbox", label: "Inbox", icon: <Inbox /> },
  { href: "/channels", label: "Channels", icon: <Plug /> },
  { href: "/agents", label: "Agents", icon: <Bot />, perk: "ai" },
  { href: "/analytics", label: "Analytics", icon: <BarChart3 /> },
  { href: "/reports", label: "Reports", icon: <FileText />, perk: "reports" },
  { href: "/media", label: "Media", icon: <ImageIcon /> },
  { href: "/bio", label: "Link in bio", icon: <Link2 /> },
];

// The sidebar is ruled off from the page by one hairline, with a plus where the lines cross. Each link has its icon in a
// small square: white when closed, dithered yellow when open, like the routes on the homepage. Notifications and Settings
// are at the bottom, above the account.
// On a computer the sidebar collapses to icons (`rail:` classes, set by data-rail on <html>): RailScript in the app
// layout sets it from localStorage before the first paint, so a collapsed sidebar never opens wide first.
const item = "group relative flex h-[38px] shrink-0 items-center max-md:h-11 gap-3 rounded-md px-2 text-[14px] whitespace-nowrap transition-[background-color,color] duration-[var(--duration-instant)] rail:w-10 rail:justify-center rail:self-center rail:px-0 [&_svg]:size-4";
/** The square an icon sits in. */
const tile = "flex size-[26px] shrink-0 items-center justify-center rounded-[3px] transition-colors duration-[var(--duration-instant)] [&_svg]:size-[15px]";
const tileOn = "px-fill text-on-signal";
const tileOff = "bg-panel text-muted shadow-chip group-hover:text-ink";
const itemOn = "text-ink";
const itemOff = "text-muted hover:text-ink";

const RAIL_KEY = "capybaroar:sidebar";
const railOn = () => document.documentElement.dataset.rail === "collapsed";
function watchRail(change: () => void) {
  const seen = new MutationObserver(change);
  seen.observe(document.documentElement, { attributes: true, attributeFilter: ["data-rail"] });
  return () => seen.disconnect();
}
/** Whether the sidebar is collapsed to icons (always false on the server and before hydration). */
const useRail = () => useSyncExternalStore(watchRail, railOn, () => false);

/** Sets the collapsed sidebar from localStorage before the page paints. Rendered once, in the app layout. */
export function RailScript() {
  const js = `try{if(localStorage.getItem(${JSON.stringify(RAIL_KEY)})==="collapsed")document.documentElement.dataset.rail="collapsed"}catch(e){}`;
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}

function toggleRail() {
  const el = document.documentElement;
  const collapse = !railOn();
  if (collapse) el.dataset.rail = "collapsed";
  else delete el.dataset.rail;
  try {
    if (collapse) localStorage.setItem(RAIL_KEY, "collapsed");
    else localStorage.removeItem(RAIL_KEY);
  } catch {
    /* private window or blocked storage: it still collapses, just isn't remembered */
  }
}

/** The inbox badge. The count comes as a promise from the layout, so the page draws first and the badge after. */
function Count({ value }: { value: number | Promise<number> }) {
  const given = typeof value === "number" ? value : use(value);
  // Done and reply on the inbox screen announce the new count, so the badge follows without a page refresh.
  const [live, setLive] = useState<{ from: number | Promise<number>; n: number } | null>(null);
  useEffect(() => onInboxCount((n) => setLive({ from: value, n })), [value]);
  const count = live && live.from === value ? live.n : given;
  if (!count) return null;
  return (
    <span
      aria-label={`${count} open`}
      className="ml-auto inline-flex h-[18px] min-w-[18px] items-center justify-center bg-signal px-1.5 font-mono text-[12px] leading-none tracking-normal text-on-signal rail:absolute rail:-top-0.5 rail:-right-0.5 rail:h-4 rail:min-w-4 rail:px-1 rail:text-[11px]"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

function NavLink({ href, label, icon, count, locked = false }: { href: string; label: string; icon: React.ReactNode; count?: number | Promise<number>; locked?: boolean }) {
  const rail = useRail();
  const path = usePathname();
  const on = path === href || path.startsWith(`${href}/`);
  const ref = useRef<HTMLAnchorElement>(null);
  // Every link prefetches down to the loading screen, so a click shows it at once. The whole page is rendered ahead
  // only for the link someone points at or tabs to; fully prefetching all nine pages on every load (and again after
  // every refresh) kept the server busy rendering pages nobody opened.
  const [warm, setWarm] = useState(false);
  // On a phone the links are one row that scrolls sideways: keep the open page's link in view.
  useEffect(() => {
    if (on && window.matchMedia("(max-width: 767px)").matches) ref.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [on]);
  return (
    <Link ref={ref} href={href} prefetch={warm ? true : null} onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)} aria-current={on ? "page" : undefined} className={`${item} ${on ? itemOn : itemOff}`}>
      <span className={`${tile} ${on ? tileOn : tileOff}`}>{icon}</span>
      <span className="rail:sr-only">{label}</span>
      {count !== undefined ? (
        <Suspense fallback={null}>
          <Count value={count} />
        </Suspense>
      ) : null}
      {locked ? <Lock role="img" aria-label="Locked" className="ml-auto size-3! text-faint rail:hidden" /> : null}
      {rail ? <HoverTip text={label} placement="right-start" /> : null}
    </Link>
  );
}

export type Switcher = { role: Role; brands: Brand[]; brand: string | null; workspaces: { id: string; name: string }[]; workspaceId: string };

type BellFeed = Promise<{ groups: BellGroup[]; unread: number }>;
const NO_BELL: BellFeed = Promise.resolve({ groups: [], unread: 0 });

export function Sidebar({ name, email, workspace, switcher, inbox = 0, bell = NO_BELL }: { name: string; email: string; workspace: string; switcher: Switcher; inbox?: number | Promise<number>; bell?: BellFeed }) {
  const rail = useRail();
  const { plan, canUpgrade } = usePerks();
  useEffect(() => resumeSupportChat({ email, name }), [email, name]);
  const locks = new Set(plan.ahead.flatMap((p) => p.perks.map((k) => k.key)));
  const more = canUpgrade && plan.ahead.length ? <NavLink href={MORE} label="More to try" icon={<Sparkles />} /> : null;
  const help = (
    <button type="button" onClick={() => void openSupportChat({ email, name })} className={`${item} ${itemOff}`}>
      <span className={`${tile} ${tileOff}`}>
        <MessageCircle />
      </span>
      <span className="rail:sr-only">Chat with us</span>
      {rail ? <HoverTip text="Chat with us" placement="right-start" /> : null}
    </button>
  );
  return (
    <aside className="relative z-10 flex shrink-0 flex-col gap-2 border-b border-line bg-paper px-3 pt-2.5 pb-2 md:w-[244px] md:gap-3 md:border-r md:border-b-0 md:pt-0 md:pb-3 rail:w-[64px] rail:px-2">
      {/* The logo, then the brand. On a phone they share one row with the stacked mark; on a computer the wordmark
          sits above the brand, and the collapsed sidebar shows the stacked mark alone. */}
      <div className="flex items-center gap-2 md:flex-col md:items-stretch md:gap-3">
        <div className="flex shrink-0 items-center justify-between md:plus-r md:-mx-3 md:h-[68px] md:border-b md:border-line md:pr-3 md:pl-4 rail:-mx-2 rail:justify-center rail:px-0">
          <Link href="/calendar" aria-label="Capybaroar" className="flex h-9 shrink-0 items-center rounded-md rail:justify-center">
            <Logo variant="stacked" title="" className="size-9 md:hidden rail:block" />
            <Logo variant="wordmark" title="" className="hidden h-[23px] w-auto md:block rail:hidden" />
          </Link>
          <span className="hidden md:flex rail:hidden">
            <IconButton label="Collapse sidebar" align="end" onClick={toggleRail}>
              <PanelLeftClose />
            </IconButton>
          </span>
        </div>
        <BrandSwitcher s={switcher} workspace={workspace} />
      </div>
      <nav aria-label="Main" className="-mx-3 flex gap-1 overflow-x-auto px-3 pb-0.5 [scrollbar-width:none] md:mx-0 md:min-h-0 md:flex-1 md:flex-col md:gap-0.5 md:overflow-y-auto md:px-0 md:pt-1 md:pb-0">
        {ITEMS.filter((n) => switcher.role !== "client" || n.client).map((n) => (
          <NavLink key={n.href} href={n.href} label={n.label} icon={n.icon} count={n.href === "/inbox" ? inbox : undefined} locked={!!n.perk && locks.has(n.perk)} />
        ))}
        {/* Everyone has Settings: people who don't run the workspace get their own account there (two-step sign-in,
            devices, their data, sign out). */}
        <span className="contents md:hidden">
          <NotificationBell initial={bell} brand={switcher.brand} className={`${item} ${itemOff}`} />
          <NavLink href="/settings" label="Settings" icon={<Settings />} />
          {help}
          {more}
        </span>
      </nav>
      <div className="hidden flex-col gap-2 md:flex">
        <MoreCard />
        <div className="flex flex-col gap-0.5">
          {/* Collapsed, the card above becomes one more icon. */}
          <span className="hidden rail:contents">{more}</span>
          <NotificationBell initial={bell} brand={switcher.brand} rail={rail} className={`${item} ${itemOff}`} />
          {help}
          <NavLink href="/settings" label="Settings" icon={<Settings />} />
        </div>
        <div className="flex items-center gap-2 -mx-3 border-t border-line px-4 pt-3 rail:mx-0 rail:flex-col rail:px-0">
          <span title={rail ? `${name}, ${email}` : undefined} className="flex">
            <Avatar label={name} size={28} />
          </span>
          <div className="min-w-0 flex-1 rail:hidden">
            <p className="truncate text-[14px] font-medium">{name}</p>
            <p className="truncate text-[13px] text-muted">{email}</p>
          </div>
          <form action={signOut}>
            <IconButton type="submit" label="Sign out" tip="top" align="end">
              <LogOut size={15} />
            </IconButton>
          </form>
        </div>
        {/* Open, the sidebar collapses from beside the logo; collapsed, it opens from here. */}
        <span className="hidden justify-center rail:flex">
          <IconButton label="Expand sidebar" tip="top" align="start" onClick={toggleRail}>
            <PanelLeftOpen />
          </IconButton>
        </span>
      </div>
    </aside>
  );
}

const MENU = "min-w-56 rounded-lg bg-panel p-1.5 text-[14px] shadow-menu";
const ROW = "flex h-8 w-full items-center gap-2 rounded-sm px-2.5 text-left hover:bg-hover";
/** More brands than this, and the menu gets a search box. */
const SEARCH_FROM = 8;

/** The brand every screen shows, and the workspace when there are several. People with nothing to switch see the
    workspace's name. */
function BrandSwitcher({ s, workspace }: { s: Switcher; workspace: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [busy, start] = useTransition();
  const button = useRef<HTMLButtonElement>(null);
  const manager = s.role === "owner" || s.role === "admin";
  if (!manager && s.brands.length < 2 && s.workspaces.length < 2)
    return (
      <p className="flex h-9 min-w-0 flex-1 items-center text-[14px] font-medium md:flex-none rail:hidden" title={workspace}>
        <span className="truncate">{workspace}</span>
      </p>
    );
  const current = s.brands.find((b) => b.id === s.brand) ?? null;
  const searchable = s.brands.length > SEARCH_FROM;
  const term = searchable ? q.trim().toLowerCase() : "";
  const brands = term ? s.brands.filter((b) => b.name.toLowerCase().includes(term)) : s.brands;
  const pick = (fn: () => Promise<{ error?: string }>) => {
    setOpen(false);
    start(async () => {
      // The switch action revalidates the whole layout, and its answer already carries the new pages: no refresh here.
      const r = await fn();
      if (r.error) await tell("Couldn't switch", r.error);
    });
  };
  return (
    <div className="min-w-0 flex-1 md:w-full md:flex-none rail:flex rail:justify-center">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={busy}
        onClick={() => {
          setQ("");
          setOpen(!open);
        }}
        title={`${workspace}: ${current?.name ?? "All brands"}`}
        className="flex h-10 w-full items-center gap-2 rounded-md bg-panel px-3 text-left text-[14px] shadow-outline transition-shadow hover:shadow-input-hover aria-expanded:shadow-focus disabled:opacity-60 rail:size-10 rail:justify-center rail:px-0"
      >
        {/* The collapsed sidebar has room for one letter. */}
        <span aria-hidden="true" className="hidden rail:block">
          {[...(current?.name ?? "All brands")][0]?.toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate rail:sr-only">{current?.name ?? "All brands"}</span>
        <ChevronsUpDown size={14} className="shrink-0 text-muted rail:hidden" />
      </button>
      {open ? (
        <Floating anchor={button} placement="bottom-start" matchWidth onClose={() => setOpen(false)} role="menu" className={MENU}>
          {searchable ? <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search brands" aria-label="Search brands" className="mb-1 h-8" /> : null}
          <div className="max-h-72 overflow-y-auto">
            {manager && s.brands.length > 1 && !term ? (
              <button type="button" role="menuitem" className={ROW} onClick={() => pick(() => switchBrand("all"))}>
                <span className="flex-1">All brands</span>
                {!current ? <Check size={14} /> : null}
              </button>
            ) : null}
            {brands.map((b) => (
              <button key={b.id} type="button" role="menuitem" className={ROW} onClick={() => pick(() => switchBrand(b.id))}>
                <span className="min-w-0 flex-1 truncate">{b.name}</span>
                {current?.id === b.id ? <Check size={14} /> : null}
              </button>
            ))}
            {term && !brands.length ? <p className="flex h-8 items-center px-2.5 text-muted">No matches</p> : null}
          </div>
          {manager ? (
            <Link href="/settings?tab=brands" role="menuitem" className={`${ROW} mt-1 text-muted`} onClick={() => setOpen(false)}>
              <Settings size={14} />
              Manage brands
            </Link>
          ) : null}
          {s.workspaces.length > 1 ? (
            <div className="mt-1 border-t border-line pt-1">
              <p className="label-mono flex h-6 items-center px-2">Workspaces</p>
              <div className="max-h-48 overflow-y-auto">
                {s.workspaces.map((w) => (
                  <button key={w.id} type="button" role="menuitem" className={ROW} onClick={() => pick(() => switchWorkspace(w.id))}>
                    <span className="min-w-0 flex-1 truncate">{w.name}</span>
                    {w.id === s.workspaceId ? <Check size={14} /> : null}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </Floating>
      ) : null}
    </div>
  );
}
