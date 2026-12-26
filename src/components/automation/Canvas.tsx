"use client";

// The parts of a workflow canvas, as in Omniscient's: a dotted pane you drag to move around, nodes with an icon tile
// and the kind over the title, lines with an arrow and a "+" on them, the dashed "+" under the last node, and the side
// panel. They only draw; the flow and its rules are in Flow.tsx and AutomationEditor.tsx.

import { useLayoutEffect, useRef } from "react";
import { Check, Clock, Minus, Plus, X } from "lucide-react";
import type { Mark } from "@/lib/automationRules";
import { MenuButton } from "../Menu";
import { IconButton } from "../ui";

export type IconTone = "blue" | "purple" | "gray" | "orange" | "green" | "red" | "pink";
const TILE: Record<IconTone, string> = {
  blue: "bg-blue-soft text-blue",
  purple: "bg-violet-soft text-violet",
  gray: "bg-gray-soft text-body",
  orange: "bg-warning-soft text-warning",
  green: "bg-success-soft text-success",
  red: "bg-danger-soft text-danger",
  pink: "bg-pink-soft text-pink",
};
export function StepTile({ tone, children }: { tone: IconTone; children: React.ReactNode }) {
  return <span className={`flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4 ${TILE[tone]}`}>{children}</span>;
}

/** How a step went in the run being looked at. */
const MARK: Record<Exclude<Mark, "none">, { look: string; icon: React.ReactNode; words: string }> = {
  done: { look: "bg-success-soft text-success", icon: <Check />, words: "Done" },
  failed: { look: "bg-danger-soft text-danger", icon: <X />, words: "Failed" },
  waiting: { look: "bg-yellow-soft text-yellow", icon: <Clock />, words: "Waiting" },
  skipped: { look: "bg-gray-soft text-body", icon: <Minus />, words: "Skipped" },
};

/** The pane: drag or scroll to move around, click the empty space to put the selection down. */
export function CanvasPane({ onPaneClick, corner, className = "", children }: { onPaneClick?: () => void; corner?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const isPane = (t: EventTarget | null) => t instanceof Element && !t.closest("button, a, input, textarea, [role=menu], [data-node]");
  // A wide flow opens on its middle, where the trigger is.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  const end = (e: React.PointerEvent, click: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (ref.current?.hasPointerCapture(e.pointerId)) ref.current.releasePointerCapture(e.pointerId);
    if (click && d && !d.moved) onPaneClick?.();
  };
  return (
    <div className={`relative min-h-0 min-w-0 flex-1 ${className}`}>
      <div
        ref={ref}
        className="canvas-dots h-full cursor-grab touch-pan-x touch-pan-y overflow-auto [scrollbar-width:none] active:cursor-grabbing"
        style={{ backgroundAttachment: "local" }}
        onPointerDown={(e) => {
          // Touch scrolls the pane by itself.
          if (e.button !== 0 || !isPane(e.target) || !ref.current) return;
          drag.current = { x: e.clientX, y: e.clientY, left: ref.current.scrollLeft, top: ref.current.scrollTop, moved: false };
          if (e.pointerType === "mouse") ref.current.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !ref.current) return;
          const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
          if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
          if (e.pointerType !== "mouse") return;
          ref.current.scrollLeft = d.left - dx;
          ref.current.scrollTop = d.top - dy;
        }}
        onPointerUp={(e) => end(e, true)}
        onPointerCancel={(e) => end(e, false)}
      >
        <div className="mx-auto flex w-max min-w-full flex-col items-center px-16 pt-16 pb-40">{children}</div>
      </div>
      {corner ? <div className="pointer-events-none absolute top-4 left-4 flex flex-wrap items-center gap-2">{corner}</div> : null}
    </div>
  );
}

/** The menu's rows for one step. */
type Options = { label: string; children: React.ReactNode };

