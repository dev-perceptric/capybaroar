// What each type of post shows. A scene is a hero, the logos the post is about, and one object from the post's topic
// (a cup for cafes, a house for realtors), so two posts of one type never share a picture. Positions are floor points
// on the 1200 x 630 canvas; Scene mirrors half the covers side to side.

import { Scene, nets, pickOf, hashOf } from "./cover-stage.mjs";
import { OBJ, VIEW, box, cyl, panel, on, onTop, stand, flat, sub, ball, tube, tickArt, heartArt, playArt, pic, R, O, D } from "./cover-kit.mjs";

// ─── Topic objects ───────────────────────────────────────────────────────────────────────────────────────────────

// How tall each object stands at scale 1, in px, so a scene can ask for a height.
const TALL = { phone: 290, clock: 235, envelope: 185, megaphone: 215, mic: 266, play: 205, slate: 225, camera: 170, clipboard: 262, gear: 180, people: 170, bubble: 195, heart: 175, star: 170, pin: 206, bulb: 226, rocket: 284, stairs: 330, bars: 260, funnel: 300, coins: 170, tag: 190, house: 205, shop: 185, building: 300, cup: 190, bag: 250, gift: 195, ticket: 175, books: 130, cap: 130, trophy: 245, dumbbell: 165, globe: 250, magnet: 220, target: 230, plant: 250, shield: 240, key: 140, hourglass: 262, pencil: 250, credit: 185, robot: 292, link: 120, frame: 225, hash: 240, mention: 245, dollar: 240, question: 245, percent: 200, scissors: 245, gavel: 170, tooth: 215, cross: 190, lens: 270, page: 260, card: 250, chip: 120, plane: 190 };
export const tall = (name, px) => px / (TALL[name] || 220);

// The first match wins, so the most telling words come first. "a|b" means either one, picked by the post's seed.
const TOPIC = [
  [/dentist|dental/, "tooth"], [/salon|barber|hair|beauty|spa\b/, "scissors"], [/\blaw|attorney|legal|copyright|contest-rules/, "gavel"], [/gym|fitness|trainer|yoga|sport/, "dumbbell"],
  [/restaurant|cafe|coffee|bakery|food|bar-owner|hospitality/, "cup"], [/real-estate|realtor|property|mortgage|home-service|contractor/, "house"], [/hotel|airbnb|franchise|enterprise|corporate|company-page/, "building"], [/\bbank|financ|insur|accounting|bookkeep|investor/, "building|coins"],
  [/doctor|clinic|health|medical|hospital|therap|vet\b/, "cross"], [/school|university|college|student|teacher|course|educat|coach|webinar|learn/, "cap"], [/ecommerce|e-commerce|shopify|shopping|product-tag|etsy|catalog|marketplace|sell|retail|boutique|store/, "bag|credit"],
  [/small-business|local-business|shop\b/, "shop"], [/event|conference|ticket|meetup/, "ticket"], [/giveaway|holiday|christmas|black-friday|gift|contest|seasonal/, "gift"], [/podcast|audio|voice|music|transcript/, "mic"],
  [/hashtag/, "hash"], [/mention|tag-|tagging|username|handle|collab|reply|brand24/, "mention"], [/newsletter|email|cold-|subscriber/, "envelope"], [/google-business|local|location|near|geotag|check-in|miami/, "pin"],
  [/two-factor|password|secur|complian|archiv|hack|verif|privacy|policy|crisis|safe|scam|fake|block|shadowban|banned/, "shield"], [/access|admin|permission|role|login|log-in|account-owner/, "key"],
  [/translat|multilingual|language|global|international|country|countries|france|spanish|timezone|time-zone/, "globe"], [/link-in-bio|bio-link|utm|short-link|url|backlink|links?\b/, "link"],
  [/youtube|shorts|video|reel|clip|live-stream|livestream|edit/, "slate|play|camera"], [/photo|image|carousel|infographic|graphic|canva|design|visual|picture|pin-|lightroom/, "frame|camera"], [/ads?\b|advert|boost|sponsor|paid|promot|launch|announce/, "megaphone|rocket"],
  [/lead|prospect|sales|crm|outreach|convert|conversion|funnel/, "magnet|envelope|target"], [/dm|message|messenger|chat|inbox|comment|conversation/, "bubble"], [/influencer|creator|ugc|ambassador|affiliate|personal-brand|fan/, "star|camera"],
  [/price|pricing|cost|budget|roi|worth|free|money|monetiz|revenue|earn|affordable/, "coins|percent|credit"], [/review|rating|testimonial|reputation|feedback/, "stars"], [/time|schedul|queue|when|week|month|daily|frequency|often/, "clock|calendar|clock|hourglass"],
  [/goal|strategy|kpi|metric|benchmark|plan|audit|persona|audience|niche/, "target|clipboard"], [/idea|brainstorm|inspir|topic|tips|trend|viral|creative/, "bulb"], [/\bai\b|agent|chatgpt|claude|prompt|bot\b/, "robot|bulb|chip"], [/caption|write|writ|copy|hook|headline|text|script|thread|article|blog/, "pencil|page"],
  [/algorithm|workflow|automat|setting|setup|set-up|manage|system|process|integrat|api|mcp/, "gear"], [/grow|follower|reach|impression|engagement/, "rocket|plant"], [/nonprofit|charity|community|love|loyal|customer/, "heart|people"], [/save|bookmark|library|asset|file/, "books"], [/travel|send|dispatch/, "plane"], [/content|post/, "pencil|card|camera|plane"],
];
const FALL = { channel: "heart|plane|bubble|star|card", time: "calendar|hourglass", size: "frame", calendar: "clock|pencil|cup", agent: "bubble|bulb", versus: "target", list: "trophy|star|target|rocket|bulb|globe|heart", inbox: "heart|people|envelope", analytics: "coins|lens|target", news: "megaphone", alternatives: "target", review: "lens", price: "coins", template: "pencil|bulb|cup", thread: "heart|pencil", team: "clipboard|cup|key", funnel: "magnet|coins|target", growth: "rocket|plant|heart|trophy", search: "people|globe|target", library: "camera|books|frame", flow: "gear|bulb", repurpose: "gear|scissors", steps: "target|rocket|cup", settings: "gear|key", define: "bulb|books|globe" };
export function topic(spec, not = []) {
  if (spec.type === "agent") not = [...not, "robot", "chip"];
  if (spec.type === "review") not = [...not, "coins", "percent", "credit"];
  const one = (list, k) => { const L = list.split("|").filter((n) => !not.includes(n)); return L[hashOf(`${spec.slug}:${k}`) % (L.length || 1)]; };
  if (spec.prop && !not.includes(spec.prop)) return spec.prop;
  for (const [re, names] of TOPIC) if (re.test(spec.slug)) { const n = one(names, "t"); if (n) return n; }
  return one(FALL[spec.type] || "plant", "f") || "plant";
}

