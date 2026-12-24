// The stage every blog cover stands on: seeds, logos, the calendar floor and the list of things in a scene.
// cover-kit.mjs draws the objects, cover-scenes.mjs arranges them and covers.mjs renders the files.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { at, OBJ, stand, flat, useLogos, r2 } from "./cover-kit.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const PUB = join(HERE, "..", "public");
const OUT = join(PUB, "img", "blog");
const W = 1200;
const H = 630;

// ─── Seeds ───────────────────────────────────────────────────────────────────────────────────────────────────────

function hashOf(s) { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function rngFor(seed) {
  let a = hashOf(seed);
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ─── Logos ───────────────────────────────────────────────────────────────────────────────────────────────────────

const NETS = ["instagram", "facebook", "tiktok", "linkedin", "youtube", "x", "threads", "pinterest", "bluesky", "mastodon", "discord", "telegram", "wordpress"];
const AIS = ["claude", "chatgpt", "cursor"];
const index = readFileSync(join(PUB, "index.html"), "utf8");
const SPRITE = [...index.matchAll(/<symbol id="(?:n|a)-[a-z]+"[\s\S]*?<\/symbol>/g)].map((m) => m[0]).join("");
const dataUrl = (file, type) => `data:${type};base64,${readFileSync(file).toString("base64")}`;
const MARK = dataUrl(join(PUB, "icon.svg"), "image/svg+xml");
const cache = new Map();
const toolLogo = (dom) => { if (!cache.has(dom)) cache.set(dom, dataUrl(join(HERE, "cover-logos", `${dom}.png`), "image/png")); return cache.get(dom); };

// A logo on a face w units wide. Networks and AI tools sit in the middle; app icons fill the face with a thin white rim.
// eslint-disable-next-line react-hooks/rules-of-hooks -- not a React hook, it only shares the prefix
useLogos((kind, w, o = {}) => {
  if (NETS.includes(kind) || AIS.includes(kind)) { const s = w * (o.pad ?? 0.6), m = (w - s) / 2; return `<g class="logo"><svg x="${r2(m)}" y="${r2(m)}" width="${r2(s)}" height="${r2(s)}" viewBox="0 0 24 24"><use href="#${AIS.includes(kind) ? "a" : "n"}-${kind}"/></svg></g>`; }
  const s = w * (kind === "capybaroar" ? 0.74 : 0.78), m = (w - s) / 2;
  return `<g class="logo"><svg x="${r2(m)}" y="${r2(m)}" width="${r2(s)}" height="${r2(s)}" viewBox="0 0 100 100"><image href="${kind === "capybaroar" ? MARK : toolLogo(kind)}" width="100" height="100" clip-path="url(#lr)" preserveAspectRatio="xMidYMid slice"/></svg></g>`;
});

// ─── Drawings from Hairline, saved as they stand ─────────────────────────────────────────────────────────────────

const art = (name, sx, sy, k = 1) => {
  if (!cache.has(name)) { const s = readFileSync(join(HERE, "cover-art", `${name}.svg`), "utf8"); cache.set(name, { box: s.match(/data-box="([^"]+)"/)[1].split(" ").map(Number), body: s.replace(/^<svg[^>]*>|<\/svg>\s*$/g, "") }); }
  const { box: b, body } = cache.get(name), cx = (b[0] + b[2]) / 2;
  return `<g transform="translate(${r2(sx - cx * k)} ${r2(sy - b[3] * k)}) scale(${k})">${body}</g>`;
};

// ─── The floor: Capybaroar's calendar, seen from the same corner ─────────────────────────────────────────────────
// Rounded days in weeks of seven, lying on the ground. They fill in toward the edges and leave the middle clear.

const TONE = {
  paper: { bg: "#fafafa", day: "#efefec", on: "#ffe98a" },
  yolk: { bg: "#fff8d6", day: "#ffefab", on: "#ffdf57" },
  sun: { bg: "#ffd202", day: "#fac900", on: "#ffe15a" },
};
function floor(tone, rnd) {
  const T = TONE[tone], P = at(W / 2, H / 2, 1), step = 58, cell = 46;
  let a = "", b = "";
  for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
    const x = i * step + Math.floor(i / 7) * 16, y = j * step, [sx, sy] = P(x + cell / 2, y + cell / 2, 0);
    if (sx < -60 || sx > W + 60 || sy < -40 || sy > H + 40) continue;
    const e = Math.min(1, Math.max(0, (Math.hypot((sx - W / 2) / (W * 0.5), (sy - H * 0.52) / (H * 0.56)) - 0.7) / 0.5));
    if (rnd() > e * 0.62) continue;
    const q = [[x + 9, y], [x + cell - 9, y], [x + cell, y + 9], [x + cell, y + cell - 9], [x + cell - 9, y + cell], [x + 9, y + cell], [x, y + cell - 9], [x, y + 9]].map(([u, v]) => P(u, v, 0));
    const c = [[x + cell, y], [x + cell, y + cell], [x, y + cell], [x, y]].map(([u, v]) => P(u, v, 0)), f = (p) => `${r2(p[0])} ${r2(p[1])}`;
    const d = `M${f(q[0])}L${f(q[1])}Q${f(c[0])} ${f(q[2])}L${f(q[3])}Q${f(c[1])} ${f(q[4])}L${f(q[5])}Q${f(c[2])} ${f(q[6])}L${f(q[7])}Q${f(c[3])} ${f(q[0])}Z`;
    if (rnd() < 0.075) b += d; else a += d;
  }
  return `<rect width="${W}" height="${H}" fill="${T.bg}"/><path d="${a}" fill="${T.day}"/><path d="${b}" fill="${T.on}"/>`;
}

// ─── A scene is a list of things on the floor, drawn back to front ───────────────────────────────────────────────

class Scene {
  constructor(spec) {
    this.spec = spec;
    this.rnd = rngFor(`${spec.slug}:${spec.take || 2}`); // "take": another number, another arrangement
    this.items = [];
    this.saw = []; // the names of the objects and logos put down, for the alt text
    this.logos = [];
    this.wires = "";
    this.flip = this.rnd() < 0.5;
    this.face = this.flip ? "y" : "x";
  }
  x(sx) { return this.flip ? W - sx : sx; }
  /** Puts an object's floor point at (sx, sy). Side to side is mirrored on half the covers. */
  put(name, sx, sy, s = 1, o = {}) { this.saw.push(name); for (const k of [...(o.nets || []), ...(o.logos || []), o.a, o.b, o.logo]) if (k) this.logos.push(k); const X = this.x(sx); this.items.push([sy + (o.dz || 0), OBJ[name](at(X, sy, s), { face: this.face, rnd: this.rnd, ...o })]); return this; }
  logo(kind, sx, sy, w = 130, o = {}) { if (kind) this.logos.push(kind); if (kind) this.items.push([sy + (o.dz || 0), stand(at(this.x(sx), sy, 1), kind, { w, face: this.face, ...o }), "logo"]); return this; }
  tile(kind, sx, sy, w = 130, o = {}) { if (kind) this.logos.push(kind); if (kind) this.items.push([sy + (o.dz || 0), flat(at(this.x(sx), sy, 1), kind, { w, ...o }), "logo"]); return this; }
  art(name, sx, sy, k, o = {}) { this.saw.push(name); this.items.push([sy + (o.dz || 0), art(name, this.x(sx), sy, k)]); return this; }
  raw(f, sx, sy, s = 1, o = {}) { this.items.push([sy + (o.dz || 0), f(at(this.x(sx), sy, s), this.face), o.kind]); return this; }
  at(sx, sy, s = 1) { return at(this.x(sx), sy, s); }
  /** Makes one thing of everything put down since item n, so it moves as one. */
  group(n) { const g = this.items.splice(n); this.items.push([g[0][0], g.map((i) => i[1]).join("")]); return this; }
  /** A dashed run along the floor from one spot to another, turning once on the grid. */
  wire(ax, ay, bx, by, o = {}) {
    const a = [this.x(ax), ay], b = [this.x(bx), by], dx = b[0] - a[0], dy = b[1] - a[1];
    const u = (dx + 2 * dy) / 2, first = o.turn ?? this.flip, m = first ? [a[0] + u, a[1] + u / 2] : [b[0] - u, b[1] - u / 2];
    this.wires += `<path class="nf wire" d="M${r2(a[0])} ${r2(a[1])}L${r2(m[0])} ${r2(m[1])}L${r2(b[0])} ${r2(b[1])}"/>`;
    return this;
  }
  svg() { return this.wires + this.items.sort((a, b) => a[0] - b[0]).map((i) => `<g class="it" data-kind="${i[2] || ""}">${i[1]}</g>`).join(""); }
}

const nets = (spec, n, extra = ["instagram", "linkedin", "tiktok", "youtube", "facebook"]) => [...new Set([...(spec.networks || []), ...(spec.network ? [spec.network] : []), ...(spec.networks || spec.network ? [] : extra)])].slice(0, n);
const pickOf = (rnd, list) => list[Math.floor(rnd() * list.length)];
export { Scene, nets, pickOf, floor, rngFor, hashOf, TONE, SPRITE, W, H, OUT };