export function CanvasNode({ icon, tone, label, title, selected, mark, onClick, options }: { icon: React.ReactNode; tone: IconTone; label: string; title: string; selected: boolean; mark?: Mark; onClick?: () => void; options?: Options }) {
  const m = mark && mark !== "none" ? MARK[mark] : null;
  return (
    <div className="relative" data-node>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        className={`flex w-[260px] items-center gap-3 rounded-lg p-3 text-left transition-[background-color,box-shadow] duration-[var(--duration-fast)] ${selected ? "bg-signal-soft shadow-picked" : "bg-panel shadow-card hover:shadow-hover"}`}
      >
        <StepTile tone={tone}>{icon}</StepTile>
        <span className={`min-w-0 flex-1 ${mark === "none" ? "opacity-50" : ""}`}>
          <span className="block text-[11.5px] leading-4 font-medium text-muted">{label}</span>
          <span className="line-clamp-2 text-[13px] leading-[18px] font-medium wrap-anywhere">{title}</span>
        </span>
        {m ? (
          <span role="img" aria-label={m.words} title={m.words} className={`flex size-5 shrink-0 items-center justify-center self-start rounded-full [&_svg]:size-3 ${m.look}`}>
            {m.icon}
          </span>
        ) : null}
      </button>
      {selected && options ? (
        <span className="absolute inset-y-0 -right-2 z-10 flex translate-x-full items-center">
          <span className="rounded-full bg-panel shadow-card">
            <MenuButton label={options.label}>{options.children}</MenuButton>
          </span>
        </span>
      ) : null}
    </div>
  );
}

/** Where a step is being added, until one is picked. */
export function EmptyNode() {
  return <span className="slide-in flex h-14 w-[260px] items-center justify-center rounded-lg border border-dashed border-line-strong bg-signal-soft text-[13px] font-medium">Select a step</span>;
}

const Arrow = () => (
  <svg aria-hidden width="9" height="6" viewBox="0 0 9 6" className="-mt-px block shrink-0 text-line-strong">
    <path d="M0 0H9L4.5 6Z" fill="currentColor" />
  </svg>
);

/** The line between two nodes, with the "+" that puts a step there. Without `onInsert` (a run) it's only the line. */
export function CanvasEdge({ onInsert }: { onInsert?: () => void }) {
  return (
    <div className="flex flex-col items-center">
      <span className={`w-px bg-line-strong ${onInsert ? "h-4" : "h-9"}`} />
      {onInsert ? (
        <>
          <IconButton label="Add a step" className="!size-6 bg-panel shadow-card [&_svg]:!size-3.5" onClick={onInsert}>
            <Plus />
          </IconButton>
          <span className="h-4 w-px bg-line-strong" />
        </>
      ) : null}
      <Arrow />
    </div>
  );
}

/** Under the last node of a list: a dashed line and the "+" that adds the next step. */
export function AddBelow({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center">
      <span className="h-7 border-l border-dashed border-line-strong" />
      <IconButton label="Add a step" className="bg-panel shadow-card" onClick={onAdd}>
        <Plus />
      </IconButton>
    </div>
  );
}

/** The panel on the right: a step's header, its settings and a footer; the whole width on a phone. */
export function SidePanel({ icon, tone = "gray", title, kind, onClose, footer, children }: { icon?: React.ReactNode; tone?: IconTone; title: string; kind?: string; onClose: () => void; footer?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <aside className="flex min-h-0 w-full shrink-0 flex-col bg-panel max-md:flex-1 md:w-[380px] md:border-l md:border-line">
      <div className="flex min-h-14 shrink-0 items-center gap-3 border-b border-line px-4 py-2.5">
        {icon ? <StepTile tone={tone}>{icon}</StepTile> : null}
        <span className="min-w-0 flex-1">
          {kind ? <span className="block text-[11.5px] leading-4 text-muted">{kind}</span> : null}
          <span className="line-clamp-2 text-[14px] leading-5 font-semibold wrap-anywhere">{title}</span>
        </span>
        <IconButton label="Close" align="end" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">{children}</div>
      {footer ? <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-2.5">{footer}</div> : null}
    </aside>
  );
}
