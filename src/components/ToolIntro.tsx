"use client";

import { Hairline, type FigureName } from "./Hairline";
import { late } from "./ui";

// The first screen of a tool, before there's anything to show. Like Claritia's (and Twenty's): the page stays blank,
// with one moving line figure in the middle, a short title, one line under it and the button that makes the first one,
// arriving one after another. A line break in the title turns the rest gray. The one place in the app that explains;
// working screens hold labels, buttons and real errors only.

export function ToolIntro({ figure, title, lead, action, compact = false }: { figure: FigureName; title: string; lead?: string; action?: React.ReactNode; compact?: boolean }) {
  const [first, rest = ""] = title.split("\n");
  return (
    <section className={`flex flex-col items-center justify-center px-6 text-center ${compact ? "py-12" : "min-h-[calc(100dvh-200px)] py-10"}`}>
      <Hairline name={figure} walk="loop" className={compact ? "max-w-[220px]" : "max-w-[300px]"} />
      <h2 className="rise mt-4 max-w-md text-[22px] leading-[1.15] font-medium tracking-[-0.025em] text-balance" style={late(0)}>
        {first}
        {rest ? <span className="text-muted"> {rest}</span> : null}
      </h2>
      {lead ? (
        <p className="rise mt-2 max-w-md text-[13px] leading-relaxed text-balance text-muted" style={late(1)}>
          {lead}
        </p>
      ) : null}
      {action ? (
        <div className="rise mt-6 flex flex-wrap items-center justify-center gap-2" style={late(2)}>
          {action}
        </div>
      ) : null}
    </section>
  );
}
