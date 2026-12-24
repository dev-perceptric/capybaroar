"use client";

import { useEffect, useRef } from "react";
import { play as animate, speed } from "@/lib/motion";
import type { FigureName } from "./hairlineFigures";

export type { FigureName } from "./hairlineFigures";

/** Long enough for a figure to walk all its stops one time (the longest takes about 10 seconds). */
const ONE_WALK = 10500;

/**
 * A line figure that answers the pointer. It fills its parent's width at 5:4. `walk` lets it move on its own, for
 * empty screens: "loop" keeps going, for a tool's first screen, seen a few times ever; "once" goes round one time and
 * rests, for the empty part of a screen people come back to all day. A pointer takes over either way, and with reduced
 * motion it rests. Off screen it does no work. It's decoration next to a title that says the same thing, so screen
 * readers and the Tab key skip it, and it fades in when its file arrives, into a box that already has its size.
 */
export function Hairline({ name, walk, className = "" }: { name: FigureName; walk?: "loop" | "once"; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    let figure: { update: (o: { play: boolean }) => void; destroy: () => void } | undefined;
    let rest: ReturnType<typeof setTimeout> | undefined;
    import("./hairlineFigures").then(
      ({ FIGURES }) => {
        const el = box.current;
        if (!live || !el) return;
        figure = FIGURES[name](el, { intensity: 0.7, play: !!walk });
        // One figure (riffle) can be tabbed to. In here a figure is a picture, so focus goes past it.
        el.removeAttribute("tabindex");
        void animate(el, [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], speed.normal());
        if (walk === "once")
          rest = setTimeout(() => {
            figure?.update({ play: false });
            el.removeAttribute("tabindex");
          }, ONE_WALK);
      },
      () => {
        /* the drawing didn't load: the words beside it still say everything */
      },
    );
    return () => {
      live = false;
      clearTimeout(rest);
      figure?.destroy();
    };
  }, [name, walk]);
  return (
    <div aria-hidden="true" className={`hl aspect-[5/4] w-full ${className}`}>
      <div ref={box} className="size-full" />
    </div>
  );
}

/** Hairline's padlock at rest, saved as it stands, for the sidebar: no engine to load on every page. Inside a `group`,
 *  the shackle lifts on hover. */
export function PadlockMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="118 44 164 264" aria-hidden="true" className={`fill-panel stroke-body stroke-1 [&_path]:[vector-effect:non-scaling-stroke] ${className}`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M126.11 167.38L126.2 164.76L126.49 162.48L126.96 160.51L127.62 158.87L128.47 157.56L129.51 156.58L130.74 155.92L169.63 136.47L171.05 136.14L172.65 136.13L174.45 136.45L176.44 137.1L178.61 138.07L260.28 178.91L262.45 180.11L264.44 181.45L266.24 182.92L267.84 184.54L269.26 186.29L270.49 188.18L271.53 190.2L272.38 192.36L273.04 194.66L273.51 197.1L273.8 199.67L273.89 202.38L273.89 257.16L273.7 262.39L273.14 266.97L272.19 270.89L270.87 274.17L269.17 276.79L267.09 278.76L264.63 280.08L225.74 299.53L222.9 300.19L219.69 300.21L216.1 299.57L212.13 298.28L207.78 296.33L153.33 269.11L148.98 266.7L145.01 264.02L141.42 261.07L138.21 257.84L135.37 254.34L132.91 250.57L130.83 246.52L129.13 242.19L127.81 237.59L126.86 232.72L126.3 227.58L126.11 222.16Z" />
      <path
        className="fill-none stroke-light"
        d="M225.86 294.18L227.7 292.44L229.21 290.11L230.38 287.21L231.22 283.74L231.72 279.68L231.89 275.05L231.89 220.27L231.82 218.18L231.6 216.2L231.23 214.32L230.72 212.54L230.07 210.88L229.27 209.31L228.32 207.86L227.22 206.51L225.98 205.26L224.6 204.12L223.07 203.09L221.39 202.16L139.72 161.33L138.04 160.58L136.51 160.08L135.13 159.83L133.89 159.84L132.79 160.09"
      />
      <path
        className="fill-none"
        d="M184.05 235.35L186.02 234.83L187.59 233.52L188.64 231.51L189.09 228.95L188.92 226.03L188.13 222.96L186.79 219.98L184.98 217.29L182.85 215.1L180.55 213.56L178.26 212.8L176.13 212.86L174.32 213.74L172.98 215.39L172.19 217.66L172.01 220.41L172.47 223.43L173.52 226.48L175.09 229.36L177.05 231.85L177.05 250.87L177.52 253.25L178.8 255.46L180.55 256.91L182.3 257.21L183.59 256.28L184.05 254.37Z"
      />
      <path
        className="fill-signal stroke-on-signal transition-transform duration-[var(--duration-normal)] ease-[var(--ease-spring)] group-hover:-translate-y-2.5 group-focus-visible:-translate-y-2.5"
        d="M260.39 157.53L260.38 109.55L260.06 104.48L259.09 99.1L257.52 93.83L255.38 88.72L252.71 83.83L249.54 79.19L245.92 74.86L241.89 70.87L237.5 67.26L232.79 64.06L227.82 61.32L222.62 59.06L217.26 57.3L211.79 56.08L206.26 55.41L200.72 55.32L195.25 55.82L189.91 56.93L184.76 58.65L179.88 60.99L175.36 63.91L171.27 67.4L167.69 71.4L164.7 75.85L162.33 80.67L160.63 85.77L159.62 91.06L159.29 96.11L159.28 153.63L160.16 155.84L162.66 157.71L166.41 158.96L170.83 159.4L175.25 158.96L179 157.71L181.5 155.84L182.38 153.63L182.38 96.83L182.54 93.96L182.99 91.6L183.71 89.42L184.69 87.42L185.93 85.58L187.41 83.92L189.15 82.44L191.15 81.15L193.41 80.07L195.92 79.24L198.65 78.67L201.59 78.4L204.68 78.46L207.88 78.84L211.14 79.57L214.4 80.64L217.61 82.04L220.72 83.76L223.67 85.76L226.41 88.01L228.91 90.48L231.12 93.13L233.01 95.9L234.57 98.74L235.77 101.61L236.62 104.46L237.12 107.23L237.29 110.25L237.29 157.53L238.17 159.74L240.67 161.61L244.42 162.86L248.84 163.3L253.26 162.86L257 161.61L259.51 159.74Z"
      />
    </svg>
  );
}
