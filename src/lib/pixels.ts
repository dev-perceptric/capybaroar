// Pixel effects on canvas: the field of plus marks, the turning globe, a cover that clears block by block, and text that
// arrives as blocks. They share one clock of about 16 steps a second, like the line figures, so the page moves as one
// machine. With reduced motion everything is drawn once and stays still.
import { WORLD } from "./world";

export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEP = 60;
// Yellow for blocks, and its deeper step for thin marks on white.
const YELLOW = "#ffd202";
const MARK = "#e6b800";

type Job = (now: number, dt: number) => boolean | void;
// A job returns false when it has nothing left to do.
const jobs = new Set<Job>();
let raf = 0;
let last = 0;
const loop = (now: number) => {
  raf = jobs.size ? requestAnimationFrame(loop) : 0;
  if (now - last < STEP) return;
  const dt = Math.min(200, now - last);
  last = now;
  for (const j of jobs) if (j(now, dt) === false) jobs.delete(j);
};
/** Runs a job on the shared clock. Returns the way to stop it. */
export function run(job: Job) {
  jobs.add(job);
  if (!raf) {
    last = performance.now() - STEP;
    raf = requestAnimationFrame(loop);
  }
  return () => void jobs.delete(job);
}

/** Calls back as an element enters and leaves the screen. Returns the way to stop. */
export function onView(el: Element, fn: (on: boolean) => void) {
  const io = new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting)), { threshold: 0.12 });
  io.observe(el);
  return () => io.disconnect();
}

function fit(c: HTMLCanvasElement) {
  const w = c.clientWidth;
  const h = c.clientHeight;
  const r = Math.min(devicePixelRatio || 1, 2);
  c.width = w * r;
  c.height = h * r;
  const g = c.getContext("2d")!;
  g.scale(r, r);
  return { g, w, h, r };
}

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export type FieldKind = "rise" | "pan" | "band" | "word" | "whisper";
// Where the marks start (0 is the top), how dense they get at the bottom, and how strong they are.
const FIELD: Record<FieldKind, [number, number, number]> = { rise: [0.5, 0.5, 0.42], pan: [0.84, 0.32, 0.8], band: [0.7, 0.45, 0.6], word: [0.45, 0.36, 0.8], whisper: [0.68, 0.34, 0.36] };

export type Field = { pulse: (x: number, y: number, radius?: number) => void; redraw: () => void; destroy: () => void };

/**
 * A field of plus marks that rises from the bottom of its box. The pointer paints marks as it passes over `host`, and
 * they fade again; `pulse` sends a ring out from a point. "word" also spells the name in it.
 */