// ─── Hairline's own figures as the hero ──────────────────────────────────────────────────────────────────────────
// Each type has a few that tell its story: a sieve for a sales funnel, a vault for settings, a dish for reach.

const HERO = {
  channel: ["laptop-a", "dish-a", "capy-a", "dish-c", "laptop-a", "phone-a"], time: ["month-a", "turntable-a", "month-b", "dish-b"], calendar: ["month-a", "month-b", "month-c", "turntable-a"],
  agent: ["hub-b", "settle-b", "terminal-a", "relay-b", "terminal-b"], inbox: ["bubbles-a", "bell-a", "bubbles-b", "doors-b", "bell-a"], analytics: ["terrain-a", "terrain-b", "tokens-b", "terrain-a", "dish-a"],
  review: ["loupe-a", "sieve-b", "exploded-a", "loupe-b", "capy-b"], price: ["tokens-a", "vault-a", "basket-a", "tokens-b", "tokens-c"], template: ["drawer-b", "stack-a", "riffle-b", "keyboard-a", "laptop-a"], thread: ["domino-a", "stack-a", "keyboard-a"],
  team: ["lockers-b", "doors-b", "relay-a", "elevator-a", "capy-a"], funnel: ["sieve-a", "sieve-b", "basket-b", "doors-b", "basket-a"], growth: ["terrain-a", "elevator-a", "router-b", "domino-b", "dish-a", "capy-b"], search: ["loupe-b", "terrain-b", "query-a", "dish-c", "loupe-a"],
  library: ["cabinet-a", "drawer-a", "lockers-a", "stack-a"], flow: ["branches-b", "relay-b", "router-a", "slow-b"], repurpose: ["slow-b", "slow-a", "turntable-a"], steps: ["bricks-a", "domino-a", "keyboard-a", "bricks-b", "terminal-b"],
  settings: ["padlock-b", "vault-a", "phone-a", "exploded-a", "keyboard-a"], define: ["query-a", "loupe-a", "capy-b", "query-a"],
};
const WIDE = /^(hub|relay|settle|slow|branches|keyboard|domino|terrain|loupe|month|laptop|turntable|capy|doors|tokens|bricks|exploded|bell|dish|basket)/;
function hero(S, spec, logos, not) {
  const name = pickOf(S.rnd, HERO[spec.type]), wide = WIDE.test(name), t = topic(spec, [...not, ...(/^tokens/.test(name) ? ["coins"] : /^loupe/.test(name) ? ["lens"] : /^bubbles/.test(name) ? ["bubble"] : /^month/.test(name) ? ["calendar"] : [])]);
  S.art(name, 600, wide ? 545 : 545, wide ? (/^(terrain|dish|capy|laptop|bricks|basket|bell|tokens)/.test(name) ? 1.95 : 2.2) : 1.72, { dz: -120 });
  S.logo(logos[0], wide ? 265 : 330, wide ? 455 : 495, 168);
  prop(S, t, wide ? 950 : 885, wide ? 530 : 545, 245);
  if (logos[1]) S.logo(logos[1], wide ? 900 : 380, 610, 112);
}

// ─── Parts used by more than one scene ───────────────────────────────────────────────────────────────────────────

