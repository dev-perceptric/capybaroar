"use client";

import { useEffect, useRef } from "react";
import { field, type Field, type FieldKind } from "@/lib/pixels";

/**
 * The field of plus marks behind a block: it fills its parent (which must be `relative`) and answers the pointer
 * anywhere over it, or over the nearest `data-field` around it. `onReady` hands over the field, to send a ring through it.
 */
export function PixelField({ kind = "whisper", onReady, className = "" }: { kind?: FieldKind; onReady?: (f: Field) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const f = field(c, kind, c.closest<HTMLElement>("[data-field]") ?? c.parentElement);
    ready.current?.(f);
    // The name is drawn in Inter: once more when the font is in.
    if (kind === "word") void document.fonts?.ready.then(() => f.redraw());
    return f.destroy;
  }, [kind]);
  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full print:hidden ${className}`} />;
}
