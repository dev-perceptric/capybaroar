"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { ChevronDown, MoreHorizontal } from "lucide-react";
import { Floating, type Placement } from "./Floating";
import { Button, IconButton, buttonLook } from "./ui";

// The app's one menu: rows of an icon and a short label, opened from a button. The less used actions of a screen live
// here, so the screen itself shows only what most people need. Arrow keys move, Escape closes and hands focus back.

const Close = createContext<() => void>(() => {});

/** The menu's floating box, for a trigger of your own (`anchor`). */
export function MenuBox({ anchor, onClose, placement = "bottom-end", label, className = "min-w-52", children }: { anchor: React.RefObject<HTMLElement | null>; onClose: () => void; placement?: Placement; label: string; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // Focus moves in, so the arrow keys work at once and Tab starts from the menu, and goes back where it was.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = box.current;
    // A frame later: until it's placed it's hidden, and hidden things can't take focus.
    const frame = requestAnimationFrame(() => el?.querySelector<HTMLElement>("[data-menu]")?.focus({ preventScroll: true }));
    return () => {
      cancelAnimationFrame(frame);
      const now = document.activeElement;
      if (before?.isConnected && (!now || now === document.body || el?.contains(now))) before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <Floating anchor={anchor} placement={placement} onClose={onClose} innerRef={box} className={`rounded-lg bg-panel text-[13px] shadow-menu ${className}`}>
      <div
        data-menu
        role="menu"
        aria-label={label}
        tabIndex={-1}
        className="p-1.5 outline-none"
        onKeyDown={(e) => {
          if (e.key === "Tab") return onClose();
          if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
          e.preventDefault();
          e.stopPropagation();
          const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)')];
          if (!all.length) return;
          const at = all.indexOf(document.activeElement as HTMLElement);
          const to = e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : e.key === "ArrowDown" ? (at + 1) % all.length : (at <= 0 ? all.length : at) - 1;
          all[to].focus();
        }}
      >
        <Close value={onClose}>{children}</Close>
      </div>
    </Floating>
  );
}

/** One row. `hint` is a gray word on the right (a shortcut, a count); `keep` leaves the menu open after a click. */
export function MenuItem({ icon, children, hint, danger = false, disabled = false, keep = false, checked, title, onClick }: { icon?: React.ReactNode; children: React.ReactNode; hint?: React.ReactNode; danger?: boolean; disabled?: boolean; keep?: boolean; checked?: boolean; title?: string; onClick: () => void }) {
  const close = useContext(Close);
  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={checked}
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        if (!keep) close();
        onClick();
      }}
      className={`flex h-9 w-full items-center gap-2.5 rounded-sm px-2.5 text-left whitespace-nowrap outline-none disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0 ${danger ? "text-danger hover:bg-danger-soft focus-visible:bg-danger-soft [&_svg]:text-danger" : `hover:bg-hover focus-visible:bg-hover [&_svg]:text-muted ${checked ? "font-medium" : ""}`}`}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint != null ? <span className="pl-4 text-[11.5px] text-faint tabular-nums">{hint}</span> : null}
    </button>
  );
}

export function MenuLine() {
  return <div className="-mx-1.5 my-1.5 border-t border-line" />;
}

/** An icon button that opens a menu; "..." unless `icon` says otherwise. `text` makes it a small pill with a word. */
export function MenuButton({ label, text, icon, variant = "plain", placement, className, disabled, tip, children }: { label: string; text?: React.ReactNode; icon?: React.ReactNode; variant?: "ghost" | "plain"; placement?: Placement; className?: string; disabled?: boolean; tip?: "top" | "bottom"; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      {text ? (
        <Button ref={ref} variant="ghost" size="sm" aria-label={label} disabled={disabled} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {icon}
          {text}
          <ChevronDown className="-mr-1 text-muted" />
        </Button>
      ) : (
        <IconButton ref={ref} label={label} variant={variant} align="end" tip={tip} disabled={disabled} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="aria-expanded:bg-hover aria-expanded:text-ink">
          {icon ?? <MoreHorizontal />}
        </IconButton>
      )}
      {open ? (
        <MenuBox anchor={ref} label={label} placement={placement} onClose={() => setOpen(false)} className={className}>
          {children}
        </MenuBox>
      ) : null}
    </>
  );
}

/** The main action with its variants one step away: a button, then a chevron that opens the rest. */
export function SplitButton({ children, onClick, disabled = false, title, menuLabel, menu, menuDisabled = false }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; title?: string; menuLabel: string; menu: React.ReactNode; menuDisabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  return (
    <span ref={box} className="inline-flex shrink-0 items-stretch">
      <Button title={title} disabled={disabled} onClick={onClick} className="rounded-r-none pr-3">
        {children}
      </Button>
      <button type="button" aria-label={menuLabel} aria-haspopup="menu" aria-expanded={open} disabled={menuDisabled} onClick={() => setOpen((o) => !o)} className={`${buttonLook("primary", "md")} ml-px rounded-l-none !px-2 !pr-2.5`}>
        <ChevronDown className={`transition-transform duration-[var(--duration-fast)] ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <MenuBox anchor={box} label={menuLabel} placement="top-end" onClose={() => setOpen(false)} className="min-w-56">
          {menu}
        </MenuBox>
      ) : null}
    </span>
  );
}