export function field(c: HTMLCanvasElement, kind: FieldKind, host: HTMLElement | null): Field {
  const [from, cap, alpha] = FIELD[kind];
  const ink = kind === "band" ? "#b98a00" : kind === "word" ? YELLOW : MARK;
  let g: CanvasRenderingContext2D;
  let w = 0;
  let h = 0;
  let q = 7;
  let a = 2.5;
  let cols = 0;
  let rows = 0;
  let v = new Float32Array(0);
  let heat = new Float32Array(0);
  let solid = new Uint8Array(0);
  let base: HTMLCanvasElement | null = null;
  let at: [number, number] | null = null;
  let rings: { x: number; y: number; r: number; t: number }[] = [];
  let stop: (() => void) | null = null;
  const plus = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.fillRect(x - a, y - 0.5, a * 2, 1);
    ctx.fillRect(x - 0.5, y - a, 1, a * 2);
  };
  const word = () => {
    const o = document.createElement("canvas");
    o.width = w;
    o.height = h;
    const t = o.getContext("2d", { willReadFrequently: true })!;
    const name = "Capybaroar";
    const font = getComputedStyle(document.body).fontFamily;
    let f = h * 0.8;
    t.font = `600 ${f}px ${font}`;
    f *= Math.min(1.3, (w * 0.96) / t.measureText(name).width);
    t.font = `600 ${f}px ${font}`;
    t.fillText(name, (w - t.measureText(name).width) / 2, h * 0.72);
    const d = t.getImageData(0, 0, w, h).data;
    for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) solid[j * cols + k] = d[(Math.min(h - 1, j * q + (q >> 1)) * w + Math.min(w - 1, k * q + (q >> 1))) * 4 + 3]! > 90 ? 1 : 0;
  };
  const build = () => {
    if (!c.clientWidth || !c.clientHeight || (c.clientWidth === w && c.clientHeight === h)) return;
    const s = fit(c);
    ({ g, w, h } = s);
    const small = kind === "word" && w < 700;
    q = small ? 4 : 7;
    a = small ? 1.5 : 2.5;
    cols = Math.ceil(w / q);
    rows = Math.ceil(h / q);
    v = new Float32Array(cols * rows);
    heat = new Float32Array(cols * rows);
    solid = new Uint8Array(cols * rows);
    if (kind === "word") word();
    const random = seeded(77);
    base = document.createElement("canvas");
    base.width = c.width;
    base.height = c.height;
    const b = base.getContext("2d")!;
    b.scale(s.r, s.r);
    b.fillStyle = ink;
    for (let j = 0, i = 0; j < rows; j++)
      for (let k = 0; k < cols; k++, i++) {
        v[i] = random();
        const x = k * q + q / 2;
        const y = j * q + q / 2;
        const t = Math.max(0, (y / h - from) / (1 - from));
        if (solid[i]) {
          b.globalAlpha = 1;
          plus(b, x, y);
        } else if (v[i]! < t * t * cap + t * 0.06) {
          b.globalAlpha = alpha;
          plus(b, x, y);
        } else if (v[i]! < 0.62) {
          b.globalAlpha = 0.22;
          b.fillRect(x, y, 1, 1);
        }
      }
    g.clearRect(0, 0, w, h);
    g.drawImage(base, 0, 0, w, h);
  };
  const warm = (x: number, y: number, r: number, amount: (d: number) => number) => {
    const k0 = Math.max(0, Math.floor((x - r) / q));
    const k1 = Math.min(cols - 1, Math.ceil((x + r) / q));
    const j0 = Math.max(0, Math.floor((y - r) / q));
    const j1 = Math.min(rows - 1, Math.ceil((y + r) / q));
    for (let j = j0; j <= j1; j++)
      for (let k = k0; k <= k1; k++) {
        const m = amount(Math.hypot(k * q - x, j * q - y));
        const i = j * cols + k;
        if (m > heat[i]!) heat[i] = m;
      }
  };
  const tick: Job = (now) => {
    let live = false;
    if (at) {
      warm(at[0], at[1], 92, (d) => (d < 92 ? 0.85 * (1 - d / 92) : 0));
      live = true;
    }
    rings = rings.filter((o) => now - o.t < 1100);
    for (const o of rings) {
      const p = Math.max(0, now - o.t) / 1100;
      const r = p * o.r;
      warm(o.x, o.y, r + 24, (d) => (Math.abs(d - r) < 20 ? 0.8 * (1 - p) : 0));
      live = true;
    }
    g.clearRect(0, 0, w, h);
    g.globalAlpha = 1;
    g.drawImage(base!, 0, 0, w, h);
    g.fillStyle = ink;
    for (let i = 0; i < heat.length; i++) {
      const m = heat[i]!;
      if (m < 0.03) continue;
      live = true;
      heat[i] = m * 0.84;
      if (v[i]! > m) continue;
      const x = (i % cols) * q + q / 2;
      const y = Math.floor(i / cols) * q + q / 2;
      if (solid[i]) g.clearRect(x - q / 2, y - q / 2, q, q);
      else {
        g.globalAlpha = Math.min(1, 0.35 + m);
        plus(g, x, y);
      }
    }
    if (!live) stop = null;
    return live;
  };
  const go = () => {
    if (!stop && base && !still()) stop = run(tick);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const b = c.getBoundingClientRect();
    at = [e.clientX - b.left, e.clientY - b.top];
    go();
  };
  const leave = () => {
    at = null;
  };
  const seen = new ResizeObserver(build);
  seen.observe(c);
  build();
  host?.addEventListener("pointermove", move);
  host?.addEventListener("pointerleave", leave);
  return {
    pulse: (x, y, r = 700) => {
      rings.push({ x, y, r, t: performance.now() });
      go();
    },
    redraw: () => {
      w = 0;
      build();
    },
    destroy: () => {
      seen.disconnect();
      stop?.();
      host?.removeEventListener("pointermove", move);
      host?.removeEventListener("pointerleave", leave);
    },
  };
}

