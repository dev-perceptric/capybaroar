// The homepage's opening scene. Someone asks their AI, the capybara takes it, it goes one of three ways, it's put on the schedule
// and it lands on the networks, over and over. One SVG with a wide and a tall layout; the figure and the globe sit on it.
import type * as Pixels from "../../../src/lib/pixels";
import type { Made } from "./entry";

type Tools = Pick<typeof Pixels, "decode" | "globe" | "onView" | "run" | "still">;
type Kit = { draw: (el: HTMLElement) => Promise<Made | undefined>; field: () => Pixels.Field | undefined; tools: Tools };

const AI = ["openai", "claude", "grok"];
const ROUTES: [icon: string, title: string, line: string, done: string][] = [
  ["i-send", "Post everywhere", "14 networks at once", "5 posts written"],
  ["i-image", "Make the picture", "17 creative engines", "Picture made"],
  ["i-inbox", "Answer people", "Comments and DMs", "3 replies ready"],
];
const NETS = ["n-instagram", "n-tiktok", "n-youtube", "n-linkedin", "n-x", "n-facebook"];
// Each step starts on the moment that causes it, and a finished one rests a while before the next question.
const BEATS = [["ask", 0], ["go", 750], ["card", 1650], ["out", 2300], ["land", 3200], ["next", 4900]] as const;
type Beat = (typeof BEATS)[number][0];

const box = (x: number, y: number, w: number, h: number, r: number, k: string) =>
  `<path class="${k}" d="M${x + r} ${y}h${w - 2 * r}l${r} ${r}v${h - 2 * r}l${-r} ${r}h${-(w - 2 * r)}l${-r} ${-r}v${-(h - 2 * r)}z"/>`;
const icon = (n: string, x: number, y: number, s: number) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" class="ic"><use href="#${n}"/></svg>`;
const pill = (x: number, y: number, w: number, s: string) => `<rect class="pl" x="${x}" y="${y}" width="${w}" height="40" rx="20"/><text x="${x + w / 2}" y="${y + 25}" text-anchor="middle">${s}</text>`;
const ai = (x: number, y: number, i: number) => `<g class="a" data-a="${i}">${box(x, y, 64, 64, 6, "sq")}<image href="/img/agents/logos/${AI[i]}.svg" x="${x + 18}" y="${y + 18}" width="28" height="28"/></g>`;
const net = (x: number, y: number, i: number) => `<g class="n" data-n="${i}">${box(x, y, 40, 40, 4, "sq")}<svg x="${x + 10}" y="${y + 10}" width="20" height="20"><use href="#${NETS[i]}"/></svg></g>`;
const card = (x: number, y: number, i: number) => {
  const [n, title, line] = ROUTES[i]!;
  return `<g class="c" data-i="${i}">${box(x, y, 288, 80, 9, "bx")}${box(x + 6, y + 6, 68, 68, 6, "sq")}${icon(n, x + 26, y + 26, 28)}<text class="s" x="${x + 90}" y="${y + 37}">${title}</text><text class="m" x="${x + 90}" y="${y + 60}">${line}</text></g>`;
};
const status = (x: number, y: number, w: number) =>
  `<g class="st"><rect class="s0" x="${x}" y="${y}" width="${w}" height="51"/><rect class="s1" x="${x + 6}" y="${y + 6}" width="${w - 12}" height="39"/><rect class="s2" x="${x + 11}" y="${y + 11}" width="29" height="29"/>${icon("i-check", x + 18, y + 18, 15)}<text class="m k" x="${x + 52}" y="${y + 30}"></text></g>`;

type Place = [x: number, y: number, w: number];
function layout(wide: boolean): { size: [number, number]; lines: [string, string, string][]; nodes: string; capy: Place; world: Place } {
  if (wide) {
    const Y = [92, 216, 340];
    const cy = 216;
    const bend = (y: number, x0: number, x1: number, to: number) => {
      if (y === cy) return `M${x0} ${cy}H${to}`;
      const s = y > cy ? 10 : -10;
      return `M${x0} ${y}H${x1}L${x1 + 10} ${y - s}V${cy + s}L${x1 + 20} ${cy}H${to}`;
    };
    return {
      size: [1200, 420],
      lines: Y.map((y) => {
        const s = y > cy ? 10 : -10;
        return [bend(y, 96, 122, 230), y === cy ? `M430 ${cy}H500` : `M430 ${cy}H450L460 ${cy + s}V${y - s}L470 ${y}H500`, bend(y, 788, 806, 984)];
      }),
      nodes: Y.map((y, i) => ai(32, y - 32, i)).join("") + status(206, 340, 196) + Y.map((y, i) => card(500, y - 40, i)).join("") + pill(842, cy - 20, 112, "On schedule") + [[984, 74], [1062, 46], [1140, 74], [984, 318], [1062, 346], [1140, 318]].map(([x, y], i) => net(x! - 12, y!, i)).join(""),
      capy: [112, 56, 384],
      world: [980, 126, 180],
    };
  }
  const Y = [462, 554, 646];
  const X = [90, 180, 270];
  return {
    size: [360, 1016],
    lines: Y.map((y, i) => [i === 1 ? "M180 74V180" : `M${X[i]} 74V92L${X[i]! + (i ? -10 : 10)} 102H${i ? 190 : 170}L180 112V180`, `M88 382H30L22 390V${y + 4}L30 ${y + 12}H36`, "M180 698V800"]),
    nodes: X.map((x, i) => ai(x - 32, 10, i)).join("") + status(88, 356, 184) + Y.map((y, i) => card(36, y - 28, i)).join("") + pill(124, 716, 112, "On schedule") + [[28, 806], [16, 872], [28, 938], [292, 806], [304, 872], [292, 938]].map(([x, y], i) => net(x!, y!, i)).join(""),
    capy: [30, 108, 300],
    world: [96, 808, 168],
  };
}

