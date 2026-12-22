// Draws the line figures ([data-fig]) and runs the page's one motion switch. A figure loads when it's about to be seen,
// plays by itself, follows the pointer, and rests while motion is off. People who ask their device for less motion start
// with it off. Decoration only, so screen readers skip the figures.
const root = document.documentElement;
let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const drawn = [];

function apply() {
  root.classList.toggle("still", still);
  document.querySelectorAll("[data-motion]").forEach((b) => {
    const label = still ? "Play motion" : "Pause motion";
    b.setAttribute("aria-label", label);
    b.title = label;
  });
  drawn.forEach((d) => {
    if (still) { d.tour?.stop(); d.tour = null; }
    else d.tour ??= d.hl.tour(d.el, d.fig.tour);
  });
}
document.querySelectorAll("[data-motion]").forEach((b) => b.addEventListener("click", () => {
  still = !still;
  apply();
  dispatchEvent(new CustomEvent("capy:motion", { detail: still }));
}));
apply();

const seen = new IntersectionObserver((entries) => entries.forEach(async (e) => {
  if (!e.isIntersecting) return;
  const el = e.target;
  seen.unobserve(el);
  const [{ default: FIGS }, { default: hl }] = await Promise.all([import("./figures.js"), import("./hairline.js")]);
  const fig = FIGS[el.dataset.fig];
  hl.inject(document);
  el.dataset.hairline = el.dataset.fig;
  const svg = hl.mk("svg", { viewBox: "0 0 400 320", focusable: "false" }, el);
  fig.mount({ stage: el, svg, read: { textContent: "" } }, fig.range[1]);
  drawn.push({ el, fig, hl, tour: still ? null : hl.tour(el, fig.tour) });
}), { rootMargin: "300px 0px" });
document.querySelectorAll("[data-fig]").forEach((el) => seen.observe(el));
