"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Copy, SearchIcon } from "./Icons";
import { Hairline, type FigureName } from "./Hairline";
import { HoverTip, Tip, useTip } from "./Floating";
import { PixelField } from "./PixelField";

import { fmtDate, fmtDateTime } from "@/lib/format";

// The app's shared parts, in the homepage's language: ruled pages with serif titles, white cards on a hairline ring,
// ink pills that turn yellow, square state marks with mono words. Yellow (`signal`) is the one
// accent, always a fill with ink on it.

/** Load data once, and again when `reload`is called, `key`changes or its page is shown again. */
export function useLoad<T>(fn: () => Promise<T>, key: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => {
    let live = true;
    latest
      .current()
      .then((d) => {
        if (!live) return;
        setData(d);
        setError("");
      })
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [key, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    window.addEventListener("capybaroar:changed", reload);
    return () => window.removeEventListener("capybaroar:changed", reload);
  }, [reload]);
  return { data, error, reload, set: setData };
}

/** Throw a Supabase error so useLoad shows it. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export function timeAgo(iso: string | null) {
  if (!iso) return "—";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const future = diff < 0;
  const s = Math.abs(diff);
  const text =
    s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)}m`: s < 86400 ? `${Math.round(s / 3600)}h`: s < 86400 * 30 ? `${Math.round(s / 86400)}d`: fmtDate(iso);
  if (text === "just now" || text.includes(" ")) return text;
  return future ? `in ${text}`: `${text} ago`;
}

export function when(iso: string) {
  return fmtDateTime(iso);
}

/**
 * A page in the app: a ruled header (a back crumb, the serif title, a count, the section's tabs beside it, actions on
 * the right), an optional toolbar row, then the work area. `flush` pages draw their own body edge to edge (the
 * calendar, the inbox, the agent).
 */
