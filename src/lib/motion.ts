// Motion on the brand's tokens (`--duration-*` and `--ease-*` in globals.css), played with the Web Animations API, so
// a part can move in and out without new CSS. Only transform and opacity move. When someone has asked their computer
// to reduce motion, things still fade, so a change is never a jump, but nothing moves or grows.

const token = (name: string, fallback: string) => (typeof document === "undefined" ? fallback : getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback);
const ms = (v: string) => (v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000);

/** The three speeds: small things, normal things, panels and dialogs. */
export const speed = {
  instant: () => ms(token("--duration-instant", "120ms")),
  fast: () => ms(token("--duration-fast", "150ms")),
  normal: () => ms(token("--duration-normal", "280ms")),
};
/** Leaving is always quicker than arriving. */
const OUT = 100;
export const ease = { out: () => token("--ease-out", "cubic-bezier(0.22, 1, 0.36, 1)") };

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays frames on an element. Resolves when done, at once when there is nothing to play or the element is gone. */
export function play(el: Element | null | undefined, frames: Keyframe[], duration: number, leaving = false): Promise<void> {
  if (!el || typeof window === "undefined" || !("animate" in el)) return Promise.resolve();
  const shown = reduced() ? frames.map(({ opacity }) => (opacity === undefined ? {} : { opacity })) : frames;
  if (!shown.some((f) => Object.keys(f).length)) return Promise.resolve();
  return el
    .animate(shown, { duration, easing: ease.out(), fill: leaving ? "forwards" : "backwards" })
    .finished.then(
      () => {},
      () => {},
    );
}

/**
 * A menu, picker or tooltip opens out of the thing that was pressed: it fades and grows from 97% at the point of its
 * edge next to `from`. Remembers that point, so it closes back into it.
 */
export function popIn(el: HTMLElement | null | undefined, from?: DOMRect | null) {
  if (!el) return Promise.resolve();
  if (from) {
    const b = el.getBoundingClientRect();
    const within = (v: number, max: number) => Math.round(Math.min(Math.max(v, 0), max));
    const beside = b.left >= from.right || b.right <= from.left;
    const x = beside ? (b.left >= from.right ? 0 : b.width) : within(from.left + from.width / 2 - b.left, b.width);
    const y = beside ? within(from.top + from.height / 2 - b.top, b.height) : b.top >= from.top ? 0 : b.height;
    el.style.transformOrigin = `${x}px ${y}px`;
  }
  return play(el, [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], speed.fast());
}
/** A menu closes, quicker than it opened. */
export const popOut = (el: Element | null | undefined) => play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.98)" }], OUT, true);

/** A dialog appears: it fades and grows from 98%. */
export const dialogIn = (el: Element | null | undefined) => play(el, [{ opacity: 0, transform: "scale(0.98)" }, { opacity: 1, transform: "none" }], speed.fast());
/** A dialog leaves, quicker than it came. */
export const dialogOut = (el: Element | null | undefined) => play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.98)" }], speed.instant(), true);

/** The dim layer behind a dialog or sheet. */
export const fadeIn = (el: Element | null | undefined) => play(el, [{ opacity: 0 }, { opacity: 1 }], speed.fast());
export const fadeOut = (el: Element | null | undefined) => play(el, [{ opacity: 1 }, { opacity: 0 }], speed.instant(), true);

/** Where a side sheet comes from: its edge, or the bottom on a phone, where it's a bottom sheet. */
const edge = (side: "left" | "right") => (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches ? "translateY(24px)" : `translateX(${side === "right" ? 16 : -16}px)`);
export const sheetIn = (el: Element | null | undefined, side: "left" | "right" = "right") => play(el, [{ opacity: 0, transform: edge(side) }, { opacity: 1, transform: "none" }], speed.normal());
export const sheetOut = (el: Element | null | undefined, side: "left" | "right" = "right") => play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: edge(side) }], speed.fast(), true);

/**
 * React takes a closed menu or dialog off the page at once. This leaves a still copy behind for the moment it takes to
 * fade, so closing isn't a cut. Call it from a layout effect's cleanup. The copy can't be clicked, focused or read
 * out, and what was under it answers right away. `unless` skips it when something has already taken its place.
 */
export function leaveBehind(el: HTMLElement | null, out: (copy: HTMLElement) => Promise<unknown>, unless?: () => boolean) {
  if (!el || typeof document === "undefined" || document.hidden) return;
  const copy = el.cloneNode(true) as HTMLElement;
  const was = [el, ...el.querySelectorAll<HTMLElement>("*")];
  const scrolled: [Element, number, number][] = [];
  [copy, ...copy.querySelectorAll("*")].forEach((c, i) => {
    if (was[i].scrollTop || was[i].scrollLeft) scrolled.push([c, was[i].scrollTop, was[i].scrollLeft]);
    for (const a of ["id", "name", "role", "autofocus", "autoplay", "data-floating"]) c.removeAttribute(a);
    if (c.tagName === "IFRAME") c.removeAttribute("src");
  });
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("data-leaving", "");
  copy.style.pointerEvents = "none";
  queueMicrotask(() => {
    // Still on the page: React only ran the effect again (development does that once).
    if (el.isConnected || unless?.()) return;
    document.body.append(copy);
    for (const [c, top, left] of scrolled) c.scrollTo(left, top);
    void out(copy).finally(() => copy.remove());
  });
}