const plinth = (w, h, c = "") => (P) => box(P, -w / 2, -w / 2, w / 2, w / 2, 0, h, { r: 16, c });
function onPlinth(S, kind, sx, sy, w, h, c, o) { if (kind) S.logos.push(kind); S.raw((P, face) => plinth(w * 1.3, h, c)(P) + stand(sub(P, 0, 0, h), kind, { w, face }), sx, sy, 1, o); }
function prop(S, name, sx, sy, px, o = {}) {
  if (!name) return;
  if (name === "calendar") return S.put("calendar", sx, sy - 50, px / 330, { nx: 4, ny: 3, hi: 5, nets: [], ...o });
  if (name === "stars") return S.put("bubble", sx, sy, tall("bubble", px), { art: "star", ...o });
  if (name === "gear") return S.put("gear", sx, sy, tall("gear", px), { face: S.face, ...(S.face === "x" ? { x: -14, y: 0 } : { x: 0, y: -14 }), ...o });
  if (name === "bubble") return S.put("bubble", sx, sy, tall("bubble", px), { art: "dots", c: "hi", ...o });
  S.put(name, sx, sy, tall(name, px), o);
}
/** The logo a template or how-to post is about: its network or tool, else the AI app its slug names. */
const markOf = (spec) => spec.network || spec.tool || (spec.networks || [])[0] || spec.ai || (/chatgpt/.test(spec.slug) ? "chatgpt" : /claude/.test(spec.slug) ? "claude" : /canva/.test(spec.slug) ? "canva.com" : /capybaroar/.test(spec.slug) ? "capybaroar" : "");
const viewFor = (spec) => { const s = spec.slug; return /reel|short|video|tiktok|clip|live/.test(s) ? "reel" : /dm|message|comment|chat|inbox/.test(s) ? "chat" : /profile|bio|account|page|follow/.test(s) ? "profile" : /\blinks?\b|link-in-bio/.test(s) ? "links" : /grid|feed|aesthetic|carousel|photo|highlight/.test(s) ? "grid" : /like|engage|viral|story|stories/.test(s) ? "like" : /analytic|insight|metric|view|reach/.test(s) ? "chart" : "post"; };

// ─── The scenes ──────────────────────────────────────────────────────────────────────────────────────────────────