export function Page({
  title,
  count,
  actions,
  toolbar,
  tabs,
  flush = false,
  back,
  crumbs,
  dock,
  onRename,
  children,
}: {
  dock?: React.ReactNode;
  /** Makes the title editable in place: one click to edit, Enter or leaving the box saves, Escape cancels. */
  onRename?: (name: string) => void;
  /** The section's tabs (`TabNav`), drawn beside the title. */
  tabs?: React.ReactNode;
  back?: { label: string; onClick: () => void };
  /** Where this page sits, left to right, before its own title: "Data model / People". */
  crumbs?: { label: string; onClick: () => void }[];
  title: string;
  count?: number | string;
  actions?: React.ReactNode;
  toolbar?: React.ReactNode;
  flush?: boolean;
  children: React.ReactNode;
}) {
  const trail = [...(back ? [back] : []), ...(crumbs ?? [])];
  return (
    <div className="flex h-full min-h-0 flex-col bg-paper">
      <header className="relative z-[5] flex min-h-14 shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line bg-paper px-4 py-2 md:min-h-[68px] md:px-6">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1">
          {trail.map((c, i) => (
            <span key={`${i}:${c.label}`} className="contents">
              <button type="button" onClick={c.onClick} className="min-w-0 truncate rounded-sm px-1 py-0.5 text-[14px] text-muted transition-colors hover:bg-hover hover:text-ink">
                {c.label}
              </button>
              <span className="text-light">/</span>
            </span>
          ))}
          <span className="flex min-w-0 items-baseline gap-2.5">
            {onRename ? (
              <EditableTitle title={title} onRename={onRename} />
            ) : (
              <h1 aria-current="page" className="truncate text-[27px] leading-[1.25]">
                {title}
              </h1>
            )}
            {count != null ? <span className="font-mono text-[13px] text-faint">{count}</span> : null}
          </span>
        </nav>
        {tabs ? <div className="flex max-w-full min-w-0 items-center">{tabs}</div> : null}
        {actions ? <div data-head-actions="" className="ml-auto flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">{actions}</div> : null}
      </header>
      {toolbar ? <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-paper px-4 py-1.5 md:px-6">{toolbar}</div> : null}
      <div className={`min-h-0 flex-1 overflow-auto ${flush ? "" : "p-4 md:p-6"}`}>{children}</div>
      {dock}
    </div>
  );
}

function EditableTitle({ title, onRename }: { title: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const done = () => {
    const v = (draft ?? "").trim();
    setDraft(null);
    if (v && v !== title) onRename(v);
  };
  if (draft != null)
    return (
      <input
        autoFocus
        aria-label="Name"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={done}
        onKeyDown={(e) => (e.key === "Enter" ? done() : e.key === "Escape" ? setDraft(null) : null)}
        className="h-10 w-[min(480px,60vw)] rounded-md bg-panel px-2 font-serif text-[24px] font-light shadow-focus outline-none"
      />
    );
  return (
    <h1 aria-current="page" className="min-w-0">
      <button type="button" title="Rename" onClick={() => setDraft(title)} className="max-w-full truncate rounded-sm text-left text-[27px] leading-[1.25] font-light decoration-line-strong decoration-1 underline-offset-4 hover:underline">
        {title}
      </button>
    </h1>
  );
}

/** A card: white on a hairline ring. `frame` gives the one frame a screen is about a deeper shadow. */
export function Panel({ children, className = "", frame = false }: { children: React.ReactNode; className?: string; frame?: boolean }) {
  return <div className={`rounded-lg bg-panel ${frame ? "shadow-hover" : "shadow-card"} ${className}`}>{children}</div>;
}

/** A card's header bar: its name, a count, and room for actions on the right. */
export function CardHead({ label, icon, count, children }: { label: string; icon?: React.ReactNode; count?: number | string; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-4 py-2">
      {icon ? <span className="flex shrink-0 text-muted [&_svg]:size-4">{icon}</span> : null}
      <h2 className="min-w-0 truncate text-[18px]">{label}</h2>
      {count != null ? <span className="text-[13px] text-muted tabular-nums">{count}</span> : null}
      {children ? <div className="ml-auto flex flex-wrap items-center gap-1.5">{children}</div> : null}
    </div>
  );
}

/** A list inside a card: rows with hairlines between them. */
export function Rows({ children, className = "", label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <div role={label ? "list" : undefined} aria-label={label} className={`divide-y divide-line overflow-hidden rounded-lg bg-panel shadow-card ${className}`}>
      {children}
    </div>
  );
}

/**
 * One row of a list: a picture or icon, a name with a gray line under it, and its controls on the right. The name
 * keeps room for itself, so on a phone the controls wrap under it instead of squeezing it.
 */
export function Row({ lead, title, sub, children, className = "", top = false }: { lead?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode; className?: string; top?: boolean }) {
  return (
    <div className={`flex min-h-14 flex-wrap gap-x-3 gap-y-2 px-4 py-2.5 ${top ? "items-start" : "items-center"} ${className}`}>
      {lead ? <span className={`flex shrink-0 items-center ${top ? "mt-0.5" : ""}`}>{lead}</span> : null}
      <div className="min-w-[10rem] flex-1">
        <div className="truncate text-[14px] font-medium">{title}</div>
        {sub ? <div className="text-[13px] text-muted">{sub}</div> : null}
      </div>
      {children ? <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-1">{children}</div> : null}
    </div>
  );
}

/** The square tile an icon sits on at the start of a `Row`. */
export function RowIcon({ children, danger = false }: { children: React.ReactNode; danger?: boolean }) {
  return <span className={`flex size-8 shrink-0 items-center justify-center rounded-xs [&_svg]:size-4 ${danger ? "bg-tone-red text-white" : "bg-panel text-ink shadow-chip"}`}>{children}</span>;
}

/** The title of a settings pane or a big section: the name, one gray line, and actions on the right. */
export function PaneHead({ title, line, children }: { title: string; line?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="text-[27px] leading-tight">{title}</h2>
        {line ? <p className="mt-1 text-[14px] text-muted">{line}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}

/** When a part of a screen arrives after the ones before it: the nth thing in a group with class `rise` waits its turn. */
export const late = (n: number) => ({ "--d": `${n * 45}ms` }) as React.CSSProperties;

/** The field of marks behind a whole page: it reaches over the page's padding to its edges. */
export function Backdrop() {
  return (
    <span aria-hidden="true" className="absolute! -inset-4 overflow-hidden md:-inset-6">
      <PixelField />
    </span>
  );
}

/** Nothing to show yet: one figure, a serif title, one line and the button that makes the first one, over a field of
 *  marks. The figure moves by itself one time, then answers the pointer. `compact` is for a section inside a page,
 *  `small` for a card or a popup. */
export function Empty({ title, children, figure = "loupe", action, compact = false, small = false }: { title: string; children?: React.ReactNode; figure?: FigureName; action?: React.ReactNode; compact?: boolean; small?: boolean }) {
  return (
    <section data-field="" className={`relative flex flex-col items-center justify-center text-center [&>*]:relative ${small ? "px-4 py-4" : compact ? "px-6 py-10" : "min-h-[calc(100dvh-200px)] px-6 py-10 md:min-h-[calc(100dvh-117px)]"}`}>
      {small || compact ? null : <Backdrop />}
      <Hairline name={figure} walk="once" className={small ? "max-w-[120px]" : compact ? "max-w-[190px]" : "max-w-[270px]"} />
      <h2 className={`rise ${small ? "mt-1 text-[17px] text-muted" : "mt-3 text-[21px]"}`} style={late(0)}>
        {title}
      </h2>
      {children ? (
        <div className="rise mt-1 max-w-sm text-[14px] text-balance text-muted" style={late(1)}>
          {children}
        </div>
      ) : null}
      {action ? (
        <div className="rise mt-5 flex flex-wrap items-center justify-center gap-2" style={late(2)}>
          {action}
        </div>
      ) : null}
    </section>
  );
}

/** A small "i" with a tooltip that wraps, for a short recommendation next to a setting. */
export function Hint({ text, align = "center" }: { text: string; align?: "center" | "end" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const tip = useTip(0);
  return (
    <span ref={ref} {...tip.handlers} tabIndex={0} aria-label={text} className="relative inline-flex size-4 shrink-0 cursor-help items-center justify-center text-faint outline-none hover:text-ink focus-visible:text-ink">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </svg>
      {tip.on ? <Tip anchor={ref} text={text} placement={align === "end" ? "top-end" : "top"} wrap /> : null}
    </span>
  );
}

/** A real error, in a soft red box with a red edge. */
export function ErrorNote({ message, className = "" }: { message: string; className?: string }) {
  return message ? (
    <p role="alert" className={`rounded-md bg-danger-soft px-3.5 py-2.5 text-[14px] text-danger shadow-[inset_3px_0_0_var(--red-9)] ${className}`}>
      {message}
    </p>
  ) : null;
}

export function Notice({ message, className = "" }: { message: string; className?: string }) {
  return message ? (
    <p role="status" className={`rounded-md bg-success-soft px-3.5 py-2.5 text-[14px] text-success shadow-[inset_3px_0_0_var(--green-9)] ${className}`}>
      {message}
    </p>
  ) : null;
}

/**
 * The skeleton while a screen loads, in the shape of what's coming, so nothing jumps when the data lands: `rows` for
 * a short list, `table` for a list screen (a header row, then rows of cells), `record` for a record page (a header,
 * then fields beside the activity). The bars breathe (opacity only).
 */
export function Loading({ shape = "rows" }: { shape?: "rows" | "table" | "record" } = {}) {
  if (shape === "table")
    return (
      <div className="px-5 py-4" role="status" aria-label="Loading">
        <div className="mb-3 flex items-center gap-2">
          <span className="bone h-8 w-56 rounded-md" />
          <span className="bone ml-auto h-8 w-24 rounded-full" />
        </div>
        <div className="flex h-9 items-center gap-6 border-b border-line">
          {[28, 16, 14, 12, 10].map((w, i) => (
            <span key={i} className="bone h-2.5" style={{ width: `${w}%` }} />
          ))}
        </div>
        {Array.from({ length: 12 }, (_, r) => (
          <div key={r} className="flex h-10 items-center gap-6 border-b border-line-light" style={{ opacity: 1 - r * 0.06 }}>
            <span className="flex items-center gap-2" style={{ width: "28%" }}>
              <span className="bone size-5 shrink-0 rounded-full" />
              <span className="bone h-2.5" style={{ width: `${55 + ((r * 13) % 35)}%` }} />
            </span>
            {[16, 14, 12, 10].map((w, i) => (
              <span key={i} className="bone h-2.5" style={{ width: `${w - ((r + i) % 3) * 2}%` }} />
            ))}
          </div>
        ))}
      </div>
    );
  if (shape === "record")
    return (
      <div className="p-5" role="status" aria-label="Loading">
        <div className="mb-6 flex items-center gap-3">
          <span className="bone size-10 shrink-0 rounded-full" />
          <span className="space-y-2">
            <span className="bone block h-3.5 w-48" />
            <span className="bone block h-2.5 w-28" />
          </span>
        </div>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-4">
            {Array.from({ length: 7 }, (_, i) => (
              <div key={i} className="flex items-center gap-4">
                <span className="bone h-2.5 w-24" />
                <span className="bone h-2.5" style={{ width: `${30 + ((i * 11) % 30)}%` }} />
              </div>
            ))}
          </div>
          <div className="space-y-5">
            <div className="flex gap-4 border-b border-line pb-3">
              {[14, 12, 16, 10, 10].map((w, i) => (
                <span key={i} className="bone h-2.5" style={{ width: `${w}%` }} />
              ))}
            </div>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="space-y-2">
                <span className="bone block h-2.5 w-1/3" />
                <span className="bone block h-2.5 w-4/5" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );

  return (
    <div className="space-y-2.5 p-5" role="status" aria-label="Loading">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="bone h-10 rounded-md" style={{ opacity: 1 - i * 0.16, animationDelay: `${i * 0.1}s` }} />
      ))}
    </div>
  );
}

export type ButtonVariant = "primary" | "ghost" | "plain" | "danger" | "destroy";
export type ButtonSize = "sm" | "md" | "lg";

/** On a touch screen, a pill's tap area grows to 44px tall without changing how it looks. */
const tapTall = "relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2 pointer-coarse:after:content-['']";
/** The same for a round 32px icon button: 44px tall. It stays 32px wide, so icon buttons side by side (Rename,
 *  Delete) never take each other's taps. */
const tapRound = "pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1.5 pointer-coarse:after:content-['']";

/** The look of a button, for a link that acts as one (`LinkButton`). */
export function buttonLook(variant: ButtonVariant, size: ButtonSize) {
  const look =
    variant === "primary"
      ? "bg-brand text-white hover:bg-brand-hover hover:text-on-signal"
      : variant === "ghost"
        ? "bg-panel text-ink shadow-outline hover:shadow-pill"
        : variant === "danger"
          ? "bg-panel text-danger shadow-outline hover:bg-danger-soft"
          : variant === "destroy"
            ? "bg-danger text-white hover:brightness-110"
            : "text-body hover:bg-hover hover:text-ink";
  // lg: a full-size tap target (44px), for the one action on a signed-out card or a phone screen.
  const box = { sm: "h-[30px] px-3.5 text-[13px] [&_svg]:size-3.5", md: "h-9 px-[18px] text-[14px] [&_svg]:size-4", lg: "h-11 px-6 text-[15px] [&_svg]:size-4" }[size];
  return `inline-flex max-w-full min-w-0 shrink-0 items-center justify-center gap-2 rounded-full leading-none whitespace-nowrap transition-[background-color,box-shadow,color,opacity,scale] duration-[var(--duration-fast)] ease-[var(--ease-spring)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 ${tapTall} ${box} ${look}`;
}

/** Buttons are pills: primary is the one ink action on a view (blue under the pointer), ghost is secondary, plain is
 *  tertiary, danger is a red word on white, destroy the red button that confirms a delete. */
export function Button({ variant = "primary", size = "md", className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { ref?: React.Ref<HTMLButtonElement>; variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type="button" {...props} className={`${buttonLook(variant, size)} ${className}`} />;
}

/** A link that looks like a button. `external` opens another site in a new tab. */
export function LinkButton({ href, variant = "primary", size = "md", external = false, className = "", children, ...rest }: { href: string; variant?: ButtonVariant; size?: ButtonSize; external?: boolean; className?: string; children: React.ReactNode; "aria-label"?: string; title?: string }) {
  const cls = `${buttonLook(variant, size)} ${className}`;
  if (external)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls} {...rest}>
        {children}
      </a>
    );
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}

export type Tone = "gray" | "brand" | "violet" | "green" | "amber" | "red" | "turquoise" | "sky" | "pink" | "yellow";
// A state is a square in its color and a word in mono. Gray is a plain word.
const TONES: Record<Tone, string> = {
  gray: "bg-tone-gray",
  brand: "bg-signal-strong",
  violet: "bg-tone-violet",
  green: "bg-tone-green",
  amber: "bg-tone-amber",
  red: "bg-tone-red",
  turquoise: "bg-tone-turquoise",
  sky: "bg-tone-sky",
  pink: "bg-tone-pink",
  yellow: "bg-tone-yellow",
};

/** A record's state: a colored square and a mono word. `dot` gives a gray one its square too. */
export function Badge({ children, tone = "gray", dot = false }: { children: React.ReactNode; tone?: Tone; dot?: boolean }) {
  return (
    <span className="inline-flex h-[22px] w-fit shrink-0 items-center gap-2 bg-shell-deep px-2 font-mono text-[12px] leading-none tracking-normal whitespace-nowrap text-ink">
      {dot || tone !== "gray" ? <span className={`size-[7px] ${TONES[tone]}`} /> : null}
      {children}
    </span>
  );
}

const initialsOf = (label: string) =>
  label
    .replace(/@.*/, "")
    .split(/[\s._\-–—]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

// Without a picture, people and accounts get their initials on one of four grounds, picked by the name.
const GROUNDS = ["bg-ink text-white", "bg-signal-soft text-signal-ink", "bg-signal text-on-signal", "bg-chip text-ink"];
const groundOf = (label: string) => GROUNDS[[...label].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % GROUNDS.length]!;

/** A round avatar with initials, for people. */
export function Avatar({ label, size = 24 }: { label: string; size?: number }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-mono font-medium tracking-normal ${groundOf(label)}`} style={{ width: size, height: size, fontSize: Math.max(9, size * 0.36) }}>
      {initialsOf(label)}
    </span>
  );
}

/** Someone's picture from a network, or their initials when there is none or its link stopped working (networks'
 *  picture links expire). `fallback` replaces the initials. */
export function Photo({ src, label, size = 24, fallback }: { src: string | null | undefined; label: string; size?: number; fallback?: React.ReactNode }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (!src || broken === src) return fallback ?? <Avatar label={label} size={size} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // A picture that failed before the page was ready never fires onError again: check it once it's in.
      ref={(el) => {
        if (el?.complete && !el.naturalWidth) setBroken(src);
      }}
      src={src}
      alt=""
      decoding="async"
      referrerPolicy="no-referrer"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      onError={() => setBroken(src)}
      className="shrink-0 rounded-full object-cover"
    />
  );
}

/** A search box: the input look with a magnifier. */
export function Search({ value, onChange, placeholder, className = "w-64" }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={`flex h-9 max-w-full items-center gap-2 rounded-md bg-panel px-3 text-muted shadow-input transition-shadow hover:shadow-input-hover focus-within:shadow-focus ${className}`}>
      <SearchIcon size={14} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-faint" />
    </label>
  );
}

/** A section's tabs, each its own address: words beside the page title, the open one on a dashed blue line. */
export function TabNav<T extends string>({ value, tabs, onChange, label }: { value: T; tabs: { value: T; label: string; icon?: React.ReactNode; count?: number }[]; onChange: (v: T) => void; label: string }) {
  return (
    <nav className="flex max-w-full min-w-0 items-center gap-5 overflow-x-auto [scrollbar-width:none] md:-my-2" aria-label={label}>
      {tabs.map((t) => {
        const on = value === t.value;
        return (
          <button
            key={t.value}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => onChange(t.value)}
            className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 text-[14px] whitespace-nowrap transition-colors duration-[var(--duration-fast)] md:h-[67px] [&_svg]:size-4 ${on ? "dash-b text-ink" : "text-muted hover:text-ink"}`}
          >
            {t.icon}
            {t.label}
            {t.count != null ? <span className="font-mono text-[12px] text-faint">{t.count}</span> : null}
          </button>
        );
      })}
    </nav>
  );
}

