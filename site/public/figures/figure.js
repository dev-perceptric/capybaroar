// Draws the line figures ([data-fig]) when they're about to be seen. They're still pictures, and screen readers skip them.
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
}), { rootMargin: "300px 0px" });
document.querySelectorAll("[data-fig]").forEach((el) => seen.observe(el));