export const SCENES = {
  channel(S, spec) {
    const n = nets(spec, 1)[0], t = topic(spec), v = S.rnd();
    if (v < 0.45) { S.logo(n, 325, 470, 178); S.put("phone", 600, 545, 1.52, { view: viewFor(spec) }); prop(S, t, 880, 535, 255); }
    else if (v < 0.75) { S.put("card", 610, 535, 1.85, { view: viewFor(spec) === "chat" ? "post" : viewFor(spec) }); S.logo(n, 875, 560, 168); prop(S, t, 325, 480, 250); }
    else { S.put("screen", 620, 500, 1.6, { view: "week" }); S.logo(n, 330, 540, 168); prop(S, t, 900, 575, 220); }
  },
  time(S, spec) {
    const n = nets(spec, 1)[0], t = topic(spec, ["clock", "pencil"]), [h, m] = pickOf(S.rnd, [[9, 0], [10, 10], [12, 30], [6, 0], [7, 30], [11, 0], [3, 0]]);
    S.logo(n, 315, 475, 180); S.put("clock", 610, 530, 1.75, { h, m }); prop(S, t, 895, 545, t === "calendar" ? 300 : 240);
  },
  size(S, spec) {
    S.saw.push("frames");
    const n = nets(spec, 1)[0], F = (spec.formats || [["1080", "1080"], ["1080", "1350"], ["1080", "1920"]]).map((f) => f.map(Number)), m = Math.max(...F.flat());
    const X = { 1: [600], 2: [470, 740], 3: [360, 600, 850] }[F.length], k = F.length > 2 ? 1.32 : 1.5;
    F.forEach(([w, h], i) => S.raw((P, face) => { const a = w / m * 262, b = h / m * 262, q = { face, w: a, h: b, d: 16, r: 13, b: 7, x: face === "y" ? -a / 2 : -8, y: face === "y" ? -8 : a / 2, c: i === (spec.pick ?? 1) ? "hi" : "" }; return panel(P, q) + on(P, q, i === (spec.pick ?? 1) ? R(12, 12, a - 24, b - 24, 6, "") + `<g transform="translate(12 12)">${pic(0, 0, a - 24, b - 24, { sun: "y" })}</g>` : pic(12, 12, a - 24, b - 24, { sun: "g" })); }, X[i], 500 + i * 26, k));
    S.logo(n, 1000, 470, 128, { dz: -80 });
  },
  calendar(S, spec) {
    const N = nets(spec, 5), t = topic(spec, ["pencil"]), v = S.rnd();
    if (v < 0.7) { S.put("calendar", 610, 390, 1.42, { nets: N, dz: 40 }); prop(S, t, 215, 350, 210); if (N[0]) S.logo(N[0], 985, 330, 120); }
    else { S.put("monitor", 600, 530, 1.5, { view: "week" }); S.logo(N[0], 300, 545, 140); S.logo(N[1], 895, 575, 130); prop(S, t, 975, 440, 190); if (N[2]) S.logo(N[2], 235, 430, 112); }
  },
  agent(S, spec) {
    const N = nets(spec, 3), a = spec.ai || "claude", v = S.rnd();
    if (v < 0.5) {
      S.logo(a, 275, 440, 165); S.put("robot", 545, 540, 1.38);
      [[830, 385], [960, 470], [810, 555]].forEach(([x, y], i) => { S.wire(590, 505, x, y); S.tile(N[i % N.length], x, y, 122, { h: 24 + i * 6 }); });
    } else if (v < 0.8) {
      [[270, 330], [930, 330], [930, 520], [270, 520]].forEach(([x, y], i) => { if (N[i % N.length] && i < Math.max(3, N.length)) { S.wire(600, 400, x, y); S.tile(N[i % N.length], x, y, 124); } });
      S.put("chip", 600, 395, 1.42, { logo: a });
      prop(S, topic(spec, ["bubble", "pencil", "gear"]), 270, 560, 170);
    } else { S.put("screen", 600, 505, 1.65, { view: "prompt" }); S.logo(a, 305, 545, 165); S.logo(N[0], 885, 585, 128); S.logo(N[1], 965, 480, 116); }
  },
  versus(S, spec) {
    S.put("scales", 600, 555, 1.45, { a: spec.subject || "capybaroar", b: spec.vs, tilt: 13 });
  },
  list(S, spec) {
    const T = (spec.tools || []).slice(0, 5), t = topic(spec), v = S.rnd(), n = T.length;
    if (n >= 3 && v < 0.2) {
      // A ladder: every tool on its own step.
      S.saw.push("ladder"); S.logos.push(...T);
      const w = 104, L = T.slice(0, 5), m = L.length;
      S.raw((P, face) => { let s = ""; for (let i = m - 1; i >= 0; i--) { const k = (m - 1) / 2 - i, h = 26 + i * 34, Q = face === "x" ? sub(P, 0, k * w, 0) : sub(P, k * w, 0, 0); s = s + box(Q, -w / 2, -w / 2, w / 2, w / 2, 0, h, { r: 12, c: i === m - 1 ? "hi" : "" }) + stand(sub(Q, 0, 0, h), L[m - 1 - i], { w: 88, face }); } return s; }, 540, 430, 1.4);
      prop(S, t, 905, 560, 250);
    } else if (n >= 4 && v < 0.4) {
      // The topic on a yellow disc, the tools around it.
      const mark = S.items.length;
      S.raw((P) => cyl(P, 0, 0, 118, 0, 26, { c: "hi", b: 6 }), 600, 440);
      prop(S, t, 600, t === "calendar" ? 470 : 425, 235);
      S.group(mark);
      [[330, 330], [870, 330], [300, 505], [900, 505], [600, 590]].forEach(([x, y], i) => { if (T[i]) { S.wire(600, 440, x, y); S.tile(T[i], x, y, 134, { h: 24 }); } });
    } else if (n >= 3 && v < 0.6) { S.put("podium", 590, 440, 1.36, { logos: T }); if (T[3]) S.logo(T[3], 215, 555, 118); if (T[4]) S.logo(T[4], 985, 600, 112); prop(S, t, 1000, 400, 200); }
    else if (n >= 3 && v < 0.82) {
      S.saw.push("board"); S.logos.push(...T);
      const c = 128, nx = n > 4 ? 3 : 2, win = Math.floor(S.rnd() * Math.min(n, 4)), X0 = nx * c / 2;
      S.raw((P) => {
        let s = box(P, -X0 - 18, -c - 18, X0 + 18, c + 18, 0, 16, { r: 26, b: 5 });
        const cells = Array.from({ length: nx * 2 }, (_, k) => [k % nx, Math.floor(k / nx), T[k], k]).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
        for (const [i, j, k, q] of cells) { const Q = sub(P, -X0 + (i + 0.5) * c, (j - 0.5) * c, 16); s += !k ? box(Q, -50, -50, 50, 50, 0, 3, { r: 20, flat: true }) : q === win ? box(Q, -54, -54, 54, 54, 0, 44, { r: 20, c: "hi" }) + flat(sub(Q, 0, 0, 44), k, { w: 100, h: 18 }) : flat(Q, k, { w: 104, h: 20 }); }
        return s;
      }, 560, 375, nx > 2 ? 1.36 : 1.55, { dz: 60 });
      prop(S, t, 960, 545, 250);
    } else {
      const L = T, X = { 1: [600], 2: [470, 720], 3: [370, 600, 830], 4: [300, 495, 690, 885], 5: [250, 425, 600, 775, 950] }[n] || [600], w = n > 4 ? 132 : 150, win = Math.floor(n / 2);
      L.forEach((k, i) => (i === win ? onPlinth(S, k, X[i], 520, w * 1.12, 58, "hi") : onPlinth(S, k, X[i], 520 + (i % 2 ? 24 : -14), w * 0.94, 16)));
      prop(S, t, n > 4 ? 600 : 1000, n > 4 ? 285 : 380, n > 4 ? 190 : 205);
    }
  },
  inbox(S, spec) {
    const N = nets(spec, 4), v = S.rnd(), t = topic(spec, ["bubble", "mention"]);
    if (v < 0.4) { S.put("bubble", 500, 420, 1.62, { art: pickOf(S.rnd, ["dots", "heart", "lines", "star"]) }); S.put("bubble", 745, 545, 1.5, { art: pickOf(S.rnd, ["lines", "dots"]), c: "hi", left: S.flip }); S.logo(N[0], 255, 545, 150); if (N[1]) S.logo(N[1], 965, 430, 126); if (N[2]) S.logo(N[2], 470, 600, 108); }
    else if (v < 0.75) { S.put("phone", 600, 550, 1.55, { view: "chat" }); S.logo(N[0], 335, 480, 165); S.put("bubble", 865, 455, 1.12, { art: "heart" }); if (N[1]) S.logo(N[1], 880, 585, 130); else prop(S, t, 880, 590, 150); if (N[2]) S.logo(N[2], 370, 600, 112); }
    else { S.put("screen", 600, 500, 1.65, { view: "rows" }); S.logo(N[0], 300, 545, 155); S.put("bubble", 890, 585, 1.05, { art: "dots", c: "hi" }); if (N[1]) S.logo(N[1], 965, 445, 118); else prop(S, t, 965, 450, 170); }
  },
  analytics(S, spec) {
    S.face = "x"; // so a rising line rises
    const N = nets(spec, 3), t = topic(spec, ["pencil"]), v = S.rnd();
    if (v < 0.4) { const b = 40 + S.rnd() * 30; S.put("bars", 610, 465, 1.42, { v: [b, b + 28, b + 14, b + 58, b + 88, b + 138].map(Math.round) }); S.logo(N[0], 335, 400, 140, { dz: -60 }); prop(S, t, 895, 560, 235); if (N[1]) S.logo(N[1], 600, 600, 104); }
    else if (v < 0.75) { S.put("screen", 600, 500, 1.68, { view: "trend" }); S.logo(N[0], 300, 540, 160); if (N[1]) S.logo(N[1], 960, 440, 122); prop(S, t === "coins" ? "lens" : t, 900, 590, 215); }
    else { S.put("monitor", 590, 530, 1.5, { view: "chart" }); S.logo(N[0], 290, 545, 145); prop(S, t, 905, 580, 220); if (N[1]) S.logo(N[1], 960, 420, 112); if (N[2]) S.logo(N[2], 225, 425, 108); }
  },
  news(S, spec) { S.flip = false; S.face = "x"; const n = nets(spec, 1)[0]; S.put("megaphone", 520, 500, 1.8); S.logo(spec.network ? n : "capybaroar", 900, 560, 190); S.put("calendar", 900, 300, 0.7, { nx: 4, ny: 3, hi: 5 }); },
  alternatives(S, spec) {
    const L = (spec.others || []).slice(0, 4);
    onPlinth(S, spec.subject, 285, 460, 168, 18);
    L.forEach((k, i) => { const [x, y] = [[590, 500], [800, 420], [830, 580], [1000, 500]][i]; i ? onPlinth(S, k, x, y, 112, 16) : onPlinth(S, k, x, y, 158, 64, "hi"); });
  },
  review(S, spec) {
    const k = spec.tool || "capybaroar", v = S.rnd(), t = topic(spec, ["stars", "pencil"]);
    if (v < 0.35) { onPlinth(S, k, 600, 470, 210, 56, "hi", { kind: "logo" }); S.put("stars", 850, 545, 0.92, { full: 4 }); S.put("lens", 330, 520, 1.25); }
    else if (v < 0.7) { S.logo(k, 335, 505, 210); S.put("clipboard", 625, 540, 1.6); S.put("lens", 895, 555, 1.05); }
    else { S.put("screen", 610, 490, 1.6, { view: "rows" }); S.logo(k, 330, 555, 190); S.put("bubble", 905, 580, 1.12, { art: "star" }); prop(S, t === "lens" ? "trophy" : t, 965, 420, 180); }
  },
  price(S, spec) {
    const k = spec.tool || "capybaroar", v = S.rnd();
    if (v < 0.4) { S.logo(k, 315, 480, 200); S.put("tag", 630, 520, 1.75); S.put("coins", 915, 560, 1.12, { n: [3, 6] }); }
    else if (v < 0.75) { onPlinth(S, k, 340, 470, 200, 20, "", { kind: "logo" }); S.put("coins", 740, 520, 1.55, { n: [3, 5, 9] }); }
    else { S.put("credit", 640, 500, 1.7); S.logo(k, 325, 540, 195); S.put("coins", 915, 580, 1.15, { n: [2, 5] }); }
  },
  template(S, spec) {
    const k = markOf(spec), v = S.rnd(), t = topic(spec), view = /caption|prompt|bio|hook|copy|message|dm|script|email/.test(spec.slug) ? "text" : /plan|checklist|brief|calendar|audit|sop|onboard/.test(spec.slug) ? "list" : "doc";
    if (v < 0.4) { S.put("page", 590, 545, 1.72, { n: 3, view }); prop(S, t, 890, 550, 265); k ? S.logo(k, 310, 500, 165) : S.put("pencil", 305, 520, 1.05); }
    else if (v < 0.75) { S.put("clipboard", 610, 545, 1.66, { view: view === "doc" ? "list" : view }); prop(S, t, 890, 545, 255); k ? S.logo(k, 330, 505, 170) : S.put("page", 330, 500, 1.1, { view: "doc", n: 2 }); }
    else { S.art("riffle-a", 600, 565, 1.95); k ? S.logo(k, 270, 460, 150) : prop(S, "pencil", 255, 470, 230); prop(S, t === "pencil" ? "bulb" : t, 945, 520, 235); }
  },
  thread(S, spec) {
    const n = nets(spec, 1, ["x"])[0], v = S.rnd(), t = topic(spec, ["bubble"]);
    if (v < 0.5) { S.put("bubble", 760, 340, 1.15, { art: "lines" }); S.put("bubble", 630, 440, 1.25, { art: "lines", c: "hi" }); S.put("bubble", 500, 550, 1.35, { art: "lines" }); S.logo(n, 265, 490, 165); prop(S, t, 890, 560, 230); }
    else { S.put("card", 600, 540, 1.8, { view: "text" }); S.logo(n, 330, 515, 175); prop(S, t, 890, 560, 260); }
  },
  team(S, spec) {
    const N = nets(spec, 2, []), v = S.rnd(), t = topic(spec, ["pencil", "bubble"]);
    if (v < 0.45) { S.put("people", 610, 470, 1.7, { n: 4 }); N[0] ? S.logo(N[0], 285, 555, 150) : S.put("bubble", 300, 560, 1.0, { art: "dots" }); prop(S, t, 940, 565, 220); }
    else if (v < 0.8) { S.put("monitor", 600, 470, 1.38, { view: pickOf(S.rnd, ["week", "rows"]) }); S.put("people", 480, 570, 0.98, { n: 3 }); N[0] ? S.logo(N[0], 890, 540, 145) : prop(S, t, 900, 550, 210); }
    else { S.put("clipboard", 610, 500, 1.55); S.put("people", 850, 535, 1.35, { n: 2 }); N[0] ? S.logo(N[0], 335, 515, 170) : prop(S, t, 335, 520, 240); }
  },
  funnel(S, spec) {
    const N = nets(spec, 2), v = S.rnd(), t = topic(spec);
    if (v < 0.6) { S.put("funnel", 600, 575, 1.6); S.logo(N[0], 310, 480, 170); prop(S, t, 890, 545, 250); if (N[1]) S.logo(N[1], 385, 600, 112); }
    else { S.put("magnet", 470, 525, 1.65, {}); S.put("people", 780, 520, 1.25, { n: 3 }); S.logo(N[0], 245, 500, 140, { dz: -40 }); if (t !== "magnet") prop(S, t, 985, 440, 200); else if (N[1]) S.logo(N[1], 985, 430, 120); }
  },
  growth(S, spec) {
    const n = nets(spec, 1)[0], v = S.rnd(), t = topic(spec, ["gear"]);
    if (v < 0.4) { S.put("stairs", 610, 480, 1.34); S.logo(n, 335, 430, 155, { dz: -60 }); prop(S, t, 890, 575, 215); }
    else if (v < 0.7) { S.put("rocket", 605, 520, 1.62); S.logo(n, 330, 505, 185); prop(S, t === "rocket" ? "bars" : t, 895, t === "rocket" ? 510 : 550, 235); }
    else { S.put("bars", 640, 450, 1.42); S.logo(n, 345, 395, 150, { dz: -60 }); prop(S, t === "rocket" ? "plant" : t, 905, 575, 245); }
  },
  search(S, spec) {
    const n = nets(spec, 1)[0], v = S.rnd(), t = topic(spec, ["pencil"]);
    if (v < 0.5) { S.put("people", 720, 420, 1.3, { n: 4 }); S.put("lens", 560, 560, 1.72); S.logo(n, 285, 470, 165); prop(S, t === "people" ? "target" : t, 965, 565, 215); }
    else { S.put("screen", 660, 455, 1.5, { view: "grid", w: 230, h: 190 }); S.put("lens", 520, 575, 1.5); S.logo(n, 265, 480, 165); prop(S, t === "people" ? "pin" : t, 945, 575, 220); }
  },
  library(S, spec) {
    const N = spec.app ? [spec.app] : nets(spec, 3), v = S.rnd(), t = topic(spec, ["pencil"]);
    if (v < 0.4) { S.art("drawer-a", 590, 575, 1.95); S.logo(N[0], 300, 490, 165); S.put("frame", 885, 540, 1.1); if (N[1]) S.logo(N[1], 370, 600, 110); }
    else if (v < 0.75) { S.art("riffle-a", 600, 560, 1.95); S.logo(N[0], 270, 450, 155); prop(S, t, 945, 530, 230); if (N[1]) S.logo(N[1], 905, 610, 108); }
    else { S.put("frame", 560, 440, 1.5); S.put("frame", 720, 545, 1.35); S.logo(N[0], 330, 550, 170); prop(S, t === "frame" ? "camera" : t, 960, 560, 215); }
  },
  flow(S, spec) {
    const A = (spec.from || ["claude"]).slice(0, 3), B = (spec.to || nets(spec, 3)).slice(0, 3), via = spec.via || "capybaroar", v = S.rnd();
    if (v < 0.7) { S.saw.push("wired"); S.logos.push(via); }
    const Y = { 1: [420], 2: [345, 500], 3: [300, 420, 540] }, sh = (i, n) => (n === 3 && i === 1 ? -70 : 0);
    if (v < 0.7) {
      A.forEach((k, i) => { const y = Y[A.length][i], x = 290 + sh(i, A.length); S.wire(600, 420, x, y); S.tile(k, x, y, 132, { h: 24 }); });
      B.forEach((k, i) => { const y = Y[B.length][i], x = 910 - sh(i, B.length); S.wire(600, 420, x, y); S.tile(k, x, y, 132, { h: 24 }); });
      S.raw((P, face) => box(P, -96, -96, 96, 96, 0, 40, { r: 26, b: 5, c: "hi" }) + stand(sub(P, 0, 0, 40), via, { w: 148, face }), 600, 425);
    } else {
      S.art("plug-b", 575, 520, 1.75); S.logo(A[0], 300, 540, 150); S.logo(B[0], 935, 585, 145); S.logo(via, 800, 330, 135); if (B[1]) S.logo(B[1], 1000, 440, 112);
    }
  },
  repurpose(S, spec) {
    const N = nets(spec, 3), text = spec.from === "text", v = S.rnd();
    if (v < 0.55) {
      S.saw.push("belt"); S.logos.push(...N.slice(0, 2));
      S.raw((P) => { const L = 300, y = (t) => L - t * 2 * L; let s = box(P, -52, -L, 52, L, 0, 26, { r: 26, b: 6 }) + [0.06, 0.2, 0.34, 0.66, 0.8, 0.94].map((t) => tube(P, [[-40, y(t), 26.5], [40, y(t), 26.5]], 1)).join("");
        const card = (t, k) => sub(P, 0, y(t), 26, k);
        s += OBJ.card(card(0.95, 0.5), { view: "reel", w: 118, h: 170 }) + OBJ.card(card(0.79, 0.56), { view: "post" });
        s += box(P, -74, y(0.63), 74, y(0.37), 20, 172, { r: 18, b: 6 }) + on(P, { face: "x", x: 0, y: y(0.37), z: 20, h: 152, d: 74 }, R(24, 30, 62, 12, 6, "fo g") + O(122, 36, 12, "sil hi") + R(24, 60, 108, 62, 10, "") + playArt(60, 73, 36)) + box(sub(P, 0, 0, 172), -38, -38, 38, 38, 0, 20, { r: 10, c: "hi" });
        return s + (text ? OBJ.page(card(0.17, 0.86), { view: "doc", face: "x" }) : OBJ.slate(card(0.17, 0.92), { face: "x" })); }, 600, 430, 1.22);
      if (N[0]) S.items.push([80, stand((P => P)(S.at(985, 480)), N[0], { w: 128, face: "x" })]);
      if (N[1]) S.items.push([700, stand(S.at(850, 590), N[1], { w: 122, face: "x" })]);
    } else {
      text ? S.put("page", 360, 520, 1.65, { view: "doc", n: 2 }) : S.put("play", 350, 500, 1.6);
      [[700, 420, "post", 0.98], [860, 510, "reel", 0.98], [690, 590, "text", 0.86]].forEach(([x, y, view, k], i) => { S.wire(420, 500, x, y); S.put(i === 1 ? "phone" : "card", x, y, i === 1 ? 0.95 : k, { view }); });
      S.logo(N[0], 1005, 430, 122); if (N[1]) S.logo(N[1], 945, 590, 108);
    }
  },
  steps(S, spec) {
    const k = markOf(spec), v = S.rnd(), t = topic(spec, ["pencil", "gear"]);
    if (v < 0.4) { S.put("stairs", 620, 480, 1.34); k ? S.logo(k, 335, 430, 155, { dz: -60 }) : S.put("clipboard", 335, 440, 0.98, { dz: -60 }); prop(S, t, 900, 575, 220); }
    else if (v < 0.75) { S.put("clipboard", 610, 545, 1.66); k ? S.logo(k, 330, 500, 175) : S.put("pencil", 320, 520, 1.1); prop(S, t, 890, 550, 255); }
    else { S.art("bricks-a", 600, 560, 1.85); k ? S.logo(k, 265, 470, 155) : S.put("clipboard", 265, 500, 0.95); prop(S, t, 950, 520, 230); }
  },
  settings(S, spec) {
    const n = nets(spec, 1)[0], v = S.rnd(), t = topic(spec, ["gear"]);
    if (v < 0.5) { S.put("phone", 600, 550, 1.55, { view: /profile|bio|photo|name|username/.test(spec.slug) ? "profile" : "settings" }); S.logo(n, 330, 490, 178); prop(S, "gear", 895, 440, 190); prop(S, t, 890, 600, 165); }
    else if (v < 0.8) { S.put("screen", 610, 495, 1.62, { view: "settings" }); S.logo(n, 315, 545, 170); prop(S, "gear", 960, 430, 170); prop(S, t, 905, 590, 200); }
    else { S.art("padlock-a", 610, 560, 1.75); S.logo(n, 335, 500, 185); prop(S, t === "shield" ? "key" : t, 890, 550, 230); }
  },
  define(S, spec) {
    const k = spec.subject, v = S.rnd(), t = topic(spec, ["pencil", "books"]);
    S.saw.push("question");
    if (v < 0.5) { S.saw.push("books"); S.raw((P, face) => OBJ.books(P) + OBJ.question(sub(P, 0, 0, 84, 1), { face, ...(face === "x" ? { x: -22, y: 60 } : {}) }), 600, 480, 1.5); k ? S.logo(k, 285, 520, 165) : null; prop(S, t, 930, 560, 235); }
    else { S.put("bubble", 590, 510, 1.85, { art: "none", c: "" }); S.raw((P, face) => OBJ.question(P, { face, h: 104, d: 14, z: 0, ...(face === "x" ? { x: 8, y: 32 } : { x: -32, y: 8 }) }), 590, 510 - 74, 1.85, { dz: 90 }); k ? S.logo(k, 315, 545, 165) : null; prop(S, t, 910, 565, 250); }
  },
};
// ─── Alt text ────────────────────────────────────────────────────────────────────────────────────────────────────

