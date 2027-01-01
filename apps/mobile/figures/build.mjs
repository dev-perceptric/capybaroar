// Bundles the figures the app uses into one page, kept as text in src/ui/figureDoc.ts. Run it after changing
// entry.ts, the figures in src/vendor/hairline or src/lib/pixels.ts: node figures/build.mjs
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const out = await build({ entryPoints: [here("entry.ts")], bundle: true, minify: true, write: false, format: "iife", target: "safari17", legalComments: "none" });
const js = out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

const dots = "M0 0h1v1H0zM2 2h1v1H2z";
const tile = (id, paper, ink, strength = 1) => `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse">${paper ? `<path fill="${paper}" d="M0 0h4v4H0z"/>` : ""}<path fill="${ink}" fill-opacity="${strength}" d="${dots}"/></pattern>`;
// The same colors as .hl and .hl-white in src/app/globals.css, and a dark set.
const css = `
*{margin:0;box-sizing:border-box}html,body{height:100%;overflow:hidden;background:transparent;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
canvas{position:absolute;inset:0;width:100%;height:100%}
#wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#figure{aspect-ratio:5/4;width:min(100%,125vh);outline:0}
svg{overflow:visible}
html{--hairline-plate:#fff;--hairline-hi:#ffd202;--hairline-edge:#130f0c;--hairline-mid:#a9a4a0;--hairline-lo:#dcd9d7;--hairline-stroke:1.1;--on:#262209;--hi:url(#a);--md:url(#b);--sh:url(#c)}
html.dark{--hairline-plate:#1e1a17;--hairline-edge:#f7f5f2;--hairline-mid:#8f8984;--hairline-lo:#4a443f;--md:url(#e);--sh:url(#f)}
html.band{--hairline-plate:#ffd202;--hairline-hi:#fff;--hairline-edge:#262209;--hairline-mid:#26220999;--hairline-lo:#26220955;--hi:url(#g);--md:url(#h);--sh:url(#i)}
.sil.md{fill:var(--md)}.sil.hi{fill:var(--hi);stroke:var(--hairline-edge)}
.nf{fill:none}.nf.hi{stroke:var(--on)}.nf.eye{fill:var(--hairline-edge);stroke:var(--hairline-edge)}
.sh{fill:var(--sh);stroke:none}.lb{font:11px ui-monospace,monospace;fill:var(--hairline-mid)}`;
const defs = [tile("a", "#ffd202", "#d9a800"), tile("b", "#ffffff", "#e6b800"), tile("c", "", "#130f0c", 0.34), tile("e", "#1e1a17", "#e6b800"), tile("f", "", "#f7f5f2", 0.25), tile("g", "#ffffff", "#e6b800"), tile("h", "#ffe680", "#ffffff"), tile("i", "", "#262209", 0.4)].join("");
const license = readFileSync(here("../../../src/vendor/hairline/LICENSE"), "utf8").replace(/--/g, "");
const html = `<!doctype html><!-- Line figures: Hairline. ${license} --><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'unsafe-inline';style-src 'unsafe-inline'"><title>Drawing</title><style>${css}</style></head><body aria-hidden="true"><svg width="0" height="0" style="position:absolute"><defs>${defs}</defs></svg><canvas></canvas><div id="wrap"><div id="figure"></div></div><script>window.CONFIG=__CONFIG__</script><script>${js}</script></body></html>`;
writeFileSync(here("../src/ui/figureDoc.ts"), `// Made by figures/build.mjs: change figures/entry.ts, not this file.\n// Line figures: Hairline by Lucas Marques, MIT (src/vendor/hairline/LICENSE in the web app), and our own capybara.\nexport const FIGURE_DOC = ${JSON.stringify(html)};\n`);
console.log(`figureDoc.ts ${Math.round(html.length / 1024)} KB`);
