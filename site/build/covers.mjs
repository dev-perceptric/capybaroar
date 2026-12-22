// Blog covers: line scenes on the Hairline engine (docs/blog-covers.md has the rules). No words on the picture: the
// post's title sits on the page. Each post gets a scene from its type, an object from its topic and the real logos of
// the networks or tools it covers, so a writer (or an agent) only picks those. Everything random is seeded by the
// slug, so a cover only changes when its spec or these files do.
//
//   node site/build/covers.mjs                 render every cover in covers.json
//   node site/build/covers.mjs <slug> ...      render only these
//   node site/build/covers.mjs --part 1/3      render one third of them, to run three at once
//   node site/build/covers.mjs --alts          only rewrite cover-alt.json, the alt text of every cover
//
// Writes site/public/img/blog/<slug>.webp (2400x1260, for the post and the blog list) and <slug>.jpg (1200x630, for
// og:image). Objects come from cover-kit.mjs and cover-art/ (drawings by Hairline, MIT), scenes from cover-scenes.mjs.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createRequire } from "node:module";
import { floor, rngFor, hashOf, TONE, SPRITE, W, H, OUT } from "./cover-stage.mjs";
import { sceneFor, altFor } from "./cover-scenes.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const sharp = require("sharp");
const HERE = fileURLToPath(new URL(".", import.meta.url));

const CSS = `
html,body{margin:0;background:#fff}
.k{--ink:#262622;--mid:#6f6f6a;--lo:#b4b4ae;--plate:#fff;--y:#ffd202;--side:#f2bf00;--wside:#f1f1ec;--cr:#b58d00}
.k path,.k ellipse,.k circle,.k rect,.k line,.k polygon,.k use{fill:var(--plate);stroke:var(--mid);stroke-width:2.2;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.k .sil{stroke:var(--ink);stroke-width:2.7}
.k .lo{stroke:var(--lo)}
.k .nf{fill:none}
.k .hi{fill:var(--y)}
.k .nf.hi{fill:none;stroke:var(--ink)}
.k .sil.hi~.nf.lo{stroke:var(--lo)}
.k .fo{stroke:none}
.k .ink{fill:var(--ink)}
.k .dash{stroke-dasharray:1 7}
.k .thick{stroke:var(--ink);stroke-width:4.5}
.k .tick{stroke:var(--ink);stroke-width:4}
.k .huge{stroke:var(--ink);stroke-width:8}
.k .hot{stroke:var(--ink);stroke-width:4}
.k .g{fill:#d3d3cd}.k .g2{fill:#ecece8}.k .g3{fill:#e4e4df}.k .y{fill:var(--y)}.k .ys{fill:#fff2b1}.k .yd{fill:#c79f00}.k .w{fill:#fff}
.k .edge *{fill:var(--ink);stroke:var(--ink);stroke-width:5.4}
.k .body *{stroke:none;fill:var(--plate)}
.k .body.hi *{fill:var(--side)}
.k .body.round.hi *{fill:var(--y)}
.k .side{fill:var(--side)}.k .wside{fill:var(--wside)}
.k .glass{fill:#fff;fill-opacity:.62;stroke:none}
.k .w2{stroke:#fff}
.k use.cr-f{fill:var(--plate);stroke:none}.k use.cr-f.hi{fill:var(--y);stroke:none}
.k use.cr-a{fill:none;stroke:var(--lo)}.k use.cr-b{fill:none;stroke:var(--plate)}
.k .cr{stroke:var(--cr)}
.k .tube-e,.k .tube-b{vector-effect:none}.k .tube-e{fill:none;stroke:var(--ink)}.k .tube-b{fill:none;stroke:var(--plate)}.k .tube-b.hi{stroke:var(--y)}
.k .dot{stroke:none;fill:var(--ink)}.k .dot.m{fill:var(--ink)}.k .dot.off{fill:var(--lo)}
.k .wave{stroke-width:5}
.k .logo path,.k .logo use,.k .logo rect,.k .logo circle{stroke:none;vector-effect:none}
.k .wire{stroke:var(--mid);stroke-width:3.5;stroke-dasharray:1 10}
.k.sun{--y:#fff2b1;--side:#ffe58a;--cr:#c79f00;--ink:#262209;--mid:#5d5420;--lo:#c9c3a0}
`;