const WORDS = {
  phone: "a phone", screen: "an app window", monitor: "a monitor", calendar: "a calendar with one day picked", clock: "a yellow clock", envelope: "an envelope", megaphone: "a megaphone", mic: "a microphone", play: "a play button", slate: "a film clapper", camera: "a camera", clipboard: "a checklist", page: "a sheet of text", card: "a social post", gear: "a gear", people: "a group of people as game pieces", bubble: "speech bubbles", heart: "a heart", star: "a star", stars: "a row of stars", pin: "a map pin", bulb: "a light bulb", rocket: "a rocket", stairs: "steps up to a flag", bars: "a rising bar chart", funnel: "a funnel", coins: "stacks of coins", tag: "a price tag", house: "a house", shop: "a shop", building: "an office building", cup: "a cup of coffee", bag: "a shopping bag", gift: "a gift box", ticket: "a ticket", books: "a stack of books", cap: "a graduation cap", trophy: "a trophy", dumbbell: "a dumbbell", globe: "a globe", scales: "a pair of scales", magnet: "a magnet", target: "a target with an arrow in it", plant: "a potted plant", shield: "a shield with a check mark", key: "a key", hourglass: "an hourglass", pencil: "a pencil", credit: "a payment card", robot: "a robot", chip: "a computer chip", link: "two chain links", frame: "a framed picture", hash: "a big hashtag sign", mention: "a big @ sign", dollar: "a dollar sign", question: "a big question mark", percent: "a percent sign", scissors: "scissors", gavel: "a gavel", tooth: "a tooth", cross: "a medical cross", plane: "a paper plane", lens: "a magnifying glass", podium: "a winners' podium",
  frames: "three picture frames in different sizes", ladder: "a set of rising steps", board: "a board of app tiles with one raised", wired: "app tiles linked to a yellow block", belt: "a machine turning one piece of content into many",
  dish: "a satellite dish", capy: "a capybara with an orange on its head", month: "a calendar", turntable: "a round planning dial", hub: "a hub linked to smaller tiles", settle: "tiles linked to one hub", relay: "tiles linked to one hub", terminal: "a command window", bubbles: "two speech bubbles", bell: "a service bell", doors: "a row of doors with one open", terrain: "a field of columns with a few raised", tokens: "stacks of coins", loupe: "a magnifying glass over a page", sieve: "a stack of sieves", exploded: "an app screen taken apart in layers", vault: "a safe", basket: "a shopping basket", drawer: "a filing cabinet with one drawer open", stack: "a stack of layers", riffle: "a box of index cards with one pulled up", keyboard: "a keyboard", laptop: "an open laptop", domino: "a row of dominoes", lockers: "a wall of lockers", elevator: "an elevator beside three floors", router: "a router", query: "a question mark on a stand", cabinet: "a cabinet of drawers", branches: "tracks that split and join", slow: "boxes moving along a belt", bricks: "toy bricks stacked up", padlock: "an open padlock", plug: "a plug going into a socket",
};
const NAMES = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", linkedin: "LinkedIn", youtube: "YouTube", x: "X", threads: "Threads", pinterest: "Pinterest", bluesky: "Bluesky", mastodon: "Mastodon", discord: "Discord", telegram: "Telegram", wordpress: "WordPress", claude: "Claude", chatgpt: "ChatGPT", cursor: "Cursor", capybaroar: "Capybaroar" };
const and = (L) => (L.length < 2 ? L[0] || "" : `${L.slice(0, -1).join(", ")} and ${L[L.length - 1]}`);
/** One plain sentence on what the cover shows. names: tool names by domain, from facts.json. */
export function altFor(spec, names = {}) {
  const S = compose(spec), words = [...new Set(S.saw.map((n) => WORDS[n] || WORDS[n.replace(/-[a-z]$/, "")]).filter(Boolean))].slice(0, 3);
  const logos = [...new Set(S.logos)].map((k) => NAMES[k] || names[k] || k.replace(/^play-|\.[a-z.]+$/g, "").replace(/^./, (c) => c.toUpperCase()));
  const things = and(words), marks = logos.length ? `the ${and(logos)} logo${logos.length > 1 ? "s" : ""}` : "";
  return `Drawing of ${things && marks ? `${things} with ${marks}` : things || marks}`;
}

function compose(spec) {
  const f = SCENES[spec.type];
  if (!f) throw new Error(`${spec.slug}: unknown type "${spec.type}" (one of ${Object.keys(SCENES).join(", ")})`);
  const S = new Scene(spec);
  if (HERO[spec.type] && S.rnd() < 0.36) hero(S, spec, spec.type === "agent" ? [spec.ai || "claude", nets(spec, 1)[0]] : spec.type === "flow" ? [(spec.from || ["claude"])[0], (spec.to || nets(spec, 1))[0]] : spec.type === "library" && spec.app ? [spec.app] : spec.tool || spec.type === "review" || spec.type === "price" ? [spec.tool || "capybaroar"] : spec.type === "define" ? [spec.subject || nets(spec, 1)[0]] : ["template", "steps"].includes(spec.type) ? [markOf(spec) || "capybaroar"] : nets(spec, 2), ["pencil"].filter(() => spec.type !== "thread"));
  else f(S, spec);
  return S;
}
export const sceneFor = (spec) => compose(spec).svg();