/** Where the picked child sits, so a thumb can slide to it. */
function useSlide(index: number, deps: unknown[]) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = box.current?.querySelectorAll<HTMLElement>("[data-slide]")[index];
    setAt(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, ...deps]);
  return { box, at };
}

/** A row of choices where one is picked: a pill track with a white pill thumb that slides to the pick. `icons` shows
 *  each choice as its icon with the name in a tooltip: "all" of them, or all but the "picked" one, which keeps its name. */
export function Segmented<T extends string>({ value, options, onChange, label, size = "md", icons }: { icons?: "all" | "picked"; value: T; options: { value: T; label: string; icon?: React.ReactNode; count?: number; disabled?: boolean }[]; onChange: (v: T) => void; label?: string; size?: "sm" | "md" }) {
  const { box, at } = useSlide(
    options.findIndex((o) => o.value === value),
    [options.map((o) => o.label).join(), size],
  );
  const sm = size === "sm";
  return (
    <div ref={box} role="radiogroup" aria-label={label} className={`relative inline-flex w-fit max-w-full shrink-0 items-center gap-0.5 overflow-x-auto rounded-full bg-chip [scrollbar-width:none] ${sm ? "h-8 p-[3px]" : "h-9 p-1"}`}>
      {at ? (
        <span
          aria-hidden="true"
          className={`absolute left-0 rounded-full bg-panel shadow-chip transition-[transform,width] duration-[var(--duration-normal)] ease-[var(--ease-out)] ${sm ? "top-[3px] bottom-[3px]" : "top-1 bottom-1"}`}
          style={{ width: at.width, transform: `translateX(${at.left}px)` }}
        />
      ) : null}
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            data-slide=""
            type="button"
            role="radio"
            aria-checked={on}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            aria-label={o.label}
            className={`${tapTall} inline-flex shrink-0 items-center gap-1.5 rounded-full ${icons === "all" || (icons === "picked" && !on) ? "px-2" : "px-3"} text-[13px] whitespace-nowrap transition-colors duration-[var(--duration-normal)] disabled:opacity-45 [&_svg]:size-3.5 ${sm ? "h-[26px]" : "h-7"} ${on ? "text-ink" : "text-muted hover:text-ink"} ${at ? "" : on ? "bg-panel shadow-chip" : ""}`}
          >
            {o.icon}
            {icons === "all" || (icons === "picked" && !on) ? <HoverTip text={o.label} /> : o.label}
            {o.count != null ? <span className="tabular-nums opacity-60">{o.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/**
 * A chip that can be picked: channel filters, channels to post to, a suggested time. A pill; picked,
 * it turns pale blue with a blue ring. `lg` fits a channel's picture.
 */
export function Chip({ on, size = "md", dashed = false, className = "", children, ...props }: React.ComponentProps<"button"> & { on?: boolean; size?: "sm" | "md" | "lg"; dashed?: boolean }) {
  const box = size === "sm" ? "h-7 gap-1.5 px-2.5 text-[13px]" : size === "lg" ? "h-10 gap-2 pr-3.5 pl-1.5 text-[14px]" : "h-8 gap-1.5 px-3 text-[13px]";
  const look = dashed
    ? "border border-dashed border-line-strong text-muted hover:border-ink/40 hover:text-ink"
    : on
      ? "bg-signal-soft text-ink shadow-picked"
      : "bg-panel text-body shadow-chip hover:text-ink hover:shadow-pill";
  return (
    <button
      type="button"
      aria-pressed={props.role || props["aria-expanded"] !== undefined || on == null ? undefined : on}
      {...props}
      className={`inline-flex max-w-full shrink-0 items-center rounded-full whitespace-nowrap transition-[background-color,box-shadow,color,opacity,scale] duration-[var(--duration-fast)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 [&_svg]:shrink-0 ${tapTall} ${box} ${look} ${className}`}
    >
      {children}
    </button>
  );
}

/** A table header cell. */
export function Th({ icon, children, className = "" }: { icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <th className={`sticky top-0 z-10 h-10 border-b border-line bg-panel px-3 text-left text-[13px] font-normal whitespace-nowrap text-muted ${className}`}>
      <span className="inline-flex items-center gap-1">
        {icon ? <span className="text-muted [&_svg]:size-4">{icon}</span> : null}
        {children}
      </span>
    </th>
  );
}

export function Td({ children, className = "", ...rest }: React.TdHTMLAttributes<HTMLTableCellElement> & { children: React.ReactNode; className?: string }) {
  return (
    <td {...rest} className={`border-b border-line-light px-3 py-2 text-[14px] ${className}`}>
      {children}
    </td>
  );
}

export type StatCard = { label: string; icon?: React.ReactNode; value: React.ReactNode; note?: React.ReactNode; tone?: "red" | "green" | "amber" };

/** The key numbers on a screen: one ruled strip, each cell a label, a big serif number and an optional line under it. */
export function StatCards({ cards, className = "" }: { cards: StatCard[]; className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-line shadow-card ${cards.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"} ${className}`}>
      {cards.map((c) => (
        <div key={c.label} className="flex min-w-0 flex-col gap-1.5 bg-panel px-5 py-4 last:odd:col-span-2 break-inside-avoid lg:last:odd:col-span-1">
          <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted [&_svg]:size-3.5 [&_svg]:shrink-0">
            {c.icon}
            <span className="truncate">{c.label}</span>
          </span>
          <span className={`truncate font-serif text-[38px] leading-[1.1] font-light tracking-[-0.02em] ${c.tone === "red" ? "text-danger" : c.tone === "green" ? "text-success" : c.tone === "amber" ? "text-warning" : ""}`}>{c.value}</span>
          {c.note !== undefined ? <span className="min-h-4 truncate font-mono text-[12px] text-faint">{c.note}</span> : null}
        </div>
      ))}
    </div>
  );
}

/** How much of something is used: a row of blocks, `value` from 0 to 1. */
export function Meter({ value, tone, size = 6, label, className = "" }: { value: number; tone?: "red" | "amber" | "green"; size?: number; label?: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <span
      role={label ? "meter" : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(v * 100) : undefined}
      aria-hidden={label ? undefined : true}
      className={`blocks ${className}`}
      style={{ "--on": v, "--size": `${size}px`, ...(tone ? { "--tone": `var(--${tone === "amber" ? "orange" : tone}-9)` } : {}) } as React.CSSProperties}
    />
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-panel px-1 py-0.5 font-mono text-[11px] leading-none text-muted shadow-chip">{children}</kbd>;
}

/** A square button that is only an icon. The label shows as a tooltip on hover and keyboard focus, and is read by screen readers. */
export function IconButton({
  label,
  variant = "plain",
  tip = "bottom",
  align = "center",
  className = "",
  children,
  on: picked = false,
  ref: outer,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { ref?: React.Ref<HTMLButtonElement>; label: string; variant?: "primary" | "ghost" | "plain"; tip?: "top" | "bottom"; align?: "center" | "start" | "end"; on?: boolean }) {
  const look = picked
    ? "bg-signal-soft text-signal-ink"
    : variant === "primary"
      ? "bg-brand text-white hover:bg-brand-hover hover:text-on-signal"
      : variant === "ghost"
        ? "bg-panel text-muted shadow-outline hover:text-ink hover:shadow-pill"
        : "text-muted hover:bg-hover hover:text-ink";
  const ref = useRef<HTMLButtonElement>(null);
  const hover = useTip();
  const at = `${tip}${align === "center" ? "" : `-${align}`}` as "top" | "bottom" | "top-start" | "top-end" | "bottom-start" | "bottom-end";
  // Our tooltip handlers run first, then the caller's own.
  const on = (k: keyof typeof hover.handlers) => (e: never) => {
    (hover.handlers[k] as (e: unknown) => void)(e);
    (props[k] as ((e: unknown) => void) | undefined)?.(e);
  };
  // The tooltip needs the button, and so may the caller (a menu that opens under it).
  const both = (el: HTMLButtonElement | null) => {
    ref.current = el;
    if (typeof outer === "function") outer(el);
    else if (outer) outer.current = el;
  };
  return (
    <button
      type="button"
      {...props}
      ref={both}
      onPointerEnter={on("onPointerEnter")}
      onPointerLeave={on("onPointerLeave")}
      onPointerDown={on("onPointerDown")}
      onFocus={on("onFocus")}
      onBlur={on("onBlur")}
      aria-label={label}
      className={`relative inline-flex size-8 shrink-0 items-center justify-center ${variant === "plain" ? "rounded-sm" : "rounded-full"} transition-[background-color,color,box-shadow,scale] duration-[var(--duration-fast)] ease-[var(--ease-spring)] active:scale-[0.94] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 ${tapRound} ${look} ${className}`}>
      {children}
      {hover.on && !props.disabled ? <Tip anchor={ref} text={label} placement={at} /> : null}
    </button>
  );
}

/** An icon that opens a link in a new tab (a post on its network, the docs, a live page), with a tooltip. */
export function IconLink({ href, label, children, className = "" }: { href: string; label: string; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const hover = useTip();
  return (
    <a
      ref={ref}
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      {...hover.handlers}
      className={`relative inline-flex size-8 shrink-0 items-center justify-center rounded-sm text-muted transition-[background-color,color,scale] duration-[var(--duration-fast)] hover:bg-hover hover:text-ink active:scale-[0.94] [&_svg]:size-4 ${tapRound} ${className}`}
    >
      {children}
      {hover.on ? <Tip anchor={ref} text={label} placement="bottom" /> : null}
    </a>
  );
}

/** The one look for a text box: 8px corners, a hairline ring, a blue one on focus. `inputLook` has no
 *  width, for boxes that set their own (a time, a date). */
export const inputLook = "h-9 rounded-md bg-panel px-3 text-[14px] text-ink shadow-input outline-none transition-shadow duration-[var(--duration-fast)] placeholder:text-faint hover:shadow-input-hover focus:shadow-focus disabled:bg-paper disabled:text-muted disabled:shadow-none";
export const inputClass = `${inputLook} w-full`;
export const areaClass = "w-full rounded-md bg-panel px-3 py-2 text-[14px] text-ink shadow-input outline-none transition-shadow duration-[var(--duration-fast)] placeholder:text-faint hover:shadow-input-hover focus:shadow-focus disabled:bg-paper disabled:text-muted disabled:shadow-none";
/** A box that holds a text area with a bar of tools above or below it (the composer, a reply, the agent's prompt).
 *  The text area inside takes `bareArea`: no box of its own. */
export const boxClass = "overflow-hidden rounded-lg bg-panel shadow-input transition-shadow duration-[var(--duration-fast)] focus-within:shadow-focus";
export const bareArea = "block w-full resize-none bg-transparent px-3 py-2.5 text-[14px] text-ink outline-none placeholder:text-faint disabled:text-muted";

/** `touch` makes the box 44px tall on a phone (signed-out forms, where it is the main thing on screen). */
export function Input({ className = "", touch = false, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { ref?: React.Ref<HTMLInputElement>; touch?: boolean }) {
  return <input {...props} className={`${inputClass} ${touch ? "max-sm:h-11" : ""} ${className}`} />;
}

export function TextArea({ className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: React.Ref<HTMLTextAreaElement> }) {
  return <textarea {...props} className={`${areaClass} ${className}`} />;
}

const FIELD_LABEL = "flex items-center gap-1.5 text-[13px] text-muted [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted";

/** A label over its control, with an optional icon before it. `aside` sits on the right of the label; `row` puts them side by side. */
export function Field({ label, icon, aside, row = false, children }: { label: string; icon?: React.ReactNode; aside?: React.ReactNode; row?: boolean; children: React.ReactNode }) {
  if (row)
    return (
      <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[160px_1fr] sm:gap-3">
        <span className={FIELD_LABEL}>
          {icon}
          {label}
        </span>
        <div className="min-w-0">{children}</div>
      </div>
    );
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-5 items-center gap-2">
        <span className={`flex-1 ${FIELD_LABEL}`}>
          {icon}
          {label}
        </span>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** An on/off switch: a square thumb in a square track, dithered blue when on. */
export function Switch({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-5 w-9 shrink-0 rounded-xs transition-colors pointer-coarse:after:absolute pointer-coarse:after:-inset-3 pointer-coarse:after:content-[''] duration-[var(--duration-normal)] disabled:cursor-not-allowed disabled:opacity-45 ${on ? "px-fill" : "bg-line-strong"}`}>
      <span className={`absolute top-0.5 left-0.5 size-4 rounded-[1px] bg-white transition-transform duration-[var(--duration-normal)] ease-[var(--ease-spring)] ${on ? "translate-x-4" : ""}`} />
    </button>
  );
}

/** A checkbox, one size and the blue. It can show "some picked" with `indeterminate`. */
export function Checkbox({ checked, indeterminate = false, onChange, label, disabled, className = "" }: { checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void; label?: string; disabled?: boolean; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate && !checked;
  }, [indeterminate, checked]);
  return <input ref={ref} type="checkbox" aria-label={label} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} onClick={(e) => e.stopPropagation()} className={`size-4 shrink-0 cursor-pointer accent-signal disabled:cursor-not-allowed ${className}`} />;
}

/** Copies text, then shows a check for a moment. */
export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1500);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <IconButton label={done ? "Copied" : label} onClick={() => void navigator.clipboard.writeText(text).then(() => setDone(true))}>
      {done ? <Check size={15} /> : <Copy size={15} />}
    </IconButton>
  );
}

/** A label, a value to copy in a quiet well, and the copy button: an address, a key, a command. Sits in `Rows`. */
export function CopyField({ label, value, copyLabel }: { label: string; value: string; copyLabel?: string }) {
  return (
    <div className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
      <span className="w-24 shrink-0 text-[13px] text-muted">{label}</span>
      <code className="min-w-[12rem] flex-1 rounded-sm bg-shell-deep px-2.5 py-1.5 font-mono text-[13px] wrap-anywhere">{value}</code>
      <CopyButton text={value} label={copyLabel ?? `Copy ${label}`} />
    </div>
  );
}