/** The world as a halftone that turns while it's on screen. `pulse` sends a ring over it from the left. */
export function globe(c: HTMLCanvasElement) {
  const land = Uint8Array.from(atob(WORLD), (x) => x.charCodeAt(0));
  const isLand = (lon: number, lat: number) => {
    const x = Math.floor(((((lon / 6.28318) % 1) + 1) % 1) * 120);
    const i = Math.min(59, Math.max(0, Math.floor((0.5 - lat / 3.14159) * 60))) * 120 + x;
    return (land[i >> 3]! >> (i & 7)) & 1;
  };
  let g: CanvasRenderingContext2D;
  let w = 0;
  let turn = 1.9;
  let hit = -1e9;
  let stop: (() => void) | null = null;
  const draw = (now: number) => {
    const R = w / 2 - 2;
    const q = Math.max(3.6, w / 46);
    const ct = Math.cos(0.35);
    const st = Math.sin(0.35);
    const p = (now - hit) / 900;
    g.clearRect(0, 0, w, w);
    g.fillStyle = YELLOW;
    for (let y = -R + q / 2; y < R; y += q)
      for (let x = -R + q / 2; x < R; x += q) {
        const n = (x * x + y * y) / (R * R);
        if (n > 1) continue;
        const X = x / R;
        const Y = -y / R;
        const Z = Math.sqrt(1 - n);
        const y2 = Y * ct + Z * st;
        const z2 = Z * ct - Y * st;
        const on = isLand(Math.atan2(X, z2) + turn, Math.asin(Math.max(-1, Math.min(1, y2))));
        const ring = p < 1 && Math.abs((X + 1) / 2 - p) < 0.09;
        const s = ring ? q - 0.6 : on ? q * 0.78 : q * (0.2 + 0.16 * (1 - Z));
        g.globalAlpha = ring || on ? 1 : 0.75;
        g.fillRect(w / 2 + x - s / 2, w / 2 + y - s / 2, s, s);
      }
  };
  const size = () => {
    if (!c.clientWidth || c.clientWidth === w) return;
    ({ g, w } = fit(c));
    draw(0);
  };
  const seen = new ResizeObserver(size);
  seen.observe(c);
  size();
  const off = onView(c, (on) => {
    stop?.();
    stop = null;
    if (on && !still())
      stop = run((now, dt) => {
        turn += dt * 0.00022;
        if (w) draw(now);
      });
  });
  return {
    pulse: () => {
      hit = performance.now();
    },
    destroy: () => {
      seen.disconnect();
      off();
      stop?.();
    },
  };
}

/** Covers an element in blocks and clears them, once. It never hides anything that isn't playing. */
export function dissolve(el: HTMLElement, { color = "#efefef", size = 16, time = 520 }: { color?: string; size?: number; time?: number } = {}) {
  if (still() || !el.clientWidth) return () => {};
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;border-radius:inherit";
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  el.append(c);
  const { g, w, h } = fit(c);
  const cols = Math.ceil(w / size);
  const t = Float32Array.from({ length: cols * Math.ceil(h / size) }, (_, i) => 0.62 * Math.random() + 0.38 * ((i % cols) / cols));
  const t0 = performance.now();
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  const stop = run((now) => {
    const p = ((now - t0) / time) * 1.12;
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < t.length; i++)
      if (t[i]! > p - 0.1) {
        g.fillStyle = t[i]! < p ? YELLOW : color;
        g.fillRect((i % cols) * size, Math.floor(i / cols) * size, size, size);
      }
    if (p > 1.12) {
      c.remove();
      return false;
    }
  });
  return () => {
    stop();
    c.remove();
  };
}

/** A small burst of pixels from a point on the screen, for the moment a post goes live. */
export function burst(x: number, y: number) {
  if (still()) return;
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.style.cssText = `position:fixed;left:${x - 160}px;top:${y - 160}px;width:320px;height:320px;pointer-events:none;z-index:120`;
  document.body.append(c);
  const { g, w, h } = fit(c);
  const t0 = performance.now();
  const bits = Array.from({ length: 46 }, () => {
    const a = Math.random() * 6.28;
    const s = 0.05 + Math.random() * 0.15;
    return [Math.cos(a) * s, Math.sin(a) * s * 0.7 - 0.05, 3 + Math.floor(Math.random() * 3)] as const;
  });
  run((now) => {
    const t = now - t0;
    g.clearRect(0, 0, w, h);
    g.fillStyle = YELLOW;
    g.globalAlpha = Math.max(0, 1 - t / 850);
    for (const [a, b, s] of bits) g.fillRect(Math.round((160 + a * t) / 3) * 3, Math.round((160 + b * t + 0.00016 * t * t) / 3) * 3, s, s);
    if (t > 850) {
      c.remove();
      return false;
    }
  });
}

/** Text that arrives as blocks, in a quarter of a second. For short mono labels. Returns the way to stop it. */
export function decode(el: Element, text: string) {
  if (still()) {
    el.textContent = text;
    return () => {};
  }
  const blocks = "█▓▒░";
  const t0 = performance.now();
  return run((now) => {
    const n = Math.floor(((now - t0) / 260) * text.length);
    el.textContent = text.slice(0, n) + [...text.slice(n, n + 4)].map((x, i) => (x === " " ? " " : (blocks[3 - i] ?? ""))).join("");
    if (n >= text.length) {
      el.textContent = text;
      return false;
    }
  });
}
