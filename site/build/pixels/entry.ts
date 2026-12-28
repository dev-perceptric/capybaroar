// What draws on the site: the plus-mark fields, the globe, blocks that clear, the line figures and the homepage's opening
// scene. The parts are the app's own (src/lib/pixels.ts, src/vendor/hairline). Bundle it with `npm run site:pixels`.
// Everything here is decoration: the pages read the same without it, and it rests with reduced motion and off screen.
import { decode, dissolve, field, globe, onView, run, still, type Field, type FieldKind } from "../../../src/lib/pixels";
import { hero } from "./hero";

type Hopper = { pulse(): void; hop(): void };
export type Made = { engine?: Partial<Hopper> & { hover?(on: boolean): void }; destroy(): void };
type Draw = (el: HTMLElement, o: Record<string, unknown>) => Made;

const all = <T extends HTMLElement>(q: string, el: ParentNode = document) => [...el.querySelectorAll<T>(q)];
const near = (el: Element, fn: () => void) => {
  const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (io.disconnect(), fn()), { rootMargin: "300px 0px" });
  io.observe(el);
};

// ---------- Fields of plus marks: <canvas class="px-field" data-kind="pan"> ----------
const fields = new WeakMap<Element, Field>();
for (const c of all<HTMLCanvasElement>("canvas.px-field"))
  near(c, () => {
    const f = field(c, (c.dataset.kind ?? "pan") as FieldKind, c.parentElement);
    fields.set(c, f);
    if (c.dataset.kind === "word") void document.fonts?.ready.then(() => f.redraw());
  });

// ---------- Line figures: <div class="fg" data-fig="capybara"> ----------
const made = new WeakMap<Element, Made>();
const draw = async (el: HTMLElement) => {
  const figures = (await import("./figures")) as unknown as Record<string, Draw>;
  const make = figures[el.dataset.fig!];
  if (!make) return;
  const size = el.dataset.n;
  const f = make(el, { intensity: 0.75, play: el.dataset.play !== undefined && !still(), ...(size ? { count: Number(size) } : {}) });
  el.removeAttribute("tabindex");
  made.set(el, f);
  return f;
};
for (const el of all("[data-fig]")) if (!el.closest("[data-hero]")) near(el, () => void draw(el));

// A plan's blocks stand up while you point at the plan
for (const el of all(".sp"))
  for (const [on, name] of [[true, "pointerenter"], [false, "pointerleave"]] as const)
    el.addEventListener(name, () => made.get(el.querySelector("[data-fig]")!)?.engine?.hover?.(on));

// The last band: the capybara hops and a ring runs through the marks when someone reaches for the button
for (const box of all(".end")) {
  const fig = box.querySelector<HTMLElement>("[data-fig]");
  box.querySelector(".btn")?.addEventListener("pointerenter", () => {
    if (!fig || still()) return;
    made.get(fig)?.engine?.hop?.();
    const a = fig.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const c = box.querySelector("canvas.px-field");
    if (c) fields.get(c)?.pulse(a.left - b.left + a.width / 2, a.top - b.top + a.height * 0.7, 1100);
  });
}

// ---------- Panels that clear block by block the first time they come into view ----------
if (!still())
  for (const el of all("[data-clear]")) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    const stop = onView(el, (on) => {
      if (!on) return;
      stop();
      dissolve(el, { color: getComputedStyle(el).backgroundColor });
    });
  }

for (const el of all("[data-hero]")) hero(el, { draw, field: () => fields.get(el.closest("[data-field]")!.querySelector("canvas.px-field")!), tools: { decode, globe, onView, run, still } });
