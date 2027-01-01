// The page a line figure is drawn on inside the app (src/ui/Figure.tsx). It uses the web app's own figures and field of
// marks, so both move the same way. `node figures/build.mjs` turns it into src/ui/figureDoc.ts.
import { basket, capybara, dish, plug, query, rail, relay, riffle, settle } from "../../../src/vendor/hairline";
import { field } from "../../../src/lib/pixels";

const FIGURES = { basket, capybara, dish, plug, query, rail, relay, riffle, settle };
type Config = { name: keyof typeof FIGURES; walk: "loop" | "once"; look: "light" | "dark" | "band"; field: boolean; raise: number };
const c = (window as unknown as { CONFIG: Config }).CONFIG;
const tell = (s: string) => {
  const w = window as unknown as { ReactNativeWebView?: { postMessage: (s: string) => void } };
  if (w.ReactNativeWebView) w.ReactNativeWebView.postMessage(s);
  else window.parent.postMessage(s, "*");
};

document.documentElement.className = c.look;
const marks = document.querySelector("canvas")!;
if (c.field) field(marks, "band", null);
else marks.remove();
document.getElementById("wrap")!.style.bottom = `${c.raise}%`;
const box = document.getElementById("figure")!;
const figure = FIGURES[c.name](box, { intensity: 0.7, play: true });
box.removeAttribute("tabindex");
// Long enough to go round all its stops once.
if (c.walk === "once") setTimeout(() => figure.update({ play: false }), 10500);
requestAnimationFrame(() => tell("ready"));
