"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { dialogIn, dialogOut, fadeIn, fadeOut, leaveBehind, sheetIn, sheetOut } from "@/lib/motion";
import { X } from "./Icons";
import { IconButton } from "./ui";

// The app's one Modal and one Sheet. Both close on Escape and the X, keep the keyboard inside while they cover the
// page, and hand focus back to where it was when they close. Only the top one answers Escape, so a modal opened from
// a sheet closes first.

const stack: symbol[] = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

function useOverlay(box: React.RefObject<HTMLElement | null>, on: boolean, onClose: () => void, trap: boolean) {
  const close = useRef(onClose);
  useLayoutEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!on) return;
    const me = Symbol();
    stack.push(me);
    const node = box.current;
    const before = document.activeElement as HTMLElement | null;
    // Children with autoFocus have taken focus by now; otherwise the box takes it, so Tab starts inside.
    if (trap && box.current && !box.current.contains(document.activeElement)) box.current.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me || e.defaultPrevented) return;
      const t = e.target as HTMLElement | null;
      // A question asked from inside it (askConfirm) answers its own keys.
      if (t && box.current && !box.current.contains(t) && t.closest?.("[role=dialog]")) return;
      if (e.key === "Escape") {
        // An open menu or picker on top closes first.
        if (t?.closest?.("[role=listbox], [role=menu]") || document.querySelector('[data-floating]:not([role="tooltip"])')) return;
        e.preventDefault();
        close.current();
      } else if (e.key === "Tab" && trap && box.current) {
        const all = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!all.length) return;
        const first = all[0];
        const last = all[all.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      stack.splice(stack.indexOf(me), 1);
      const now = document.activeElement;
      if (before?.isConnected && (!now || now === document.body || node?.contains(now))) before.focus({ preventScroll: true });
    };
  }, [on, trap, box]);
}

/** A dialog's opening and closing: the dim layer fades while the card, its first child, grows in, and both leave
 *  quicker. `still` opens it without moving; `unless` skips the closing when the next one is already there. */
export function useDialogMotion(layer: React.RefObject<HTMLElement | null>, { still = false, unless }: { still?: boolean; unless?: () => boolean } = {}) {
  useLayoutEffect(() => {
    const el = layer.current;
    if (!still) {
      void fadeIn(el);
      void dialogIn(el?.firstElementChild);
    }
    return () => leaveBehind(el, (copy) => Promise.all([dialogOut(copy.firstElementChild), fadeOut(copy)]), unless);
    // It opens once and closes once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** A dialog: a title and close in the header, the body, and buttons in the footer when given. */
export function Modal({ title, onClose, children, footer, wide = false }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useDialogMotion(layer);
  useOverlay(card, true, onClose, true);
  return (
    <div ref={layer} className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-scrim px-4 pt-[10vh] pb-6" onMouseDown={onClose}>
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
        className={`w-full overflow-hidden rounded-2xl bg-panel shadow-modal outline-none ${wide ? "max-w-2xl" : "max-w-md"}`}
      >
        <div className="flex min-h-14 items-center gap-2 border-b border-line py-2 pr-3 pl-5">
          <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-0.02em]">{title}</h2>
          <IconButton label="Close" align="end" onClick={onClose}>
            <X size={15} />
          </IconButton>
        </div>
        <div className="flex flex-col gap-4 px-5 py-5">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper px-5 py-3">{footer}</div> : null}
      </div>
    </div>
  );
}

/**
 * A side panel, 480px or 640px (`wide`). On wide screens it sits in the layout, or over the content when `over`; on
 * phones it's a bottom sheet over the page. With a `title` it draws its own header and close button.
 */
export function Sheet({ open, ...props }: SheetProps & { open: boolean }) {
  return open ? <SheetPanel {...props} /> : null;
}

type SheetProps = { onClose: () => void; side?: "left" | "right"; label: string; title?: React.ReactNode; over?: boolean; wide?: boolean; peek?: boolean; children: React.ReactNode };

function SheetPanel({ onClose, side = "right", label, title, over = false, wide = false, peek = false, children }: SheetProps) {
  const panel = useRef<HTMLElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  // It slides in from its edge when it opens, and back a little quicker when it closes.
  useLayoutEffect(() => {
    const el = panel.current;
    const under = dim.current;
    void fadeIn(under);
    void sheetIn(el, side);
    return () => {
      leaveBehind(under, fadeOut);
      leaveBehind(el, (copy) => sheetOut(copy, side));
    };
  }, [side]);
  // A `peek` sheet floats over a list without dimming it, so another row can be clicked to swap what it shows.
  useOverlay(panel, true, onClose, over && !peek);
  return (
    <>
      <div ref={dim} className={`fixed inset-0 z-40 bg-scrim ${over && !peek ? "" : "lg:hidden"}`} onMouseDown={onClose} aria-hidden />
      <aside
        ref={panel}
        aria-label={label}
        role={over ? "dialog" : undefined}
        aria-modal={(over && !peek) || undefined}
        tabIndex={-1}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-panel shadow-modal outline-none md:inset-x-auto md:inset-y-2 md:max-h-none md:max-w-[calc(100vw-1rem)] md:rounded-2xl ${wide ? "md:w-[640px]" : "md:w-[480px]"} ${side === "right" ? "md:right-2" : "md:left-2"} ${over ? "" : "lg:static lg:z-auto lg:max-w-none lg:rounded-none lg:border-l lg:border-line lg:shadow-none"}`}
      >
        {title ? (
          <div className="flex min-h-14 shrink-0 items-center gap-2 border-b border-line py-2 pr-3 pl-5">
            <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold tracking-[-0.02em]">{title}</h2>
            <IconButton label="Close" align="end" onClick={onClose}>
              <X size={15} />
            </IconButton>
          </div>
        ) : null}
        {children}
      </aside>
    </>
  );
}