// Paper for most covers, soft yellow for a third of them and full yellow for one in seven, so the blog list has rhythm.
const toneOf = (spec) => { if (TONE[spec.tone]) return spec.tone; const h = hashOf(`${spec.slug}:tone`) % 14; return h < 2 ? "sun" : h < 7 || spec.bg === "yolk" && h < 9 ? "yolk" : "paper"; };

export function svgFor(spec) {
  const tone = toneOf(spec);
  return `<svg id="c" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block"><defs>${SPRITE}<clipPath id="lr"><rect width="100" height="100" rx="23"/></clipPath></defs>${floor(tone, rngFor(`${spec.slug}:floor`))}<g class="k ${tone}">${sceneFor(spec)}</g></svg>`;
}

// Runs in the page once the scene is drawn. It moves the smaller of two things aside when one hides too much of the
// other (a logo has to stay readable), then centers the scene and scales it to the safe zone.
function settle() {
  const K = document.querySelector(".k"), items = [...K.querySelectorAll(".it")].map((g) => ({ g, logo: g.dataset.kind === "logo", dx: 0, dy: 0 }));
  const fit = () => { K.removeAttribute("transform"); const b = K.getBBox(), s = Math.max(0.6, Math.min(1.1, 1060 / b.width, 540 / b.height)); K.setAttribute("transform", `translate(${600 - s * (b.x + b.width / 2)} ${316 - s * (b.y + b.height / 2)}) scale(${s})`); };
  fit();
  for (let round = 0; round < 40; round++) {
    let moved = false;
    for (const it of items) {
      const r = (it.logo ? it.g.querySelector(".logo") : it.g).getBoundingClientRect(), by = new Map(); let own = 0, hid = 0;
      for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) {
        const stack = document.elementsFromPoint(r.left + r.width * (0.05 + i * 0.09), r.top + r.height * (0.05 + j * 0.09)).map((e) => e.closest(".it")), top = stack.find(Boolean);
        if (!stack.includes(it.g)) continue;
        if (top === it.g) own++; else { hid++; by.set(top, (by.get(top) || 0) + 1); }
      }
      if (hid / (own + hid || 1) <= (it.logo ? 0 : 0.3)) continue;
      const over = items.find((o) => o.g === [...by].sort((a, b) => b[1] - a[1])[0][0]), a = it.g.getBoundingClientRect(), b = over.g.getBoundingClientRect();
      const small = a.width * a.height < b.width * b.height ? it : over, S = small === it ? a : b, L = small === it ? b : a;
      small.dx += (S.left + S.width / 2 < L.left + L.width / 2 ? -1 : 1) * 15;
      small.g.setAttribute("transform", `translate(${small.dx} ${small.dy})`);
      moved = true;
    }
    if (!moved) break;
    fit();
  }
}
export const pageFor = (spec) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${svgFor(spec)}<script>(${settle})()</script></body></html>`;

export async function render(specs) {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  for (const spec of specs) {
    await page.setContent(pageFor(spec), { waitUntil: "load" });
    const png = await page.screenshot({ type: "png" });
    await Promise.all([
      sharp(png).webp({ quality: 84 }).toFile(join(OUT, `${spec.slug}.webp`)),
      sharp(png).resize(W, H).jpeg({ quality: 86, mozjpeg: true }).toFile(join(OUT, `${spec.slug}.jpg`)),
    ]);
    console.log("cover", spec.slug);
  }
  await browser.close();
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const all = JSON.parse(readFileSync(join(HERE, "covers.json"), "utf8"));
  const facts = Object.values(JSON.parse(readFileSync(join(HERE, "listicles", "facts.json"), "utf8")));
  const names = Object.fromEntries(facts.filter((f) => f.domain).map((f) => [f.domain, f.name]));
  writeFileSync(join(HERE, "cover-alt.json"), `${JSON.stringify(Object.fromEntries(all.map((s) => [s.slug, altFor(s, names)])), null, 1)}\n`);
  if (process.argv.includes("--alts")) process.exit(0);
  const args = process.argv.slice(2), p = args.indexOf("--part");
  const [n, of] = p < 0 ? [1, 1] : args.splice(p, 2)[1].split("/").map(Number);
  const missing = args.filter((x) => !all.some((s) => s.slug === x));
  if (missing.length) throw new Error(`No cover in covers.json for: ${missing.join(", ")}`);
  await render((args.length ? all.filter((s) => args.includes(s.slug)) : all).filter((_, i) => i % of === n - 1));
}