export function hero(stage: HTMLElement, { draw, field, tools: { decode, globe, onView, run, still } }: Kit) {
  const el = stage.querySelector<SVGSVGElement>("svg.wires")!;
  const capy = stage.querySelector<HTMLElement>("[data-fig]")!;
  const earth = stage.querySelector("canvas")!;
  const pause = stage.querySelector<HTMLButtonElement>(".ac-pause");
  const all = <T extends Element>(s: string) => [...el.querySelectorAll<T>(s)];
  const ball = globe(earth);
  let figure: Made | undefined;
  void draw(capy).then((f) => (figure = f));
  let wide: boolean | null = null;
  let act = 0;
  let t = 0;
  let phase: Beat | "" = "";
  let seen = true;
  let paused = false;
  let dots: SVGRectElement[] = [];
  let legs: SVGPathElement[] = [];
  let typing: (() => void) | undefined;

  const say = (text: string) => {
    const g = el.querySelector<SVGGElement>(".st")!;
    typing?.();
    g.style.opacity = text ? "1" : "0.35";
    const line = g.querySelector("text")!;
    if (text) typing = decode(line, text);
    else line.textContent = "";
  };
  const finish = () => {
    el.querySelector(`.c[data-i="${act}"]`)?.classList.add("on");
    all(".n").forEach((n) => n.classList.add("on"));
    say(ROUTES[act]![3]);
  };
  const start = (i: number) => {
    act = i;
    t = 0;
    phase = "";
    legs = [];
    for (const w of all<SVGPathElement>(".w")) {
      const on = Number(w.dataset.w) === i;
      w.classList.toggle("on", on);
      if (on) {
        legs.push(w);
        w.parentNode!.append(w);
      }
    }
    all(".c,.n,.a").forEach((c) => c.classList.toggle("on", (c as SVGGElement).dataset.a === String(i)));
    dots.forEach((d) => (d.style.opacity = "0"));
    say("");
    if (still() || paused) finish();
  };
  const lay = () => {
    const now = stage.clientWidth > 820;
    if (now === wide) return;
    wide = now;
    const { size, lines, nodes, capy: s, world: g } = layout(now);
    el.setAttribute("viewBox", `0 0 ${size[0]} ${size[1]}`);
    for (const [node, p] of [[capy, s], [earth, g]] as const) Object.assign(node.style, { left: `${(p[0] / size[0]) * 100}%`, top: `${(p[1] / size[1]) * 100}%`, width: `${(p[2] / size[0]) * 100}%` });
    el.innerHTML = `<g>${lines.map((l, i) => l.map((d) => `<path class="w" data-w="${i}" d="${d}"/>`).join("")).join("")}</g><g class="pk">${'<rect width="6" height="6"/>'.repeat(7)}</g>${nodes}`;
    dots = all<SVGRectElement>(".pk rect");
    start(act);
  };
  const ride = (path: SVGPathElement, p: number) => {
    const n = path.getTotalLength();
    dots.forEach((d, k) => {
      const s = p * n - k * 9;
      d.style.opacity = s > 0 && s < n ? String(1 - k * 0.13) : "0";
      if (s <= 0) return;
      const q = path.getPointAtLength(s);
      d.setAttribute("x", String(Math.round(q.x / 3) * 3 - 3));
      d.setAttribute("y", String(Math.round(q.y / 3) * 3 - 3));
    });
  };
  const enter: Record<Beat, () => void> = {
    ask: () => {},
    go: () => {
      figure?.engine?.pulse?.();
      say("On it");
    },
    card: () => {
      el.querySelector(`.c[data-i="${act}"]`)?.classList.add("on");
      say(ROUTES[act]![3]);
    },
    out: () => {},
    land: () => {
      ball.pulse();
      all(".n").forEach((n, k) => setTimeout(() => phase === "land" && n.classList.add("on"), k * 90));
      const a = earth.getBoundingClientRect();
      const b = stage.closest("[data-field]")!.getBoundingClientRect();
      field()?.pulse(a.left - b.left + a.width / 2, a.top - b.top + a.height / 2);
    },
    next: () => start((act + 1) % ROUTES.length),
  };
  new ResizeObserver(lay).observe(stage);
  lay();
  onView(stage, (on) => (seen = on));
  capy.addEventListener("click", () => (figure?.engine as { hop?(): void } | undefined)?.hop?.());
  el.addEventListener("click", (e) => {
    const g = (e.target as Element).closest<SVGGElement>("[data-i],[data-a]");
    if (g) start(Number(g.dataset.i ?? g.dataset.a));
  });
  if (still()) return;
  if (pause) {
    pause.hidden = false;
    pause.addEventListener("click", () => {
      paused = !paused;
      pause.setAttribute("aria-pressed", String(paused));
      pause.setAttribute("aria-label", `${paused ? "Play" : "Pause"} the drawing`);
      start(act);
    });
  }
  run((_, dt) => {
    if (!seen || paused) return;
    t += dt;
    const beat = BEATS.findLast((b) => t >= b[1])![0];
    if (beat !== phase) {
      phase = beat;
      enter[beat]();
      if (beat === "next") return;
    }
    if (phase === "ask") ride(legs[0]!, t / 750);
    else if (phase === "go") ride(legs[1]!, (t - 750) / 900);
    else if (phase === "out") ride(legs[2]!, (t - 2300) / 900);
    else dots.forEach((d) => (d.style.opacity = "0"));
  });
}
