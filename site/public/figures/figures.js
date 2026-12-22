// Capybaroar's line figures on the Hairline engine (hairline.js, MIT). The capybara and the calendar are drawn for this
// site; the bubbles, dominoes, bricks, bell, tokens and doors come from Ocelot, our sister site. Loaded only when one is
// about to be seen (figure.js). A figure sets no colors: those are in home-v3.css, under .fg.
import HL from "./hairline.js";

const FIGS = {};
{
const hairline=(f)=>{FIGS[f.name]=f};
const { Cam, clamp, lerp, facing, fit, prism, proj, rings, rrect, circ, unproj, r2, spring, stepS, tween, tset, tval, tdone, flatDot, mk, place, pointer, put, register, disposer, solid, hull, poly, open, seg, ringAt, run, fillet, rad } = HL;
const box = (P, f, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, f, o, i, z0, z1); };
const move2 = (ring, x, y) => ring.map((q) => ({ u: q.u + x, v: q.v + y, nu: q.nu, nv: q.nv }));
const disc = (P, f, x, y, R, z0, z1, b = 1) => prism(P, f, move2(circ(R, 40), x, y), move2(circ(R - b, 40), x, y), z0, z1);
/** An upright rounded panel in the x-z plane, from y0 to y1, its face toward the viewer. */
const panel = (P, x0, x1, z0, z1, y0, y1, r) => {
  const o = rrect(x0, z0, x1, z1, r, 5), i = rrect(x0 + 1.6, z0 + 1.6, x1 - 1.6, z1 - 1.6, Math.max(0.4, r - 1.6), 5);
  return { sil: poly(hull(o.map((q) => P(q.u, y0, q.v)).concat(o.map((q) => P(q.u, y1, q.v))))), crease: poly(i.map((q) => P(q.u, y1, q.v))) };
};
const within = ([x, y], pg) => { let c = false; for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) if ((pg[i][1] > y) !== (pg[j][1] > y) && x < ((pg[j][0] - pg[i][0]) * (y - pg[i][1])) / (pg[j][1] - pg[i][1]) + pg[i][0]) c = !c; return c; };
const live = (stage, svg, tick, move, leave, set) => {
  const bag = disposer(), B = register(stage, tick);
  bag.add(B.unregister);
  bag.add(pointer(stage, { move: (p) => { move(p); B.wake(); }, leave: () => { leave(); B.wake(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { set(v); B.wake(); }, destroy: bag.dispose };
};
{
/** Capy: a capybara in a hot spring with a yuzu on its head. As the pointer nears, it lifts its head and roars. */
const R = 64, WATER = 0, LIP = 5;
const HINGE = [20, 27];
const JAW = [[12, 14], [40, 12], [50, 14], [53, 21], [50, 27], [14, 30]];
const TOPS = [[4, 25], [22, 23], [54, 20], [59, 26], [59, 41], [52, 48], [32, 55], [14, 58], [0, 52], [-3, 36]];
const turn = ([x, z], a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - HINGE[0], dz = z - HINGE[1]; return [HINGE[0] + dx * c - dz * s, HINGE[1] + dx * s + dz * c]; };
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-R - 7, R + 7, -16], [R + 7, -R - 7, -16], [R * 0.7, R * 0.7, -20], [0, 0, 84], [84, -20, 30]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let loud = value, over = false, was = NaN;
  // the tub, its water, and rings on the water
  put(solid(g), disc(P, front, 0, 0, R + 7, -18, LIP, 2));
  mk("path", { d: poly(ringAt(P, circ(R, 72), LIP)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, circ(R, 72), WATER).filter((_, i, a) => a[i][1] < P(0, 0, LIP)[1] - 6).sort((a, b) => a[0] - b[0])) }, g);
  const rip = [0, 1].map(() => mk("path", { class: "nf lo" }, g));
  // a soft loaf: rounded rectangles that shrink as they rise
  const loaf = (x0, y0, x1, y1, r, h, n = 9) => { const pts = []; for (let k = 0; k <= n; k++) { const t = k / n, e = 1 - Math.sqrt(1 - Math.pow(t, 3.2)), i = e * r * 0.62; pts.push(...ringAt(P, rrect(x0 + i, y0 + i, x1 - i, y1 - i, r, 6), h * t)); } return hull(pts); };
  mk("path", { class: "sil", d: poly(loaf(-52, -25, 24, 25, 24, 47)) }, g);
  // fur on the back, and the leg's fold
  [[-34, 24, 16], [-24, 24, 25], [-12, 24, 15], [-3, 24, 24], [-40, 22, 27]].forEach(([x, y, z]) => mk("path", { class: "nf lo", d: seg(P(x, y - 1, z), P(x - 4, y - 1, z - 1)) }, g));
  const head = mk("g", {}, g), Y0 = -15, Y1 = 17;
  const slab = () => ({ back: mk("path", { class: "sil" }, head), face: mk("path", { class: "nf lo" }, head) });
  const earB = [mk("path", { class: "sil" }, head), null];
  const mouth = mk("path", { class: "ink" }, head), jaw = slab(), top = slab();
  const eye = mk("path", { class: "ink" }, head), lid = mk("path", { class: "nf hi" }, head), noses = [0, 1].map(() => mk("path", { class: "ink" }, head));
  const earA = [mk("path", { class: "sil" }, head), mk("path", { class: "nf lo" }, head)];
  const fruit = mk("g", {}, head), ball = mk("circle", { r: 13.5, class: "sil hi" }, fruit), leaf = mk("path", { class: "sil" }, fruit), pore = [0, 1, 2].map(() => mk("circle", { r: 1.1, class: "dot off" }, fruit));
  const arcs = [0, 1, 2].map(() => mk("path", { class: "nf hi wave" }, g));
  const s = spring(0.12, { k: 90, c: 13, eps: 0.002 });
  const curve = (pts, r) => fillet(pts, pts.map(() => r), 5);
  return live(stage, svg, (dt) => {
    const m = stepS(s, dt);
    if (s.x !== was) {
      was = s.x;
      const o = clamp(s.x, 0, 1.15), a = o * 0.52, b = -o * 0.1;
      const T = curve(TOPS.map((q) => turn(q, a)), 10), J = curve(JAW.map((q) => turn(q, b)), 6);
      // slices across the head, each a little smaller toward the cheeks, so it reads as a soft pillow
      const both = (pts, y0, y1) => {
        const cx = pts.reduce((t, q) => t + q[0], 0) / pts.length, cz = pts.reduce((t, q) => t + q[1], 0) / pts.length, out = [];
        for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, k = 1 - 0.2 * (1 - Math.sqrt(1 - Math.pow(Math.abs(u), 3) * 0.98)), y = lerp(y0, y1, i / 10); for (const [x, z] of pts) out.push(P(cx + (x - cx) * k, y, cz + (z - cz) * k)); }
        return hull(out);
      };
      jaw.back.setAttribute("d", poly(both(J, Y0 + 3, Y1 - 2)));
      jaw.face.setAttribute("d", "");
      top.back.setAttribute("d", poly(both(T, Y0, Y1)));
      const gap = [turn([24, 25], a), turn([51, 22], a), turn([49, 26], b), turn([24, 27], b)];
      mouth.setAttribute("d", o > 0.04 ? poly(hull(gap.map(([x, z]) => P(x, Y0 + 5, z)).concat(gap.map(([x, z]) => P(x, Y1 - 3, z))))) : "");
      const at = (x, y, z) => { const [X, Z] = turn([x, z], a); return P(X, y, Z); };
      const oval = (x, y, z, rx, rz) => poly(circ(1, 16).map((q) => at(x + q.u * rx, y, z + q.v * rz)));
      const shut = clamp((o - 0.35) * 3, 0, 1);
      eye.setAttribute("d", shut < 1 ? oval(27, Y1 - 1, 43, 2.5, 3.1 * (1 - shut)) : "");
      lid.setAttribute("d", shut > 0.5 ? open(Array.from({ length: 9 }, (_, i) => { const t = Math.PI * i / 8; return at(27 - 4.4 * Math.cos(t), Y1 - 1, 41.5 + 3.4 * Math.sin(t)); })) : "");
      noses.forEach((n, k) => { const y = k ? 7 : -4; n.setAttribute("d", poly(circ(1, 14).map((q) => at(58.4, y + q.u * 1.7, 39 + q.v * 2.2)))); });
      const ear = (x, y, z, r) => circ(1, 20).map((q) => at(x + q.u * r, y, z + q.v * r * 1.12));
      earB[0].setAttribute("d", poly(hull(ear(6, -13, 58, 5.4).concat(ear(6, -9, 58, 5.4)))));
      earA[0].setAttribute("d", poly(hull(ear(6, 9, 58, 5.6).concat(ear(6, 14, 58, 5.6)))));
      earA[1].setAttribute("d", poly(ear(6, 14, 57.7, 3)));
      const hop = o * o * 15, [fx, fy] = at(27, 0, 56), cy = fy - 10.5 - hop;
      place(ball, [fx, cy]);
      leaf.setAttribute("d", `M${r2(fx)} ${r2(cy - 13)}c2 -7 9 -9 14 -7c-1 6 -7 9 -14 7z`);
      pore.forEach((p, k) => place(p, [fx + [-5, 3, -1][k], cy + [1, 5, -5][k]]));
      const [mx, my] = P(...(() => { const [x, z] = turn([57, 24], (a + b) / 2); return [x, 0, z]; })());
      arcs.forEach((w, k) => { const r = 25 + k * loud * lerp(0.5, 1, clamp(o, 0, 1)), h = 0.6; w.setAttribute("d", open(Array.from({ length: 15 }, (_, i) => { const t = -0.16 + lerp(-h, h, i / 14); return [mx + r * Math.cos(t), my + r * Math.sin(t)]; }))); w.style.opacity = r2(clamp(o * 3.4 - 0.7 - k * 0.7, 0, 1)); });
      rip.forEach((w, k) => w.setAttribute("d", poly(ringAt(P, rrect(-54 - k * 6 - o * 3, -27 - k * 6 - o * 3, 30 + k * 6 + o * 3, 27 + k * 6 + o * 3, 24 + k * 5, 8), WATER))));
      read.textContent = over ? (o > 0.7 ? "roar" : "listening") : "rest";
    }
    return m;
  }, (p) => { over = true; s.t = clamp(1.3 - Math.hypot(p[0] - 240, (p[1] - 130) * 1.1) / 130, 0, 1); }, () => { over = false; s.t = 0.12; }, (v) => { loud = v; was = NaN; });
}
hairline({ name: "capy", means: "A capybara in a hot spring with a yuzu on its head: as the pointer nears, it lifts its head and roars.", rules: [3, 5, 6, 8], range: [9, 14, 17], tour: [[80, 250], [250, 130], [250, 132], [120, 260], null], mount });
}
{
/** Month: a desk calendar lying flat. The day under the pointer lifts off the page, and the posts around it lean up. */
const NX = 5, NY = 4, CELL = 25, POST = { 1: 1, 3: 1, 6: 1, 7: 1, 10: 1, 14: 1, 16: 1, 18: 1 }, REST = 13;
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.6), W = NX * CELL, D = NY * CELL;
  fit(C, [[-7, D + 7, -9], [W + 7, -24, -9], [W + 7, D + 7, -9], [-7, -24, 26]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let lift = value, act = -1;
  put(solid(g), box(P, front, -7, -26, W + 7, D + 7, -9, -5, 9, 2));
  put(solid(g), box(P, front, -4, -23, W + 4, D + 4, -5, 0, 7, 1.6));
  mk("path", { class: "nf lo", d: seg(P(-3, -4, 0), P(W + 3, -4, 0)) }, g);
  put(solid(g), box(P, front, 4, -15, 46, -10, 0, 1.6, 2.4, 0.8));
  [W - 30, W - 12].forEach((x) => put(solid(g), disc(P, front, x, -13, 3.6, 0, 9, 1)));
  const all = [];
  for (let k = 0; k < NX + NY - 1; k++) for (let i = 0; i < NX; i++) { const j = k - i; if (j < 0 || j >= NY) continue; const id = j * NX + i, h = mk("g", {}, g); all.push({ id, i, j, el: solid(h), mark: mk("path", { class: "nf" }, h), dot: mk("circle", { r: 2.6, class: "dot m" }, h), t: tween(0), was: NaN }); }
  const aim = () => {
    const now = performance.now(), a = act < 0 ? REST : act, ai = a % NX, aj = (a - ai) / NX;
    all.forEach((q) => { const d = Math.hypot(q.i - ai, q.j - aj); tset(q.t, q.id === a ? lift : POST[q.id] ? Math.max(3, 9 - d * 2.4) : 1.6, now, d * 36); q.el.sil.classList.toggle("hi", q.id === a); });
    read.textContent = act < 0 ? "rest" : `day ${a + 1}`;
  };
  aim();
  return live(stage, svg, (_dt, now) => {
    let m = false;
    all.forEach((q) => {
      const z = tval(q.t, now); if (!tdone(q.t, now)) m = true;
      if (z === q.was) return; q.was = z;
      const x = q.i * CELL, y = q.j * CELL, up = q.id === (act < 0 ? REST : act), z0 = up ? Math.max(0, z - 5) : 0;
      put(q.el, box(P, front, x + 2, y + 2, x + CELL - 2, y + CELL - 2, z0, Math.max(z, 0.8), 4, 1.2));
      const busy = POST[q.id] || up;
      q.mark.setAttribute("d", busy ? seg(P(x + 7, y + 15.5, z), P(x + 18, y + 15.5, z)) : "");
      place(q.dot, P(x + 8.4, y + 8.6, z)); q.dot.style.display = busy ? "" : "none";
    });
    return m;
  }, (p) => { const q = unproj(C, p[0], p[1], 6), i = clamp(Math.floor(q[0] / CELL), 0, NX - 1), j = clamp(Math.floor(q[1] / CELL), 0, NY - 1), n = j * NX + i; if (n !== act) { act = n; aim(); } }, () => { act = -1; aim(); }, (v) => { lift = v; aim(); });
}
hairline({ name: "month", means: "A desk calendar lying flat: the day under the pointer lifts off the page.", rules: [1, 2, 3, 5], range: [16, 28, 34], tour: [[150, 150], [220, 130], [270, 170], [200, 210], null], mount });
}
{
/** Bubbles: a question and its answer. As the pointer nears, the answer slides out from behind the question. */
const W = 78, H = 46;
const shape = (flip) => {
  const t = flip ? [[W - 26, 10], [W - 12, 0], [W - 12, 10]] : [[12, 10], [12, 0], [26, 10]];
  return fillet([[0, 10], ...t, [W, 10], [W, 10 + H], [0, 10 + H]], [8, 1.4, 1.4, 1.4, 8, 8, 8], 5);
};
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-14, -18, -4], [104, 46, -4], [104, -18, 0], [-14, 46, 0], [0, 0, 82]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let far = value, over = false;
  put(solid(g), box(P, front, -14, -18, 104, 46, -4, 0, 12, 2));
  const make = () => { const b = mk("g", {}, g); return { back: mk("path", { class: "sil" }, b), face: mk("path", { class: "sil" }, b), ln: mk("path", { class: "nf" }, b), g: b }; };
  const ans = make(), ask = make(), s = spring(0.28, { eps: 0.002 }), dots = [0, 1, 2].map(() => mk("circle", { r: 4, class: "dot m" }, ask.g));
  const A = shape(true), Q = shape(false);
  let was = NaN;
  const put2 = (o, pts, x, y, z) => { o.back.setAttribute("d", poly(pts.map(([u, v]) => P(u + x, y - 6, v + z)))); o.face.setAttribute("d", poly(pts.map(([u, v]) => P(u + x, y, v + z)))); };
  return live(stage, svg, (dt) => {
    const m = stepS(s, dt);
    if (s.x !== was) {
      was = s.x;
      const x = lerp(4, 24, s.x), z = lerp(2, far, s.x);
      put2(ans, A, x, 2, z);
      ans.ln.setAttribute("d", [46, 38, 30].map((v, k) => seg(P(x + 12, 2, v + z), P(x + [64, 58, 40][k], 2, v + z))).join(""));
      put2(ask, Q, -4 - 4 * s.x, 28, 2);
      dots.forEach((d, k) => { place(d, P(-4 - 4 * s.x + 24 + k * 15, 28, 35)); d.classList.toggle("m", k !== Math.round(s.x * 2)); });
      ans.face.classList.toggle("hi", true);
      read.textContent = over ? `reply ${Math.round(s.t * 100)}` : "rest";
    }
    return m;
  }, (p) => { over = true; s.t = clamp(1.15 - Math.hypot(p[0] - 200, (p[1] - 160) * 1.2) / 190, 0.1, 1); }, () => { over = false; s.t = 0.28; }, (v) => { far = v; was = NaN; });
}
hairline({ name: "bubbles", means: "A question and its answer: as the pointer nears, the answer rises out from behind the question.", rules: [3, 5, 6, 8], range: [14, 24, 32], tour: [[90, 80], [200, 160], [300, 220], null], mount });
}
{
/** Domino: a row of nine. The pointer sets how far the fall has run: one small push does the rest. */
const N = 9, G = 14, T = 4.4, H = 36, DEEP = 24, FLAT = 71;
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-12, -10, -4], [168, DEEP + 10, -4], [168, -10, 0], [-12, DEEP + 10, 0], [0, 0, H]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), row = mk("g", {});
  let wave = value, over = false, order = "";
  put(solid(g), box(P, front, -12, -10, 168, DEEP + 10, -4, 0, 9, 2));
  g.appendChild(row);
  const items = Array.from({ length: N }, () => { const el = solid(row); return { el, face: mk("path", { class: "nf" }, el.g), pips: [0, 1, 2].map(() => mk("circle", { r: 1.9, class: "dot m" }, el.g)), was: NaN }; });
  const f = spring(3.6, { eps: 0.004 });
  const smooth = (u) => { const s = clamp(u, 0, 1); return s * s * (3 - 2 * s); };
  const o = fillet([[0, 0], [T, 0], [T, H], [0, H]], [0.8, 0.8, 1.4, 1.4], 3), inr = fillet([[1.2, 1.4], [T - 1.2, 1.4], [T - 1.2, H - 1.4], [1.2, H - 1.4]], [0.5, 0.5, 0.5, 0.5], 2);
  return live(stage, svg, (dt) => {
    const m = stepS(f, dt), th = items.map((_, i) => (i === N - 1 ? 86 : FLAT) * smooth((f.x - i) / wave));
    items.forEach((d, i) => {
      if (th[i] === d.was) return;
      d.was = th[i];
      const s = Math.sin(rad(th[i])), c = Math.cos(rad(th[i])), at = (u, y, v) => P(i * G + T + (u - T) * c + v * s, y, v * c - (u - T) * s), up = th[i] < 50;
      d.el.sil.setAttribute("d", poly(hull(o.map(([u, v]) => at(u, 0, v)).concat(o.map(([u, v]) => at(u, DEEP, v))))));
      d.el.cr.setAttribute("d", poly(inr.map(([u, v]) => at(u, DEEP, v))));
      d.face.setAttribute("d", up ? seg(at(T, 4, H / 2), at(T, DEEP - 4, H / 2)) : seg(at(0, 3, H - 3), at(0, DEEP - 3, H - 3)));
      d.pips.forEach((e, k) => { const lone = k === 0; place(e, at(T, lone ? DEEP / 2 : k === 1 ? 7 : DEEP - 7, lone ? H * 0.75 : H * 0.25)); e.classList.toggle("off", !up); e.setAttribute("r", up ? 1.9 : 0); });
    });
    const down = th.filter((v) => v > 50.8).length, seq = items.map((_, i) => (i < down ? down - 1 - i : i)), sig = seq.join();
    if (sig !== order) { order = sig; seq.forEach((i) => row.appendChild(items[i].el.g)); }
    const lead = clamp(Math.round(f.t - 1), 0, N - 1);
    items.forEach((d, i) => d.el.sil.classList.toggle("hi", i === lead));
    read.textContent = over ? `step ${lead + 1}` : "rest";
    return m;
  }, (p) => { over = true; f.t = clamp(unproj(C, p[0], p[1], 10)[0] / G + 1, 0, N + 3); }, () => { over = false; f.t = 3.6; }, (v) => { wave = v; });
}
hairline({ name: "domino", means: "A row of dominoes: the pointer sets how far the fall has run, and each one starts the next.", rules: [2, 5, 6, 8], range: [2.2, 3, 4.2], tour: [[120, 120], [200, 170], [320, 240], null], mount });
}
{
/** Bricks: a baseboard with room for one more. As the pointer nears, the loose brick comes down and clicks into place. */
const U = 17, A = 6 * U, B = 4 * U, BASE = 5, HB = 17;
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-2, -2, -2], [A + 2, B + 2, -2], [A + 2, -2, 0], [-2, B + 2, 0], [0, 0, 56]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let high = value, over = false, was = NaN;
  const pegs = (parent, x, y, w, d) => { const o = []; for (let s = 0; s < w + d - 1; s++) for (let i = 0; i < w; i++) { const j = s - i; if (j >= 0 && j < d) o.push({ x: x + (i + 0.5) * U, y: y + (j + 0.5) * U, el: solid(parent) }); } return o; };
  const cap = (o, z) => o.forEach((q) => put(q.el, disc(P, front, q.x, q.y, 5, z, z + 3.4, 1.1)));
  put(solid(g), box(P, front, -2, -2, A + 2, B + 2, -2, BASE, 5, 1.6));
  cap(pegs(g, 0, 0, 6, 4), BASE);
  const brick = (x, y, w, d) => { const b = mk("g", {}, g), el = solid(b), pg = pegs(b, x, y, w, d); return (z) => { put(el, box(P, front, x + 0.5, y + 0.5, x + w * U - 0.5, y + d * U - 0.5, z, z + HB, 2.4, 1.2)); cap(pg, z + HB); return el; }; };
  brick(0, 0, 2, 2)(BASE); brick(0, 0, 2, 2)(BASE + HB); brick(4 * U, 0, 2, 2)(BASE);
  const loose = brick(2 * U, 2 * U, 4, 2), s = spring(0.7, { eps: 0.002 });
  return live(stage, svg, (dt) => {
    const m = stepS(s, dt);
    if (s.x !== was) { was = s.x; loose(BASE + high * clamp(s.x, 0, 1.2)).sil.classList.add("hi"); read.textContent = over ? (s.t < 0.05 ? "joined" : "open") : "rest"; }
    return m;
  }, (p) => { over = true; s.t = clamp((Math.hypot(p[0] - 215, (p[1] - 175) * 1.3) - 55) / 120, 0, 1); }, () => { over = false; s.t = 0.7; }, (v) => { high = v; was = NaN; });
}
hairline({ name: "bricks", means: "A baseboard with room for one more: as the pointer nears, the loose brick comes down and joins.", rules: [3, 5, 6, 9], range: [18, 30, 40], tour: [[60, 90], [215, 175], [350, 260], null], mount });
}
{
/** Bell: a counter bell. The nearer the pointer, the further its button sinks and the wider its rings travel. */
const R = 36;
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.92);
  fit(C, [[-70, 70, 0], [70, -70, 0], [62, 62, 0], [0, 0, 62], [-62, -62, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let wide = value, over = false, was = NaN;
  const waves = [0, 1, 2].map((k) => mk("path", { class: k ? "nf lo" : "nf" }, g));
  put(solid(g), disc(P, front, 0, 0, 44, 0, 6, 1.8));
  const dome = Array.from({ length: 13 }, (_, k) => { const a = rad(k * 6.4); return ringAt(P, circ(R * Math.cos(a), 48), 8 + 30 * Math.sin(a)); });
  mk("path", { class: "sil hi", d: poly(hull(dome.flat())) }, g);
  mk("path", { class: "nf", d: open(ringAt(P, run(circ(R - 0.6, 64), front), 12)) }, g);
  mk("path", { class: "nf lo", d: open(Array.from({ length: 12 }, (_, k) => { const a = rad(18 + k * 4.6), t = rad(148); return P(R * 0.93 * Math.cos(a) * Math.cos(t), R * 0.93 * Math.cos(a) * Math.sin(t), 8 + 28 * Math.sin(a)); })) }, g);
  const stem = solid(g), cap = solid(g), s = spring(0.22, { eps: 0.002 });
  return live(stage, svg, (dt) => {
    const m = stepS(s, dt);
    if (s.x !== was) {
      was = s.x;
      const d = 7 * clamp(s.x, 0, 1);
      put(stem, disc(P, front, 0, 0, 3.2, 37, 48 - d, 0.8));
      put(cap, disc(P, front, 0, 0, 8.5, 47 - d, 52 - d, 1.5));
      waves.forEach((w, k) => w.setAttribute("d", poly(ringAt(P, circ(48 + (k + 1) * lerp(3, wide, clamp(s.x, 0, 1.1)), 72), 0))));
      read.textContent = over ? (s.t > 0.8 ? "ring" : "near") : "rest";
    }
    return m;
  }, (p) => { over = true; s.t = clamp(1.2 - Math.hypot(p[0] - 200, (p[1] - 110) * 1.2) / 150, 0, 1); }, () => { over = false; s.t = 0.22; }, (v) => { wide = v; was = NaN; });
}
hairline({ name: "bell", means: "A counter bell: the nearer the pointer, the further the button sinks and the wider its rings travel.", rules: [3, 5, 8, 9], range: [8, 13, 15], tour: [[90, 60], [200, 110], [320, 240], null], mount });
}
{
/** Tokens: five stacks, each taller than the last. The chosen amount is bright; the stack under the pointer loosens to be counted. */
const COUNT = [1, 2, 4, 7, 10], PITCH = 29, R = 11.5, HT = 4.6, D = 34;
function mount({ stage, svg, read }, value) {
  const L = COUNT.length * PITCH + 6, C = Cam(45, 0.5, 1.86);
  fit(C, [[0, 0, -5], [L, D, -5], [L, 0, 0], [0, D, 0], [L - 18, D / 2, 74]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let pick = Math.round(value), act = -1;
  const X = (i) => 17.5 + i * PITCH;
  put(solid(g), box(P, front, 0, 0, L, D, -5, 0, 9, 2));
  const st = COUNT.map((n, i) => ({ n, gap: spring(0.5, { eps: 0.01 }), was: NaN, els: Array.from({ length: n }, () => solid(g)), wob: Array.from({ length: n }, (_, k) => [Math.sin(k * 2.3 + i) * 0.9, Math.cos(k * 1.7 + i * 2) * 0.9]) }));
  const mark = () => { const a = act < 0 ? pick : act; st.forEach((s, i) => { s.gap.t = i === act ? 2.6 : 0.5; s.els.forEach((e) => e.sil.classList.toggle("hi", i === a)); }); read.textContent = act < 0 ? "rest" : `stack ${act + 1}`; };
  mark();
  return live(stage, svg, (dt) => {
    let m = false;
    st.forEach((s, i) => {
      if (stepS(s.gap, dt)) m = true;
      if (s.gap.x === s.was) return;
      s.was = s.gap.x;
      s.els.forEach((e, k) => { const z = k * (HT + s.gap.x); put(e, disc(P, front, X(i) + s.wob[k][0], D / 2 + s.wob[k][1], R, z, z + HT, 1.7)); });
    });
    return m;
  }, (p) => {
    const xs = st.map((_, i) => P(X(i), D / 2, 0)[0]), i = xs.reduce((a, x, k) => (Math.abs(x - p[0]) < Math.abs(xs[a] - p[0]) ? k : a), 0);
    if (i !== act) { act = i; mark(); }
  }, () => { act = -1; mark(); }, (v) => { pick = clamp(Math.round(v), 0, 4); mark(); });
}
hairline({ name: "tokens", means: "Five stacks of tokens, each taller than the last. The stack you choose lights up.", rules: [1, 4, 5, 8], range: [0, 2, 4], tour: [[110, 150], [200, 190], [290, 200], null], mount });
}
{
/** Doors: four front doors on a step. The one under the pointer swings open; at rest, one is already ajar. */
const N = 4, PITCH = 36, WD = 22, HD = 46, Y1 = 14, REST = 1;
function mount({ stage, svg, read }, value) {
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-6, 0, -5], [N * PITCH + 4, 58, -5], [N * PITCH + 4, 0, 0], [-6, 58, 0], [0, 6, HD + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let wide = value, act = -1;
  put(solid(g), box(P, front, -6, 0, N * PITCH + 4, 58, -5, 0, 9, 2));
  const X = (i) => 6 + i * PITCH;
  const d = Array.from({ length: N }, (_, i) => {
    const x = X(i), mat = solid(g), frame = solid(g);
    put(mat, box(P, front, x + 1, 30, x + WD - 1, 44, 0, 1.4, 2.4, 1.6));
    const f = panel(P, x - 4, x + WD + 4, 0, HD + 5, Y1 - 6, Y1, 4); f.crease = ""; put(frame, f);
    mk("path", { class: "nf", d: poly(rrect(x, 0.6, x + WD, HD, 2, 4).map((q) => P(q.u, Y1, q.v))) }, g);
    mk("path", { class: "nf lo", d: seg(P(x + 1, Y1 - 5, 0.8), P(x + WD - 1, Y1 - 5, 0.8)) }, g);
    const leaf = mk("g", {}, g);
    return { mat, edge: mk("path", { class: "sil" }, leaf), face: mk("path", { class: "sil" }, leaf), trim: mk("path", { class: "nf lo" }, leaf), knob: mk("circle", { r: 2.2, class: "dot" }, leaf), t: tween(i === REST ? wide * 0.5 : 0), was: NaN };
  });
  const rim = rrect(0, 0.8, WD, HD, 1.8, 4), tops = rrect(4, 25, WD - 4, HD - 5, 1.6, 4), low = rrect(4, 5, WD - 4, 20, 1.6, 4);
  const aim = () => {
    const now = performance.now(), a = act < 0 ? REST : act;
    d.forEach((q, i) => {
      tset(q.t, i === a ? (act < 0 ? wide * 0.5 : wide) : 0, now, Math.abs(i - a) * 45);
      for (const e of [q.edge, q.face, q.mat.sil]) e.classList.toggle("hi", i === a);
    });
    read.textContent = act < 0 ? "rest" : `door ${act + 1}`;
  };
  aim();
  return live(stage, svg, (_dt, now) => {
    let m = false;
    d.forEach((q, i) => {
      const th = tval(q.t, now);
      if (!tdone(q.t, now)) m = true;
      if (th === q.was) return;
      q.was = th;
      const c = Math.cos(rad(th)), s = Math.sin(rad(th)), at = (u, v, w = 0) => P(X(i) + u * c + w * s, Y1 + 0.6 + u * s - w * c, v);
      q.edge.setAttribute("d", poly(hull(rim.map((p) => at(p.u, p.v)).concat(rim.map((p) => at(p.u, p.v, 2.2))))));
      q.face.setAttribute("d", poly(rim.map((p) => at(p.u, p.v))));
      q.trim.setAttribute("d", poly(tops.map((p) => at(p.u, p.v))) + poly(low.map((p) => at(p.u, p.v))));
      place(q.knob, at(WD - 3, 22.5));
    });
    return m;
  }, (p) => {
    const xs = d.map((_, i) => P(X(i) + WD / 2, Y1, HD / 2)[0]), i = xs.reduce((a, x, k) => (Math.abs(x - p[0]) < Math.abs(xs[a] - p[0]) ? k : a), 0);
    if (i !== act) { act = i; aim(); }
  }, () => { act = -1; aim(); }, (v) => { wide = v; aim(); });
}
hairline({ name: "doors", means: "Four front doors on a step: the one under the pointer swings open.", rules: [1, 2, 5, 8], range: [40, 68, 82], tour: [[140, 130], [280, 190], [235, 170], null], mount });
}
}
export default FIGS;
