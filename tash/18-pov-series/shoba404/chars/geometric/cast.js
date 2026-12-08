// شعبة 404 — the GEOMETRIC cast.
// Every character is a pure function: makeX(expression, options) → SVG markup (a <g> in the character's local space).
// No outlines anywhere: bodies are rounded rectangles + circles, faces are two eyes + two brow lines + one mouth line.
// The same expression object always draws the same pixels, so an episode can call makeX(...) every frame.
//
//   import { makeHamoud, makeAzooz, makeProf, makeBadr, mixExpr, CAST } from './cast.js';
//   g.innerHTML = makeHamoud('deadStare', { pose: 'laptop', blink: 0.3, id: 'h' });
//   g.innerHTML = makeAzooz(mixExpr('azooz', 'smug', 'talk', k), { pose: 'sip' });
//   blink: 0..1 — feed it makeBlinker(seed)(t) from /18-pov-series/common/eyes.js for idle blinks.
//
// Local space of every character: origin = bottom-centre of the bust (the waist cut), y up is negative,
// 1 unit ≈ 1 px at scale 1. A bust is ~480 wide and ~760–800 tall. CAST[name].box / .face give crop boxes.
//
// Animation hooks (all numeric, all lerp-able via mixExpr): upper/lower lids, lid tilt, pupils (size + look),
// highlight, brow y/angle/arch, mouth width/curve/tilt/open/zigzag, plus fx (glow, glint, twitch, bags, lensGlint,
// headTilt, headY). Parts carry class names (eye-L, brow-R, mouth, lid-up-L …) for debugging in the DOM.

// ------------------------------------------------------------------ palette
export const PAL = {
  ink: '#0B0B0B', paper: '#F5F5E9', lime: '#C6FF00', smoke: '#8E9088',
  char: '#1A1A18', line: '#2C2C29',
  smokeDeep: '#6E7069', smokeLight: '#B9BAB1', paperShade: '#E2E1D3', paperBright: '#FBFBF3', silver: '#E9E8DE',
};
/** One skin family (warm Gulf tan). shade = lids / neck, deep = eye bags / inside the mouth's tongue, light = rim. */
export const SKIN = { base: '#CC9165', shade: '#B67B52', deep: '#93603E', light: '#DDA67C', tongue: '#B5654F', coffee: '#7A4E31', milk: '#C99A70' };

const N = v => Math.round(v * 10) / 10;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------------ primitives (flat fills only)
export const rr = (x, y, w, h, r, fill, ex = '') => `<rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(h)}" rx="${N(Math.min(r, w / 2, h / 2))}" fill="${fill}"${ex}/>`;
export const circ = (cx, cy, r, fill, ex = '') => `<circle cx="${N(cx)}" cy="${N(cy)}" r="${N(r)}" fill="${fill}"${ex}/>`;
export const ell = (cx, cy, rx, ry, fill, ex = '') => `<ellipse cx="${N(cx)}" cy="${N(cy)}" rx="${N(rx)}" ry="${N(ry)}" fill="${fill}"${ex}/>`;
export const path = (d, fill, ex = '') => `<path d="${d}" fill="${fill}"${ex}/>`;
/** A capsule (a fat line with round caps) — the system's only "line" shape: brows, mouths, straws, strings. */
export const cap = (x1, y1, x2, y2, w, color, ex = '') => `<line x1="${N(x1)}" y1="${N(y1)}" x2="${N(x2)}" y2="${N(y2)}" stroke="${color}" stroke-width="${N(w)}" stroke-linecap="round"${ex}/>`;
const poly = (pts, color, w, ex = '') => `<polyline points="${pts.map(p => N(p[0]) + ',' + N(p[1])).join(' ')}" fill="none" stroke="${color}" stroke-width="${N(w)}" stroke-linecap="round" stroke-linejoin="round"${ex}/>`;
/** Filled polygon with rounded corners (a same-colour stroke rounds the joins — reads as a soft geometric shape, not an outline). */
export const tri = (pts, color, round = 12, ex = '') => `<path d="${P(pts)}" fill="${color}" stroke="${color}" stroke-width="${round}" stroke-linejoin="round"${ex}/>`;
const P = (pts, close = true) => 'M' + pts.map(p => N(p[0]) + ',' + N(p[1])).join(' L') + (close ? ' Z' : '');

let UID = 0;
const nextId = p => `${p}${(++UID).toString(36)}`;

// ------------------------------------------------------------------ expressions
// Per-eye keys (can differ L/R; "L" = screen-left eye):
//   upper 0..1 lid coverage from the top · upperTilt (+ inner end lower = cross, − = sad/tired) · lower 0..1 · lowerTilt
//   lowerCurve (+ cheek pushes up in the middle = smile-squint) · pupil (size ×) · lookX/lookY −1..1 · hl (highlight 0..1)
//   scale/sy (eye size) · browY (in eye-heights, − up) · browAngle (rad, + inner end down) · browArch (+ bends up) · browLen · browX
const EYE_DEF = { upper: 0.12, upperTilt: 0, lower: 0, lowerTilt: 0, lowerCurve: 0, pupil: 1, lookX: 0, lookY: 0, hl: 1, scale: 1, sy: 1,
  browY: 0, browAngle: 0, browArch: 0, browLen: 1, browX: 0 };
// Mouth: mw (width ×) · curve (+ smile) · tilt (+ raises the screen-right corner) · open 0..1 · zig 0..1 (clenched zigzag)
//        mx/my (offset in face units) · teeth 0..1 · tongue 0..1
const MOUTH_DEF = { mw: 1, curve: 0, tilt: 0, open: 0, zig: 0, mx: 0, my: 0, teeth: 0, tongue: 0 };
// Effects: glow (laptop light on the face) · glint (screen reflected in the pupils) · twitch (screen-L/R eye: −1/+1 × amount)
//          bags (eye bags ×) · lensGlint (glasses flash) · headTilt (deg) · headY (px, + = slump down) · straw (in-mouth)
const FX_DEF = { glow: 0, glint: 0, twitch: 0, bags: 0, lensGlint: 0, headTilt: 0, headY: 0, ticks: 0 };

/** Resolve a preset {all, L, R, m, fx} into a full numeric expression {L, R, m, fx}. */
export function resolve(pre = {}) {
  const L = { ...EYE_DEF, ...(pre.all || {}), ...(pre.L || {}) };
  const R = { ...EYE_DEF, ...(pre.all || {}), ...(pre.R || {}) };
  return { L, R, m: { ...MOUTH_DEF, ...(pre.m || {}) }, fx: { ...FX_DEF, ...(pre.fx || {}) } };
}
const mixObj = (a, b, k) => { const o = {}; for (const key in a) o[key] = typeof a[key] === 'number' ? lerp(a[key], b[key], k) : (k < 0.5 ? a[key] : b[key]); return o; };
/** Cross-fade two expressions of one character (names or resolved objects). k = 0 → a, 1 → b. */
export function mixExpr(who, a, b, k) {
  const A = typeof a === 'string' ? resolve(CAST[who].expr[a]) : a, B = typeof b === 'string' ? resolve(CAST[who].expr[b]) : b;
  return { L: mixObj(A.L, B.L, k), R: mixObj(A.R, B.R, k), m: mixObj(A.m, B.m, k), fx: mixObj(A.fx, B.fx, k) };
}
const getExpr = (who, e) => (typeof e === 'string' ? resolve(CAST[who].expr[e] || CAST[who].expr.neutral) : e && e.L ? e : resolve(e || {}));

// ------------------------------------------------------------------ the face rig
// F (geometry, face units = px relative to the head centre):
//   ex eye x offset · ey eye y · rx/ry eye radii · pr pupil/eye ratio · by brow y · bl brow length · bt brow thickness
//   my mouth y · mw mouth width · mt mouth line thickness · lid (upper-lid colour) · skin · brow (colour)
function face(F, X, o) {
  const { id, blink = 0 } = o;
  let defs = '', under = '', out = '';
  const twitchSide = X.fx.twitch < 0 ? 'L' : X.fx.twitch > 0 ? 'R' : null;
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const p = { ...X[side] };
    p.upper = lerp(p.upper, 1.02, blink); p.lower = lerp(p.lower, 0, blink * 0.5);
    const cx = s * F.ex, cy = F.ey;
    const rx = F.rx * p.scale, ry = F.ry * p.scale * p.sy;
    const top = cy - ry, bot = cy + ry, xl = cx - rx - 6, xr = cx + rx + 6;
    const cid = `${id}-eye${side}`;
    defs += `<clipPath id="${cid}"><ellipse cx="${N(cx)}" cy="${N(cy)}" rx="${N(rx)}" ry="${N(ry)}"/></clipPath>`;
    // eye bags sit behind the eye and peek out underneath as a crescent
    if (X.fx.bags > 0) {
      const b = X.fx.bags;
      under += ell(cx, cy + ry * (0.26 + 0.16 * b), rx * (1.02 + 0.06 * b), ry * 1.0, F.bag || SKIN.deep, ` class="bag-${side}"`);
    }
    let g = ell(cx, cy, rx, ry, PAL.paper);
    const pr = Math.min(rx, ry) * F.pr * p.pupil;
    const px = cx + clamp(p.lookX, -1, 1) * (rx - pr) * 0.92, py = cy + clamp(p.lookY, -1, 1) * (ry - pr) * 0.92;
    g += circ(px, py, pr, PAL.ink, ` class="pupil-${side}"`);
    if (p.hl > 0.01) {
      if (X.fx.glint > 0.01) {   // the laptop screen reflected: a small lime rectangle, same spot in both eyes
        const gw = pr * 0.62 * p.hl, gh = pr * 0.46 * p.hl;
        g += rr(px - pr * 0.05 - gw / 2, py - pr * 0.58, gw, gh, gh * 0.25, PAL.lime, ` opacity="${N(clamp(X.fx.glint))}"`);
      } else g += circ(px + pr * 0.36, py - pr * 0.38, pr * 0.3 * p.hl, PAL.paper);
    }
    // upper lid — a flat straight cut in the lid colour (the system's signature: lids are straight lines)
    const yMid = top + p.upper * 2 * ry, tilt = p.upperTilt * ry;
    const yIn = yMid + tilt, yOut = yMid - tilt;
    const [ylU, yrU] = s < 0 ? [yOut, yIn] : [yIn, yOut];
    g += path(P([[xl, top - ry * 2], [xr, top - ry * 2], [xr, yrU], [xl, ylU]]), F.lid || SKIN.shade, ` class="lid-up-${side}"`);
    // lower lid — the cheek; lowerCurve pushes its middle up (happy/smug squint)
    const yLo = bot - p.lower * 2 * ry, lt = p.lowerTilt * ry;
    const [ylL, yrL] = s < 0 ? [yLo - lt, yLo + lt] : [yLo + lt, yLo - lt];
    const ctrl = yLo - p.lowerCurve * ry * 1.4;
    g += path(`M${N(xl)},${N(ylL)} Q${N(cx)},${N(ctrl)} ${N(xr)},${N(yrL)} L${N(xr)},${N(bot + ry * 2)} L${N(xl)},${N(bot + ry * 2)} Z`, F.skin || SKIN.base, ` class="lid-lo-${side}"`);
    out += `<g class="eye-${side}" clip-path="url(#${cid})">${g}</g>`;
    // fully closed → a lash line so the eye never disappears
    const gap = (yLo - p.lowerCurve * ry * 0.7) - yMid;
    const kLine = clamp((0.22 * ry - gap) / (0.22 * ry));
    if (kLine > 0) {
      const yl = clamp(yMid, top, bot) + ry * 0.05;
      const curveUp = p.lowerCurve > 0.15;
      const pts = curveUp ? [[cx - rx * 0.9, yl + ry * 0.12], [cx, yl - ry * 0.28], [cx + rx * 0.9, yl + ry * 0.12]] : [[cx - rx * 0.92, yl - ry * 0.05], [cx, yl + ry * 0.12], [cx + rx * 0.92, yl - ry * 0.05]];
      out += poly(pts, PAL.ink, F.mt * 0.85, ` opacity="${N(kLine)}" class="lash-${side}"`);
    }
    // brow — a 3-point capsule line: outer · middle (arch) · inner
    const h = (F.bl * p.browLen) / 2, a = p.browAngle;
    const bx = cx + s * p.browX * rx, byy = F.by + p.browY * ry;
    const loc = [[-h, 0], [0, -p.browArch * h * 0.6], [h, 0]].map(([xi, yi]) => {
      const xr2 = xi * Math.cos(a) - yi * Math.sin(a), yr2 = xi * Math.sin(a) + yi * Math.cos(a);
      return [bx - s * xr2, byy + yr2];
    });
    out += poly(loc, F.brow || PAL.ink, F.bt * (p.browThick || 1), ` class="brow-${side}"`);
    // twitch ticks: three short dashes radiating from the twitching eye (a still-frame cue; animate by jittering)
    if (twitchSide === side && X.fx.ticks > 0) {
      // vibration marks: two short arcs hugging the eye's outer side
      const k = X.fx.ticks;
      for (const rr0 of [1.42, 1.82]) {
        const R0 = rx * rr0, a0 = -0.62 * k, a1 = 0.62 * k;
        const p0 = [cx + s * R0 * Math.cos(a0), cy + R0 * Math.sin(a0)], p1 = [cx + s * R0 * Math.cos(a1), cy + R0 * Math.sin(a1)];
        out += `<path class="tick" d="M${N(p0[0])},${N(p0[1])} A${N(R0)},${N(R0)} 0 0 ${s > 0 ? 1 : 0} ${N(p1[0])},${N(p1[1])}" fill="none" stroke="${PAL.ink}" stroke-width="${N(F.mt * 0.72)}" stroke-linecap="round"/>`;
      }
    }
  }
  out += mouth(F, X.m, id);
  return { defs, under, out };
}

function mouth(F, m, id) {
  const w = F.mw * m.mw, cx = m.mx * F.mw * 0.5, cy = F.my + m.my;
  const lift = m.curve * w * 0.22;
  const yl = cy - lift + m.tilt * w * 0.18, yr = cy - lift - m.tilt * w * 0.18, yc = cy + lift;
  const n = m.zig > 0 ? 28 : 14, top = [], bot = [];
  const H = m.open * w * 0.62;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = cx - w / 2 + w * t;
    let y = (1 - t) * (1 - t) * yl + 2 * (1 - t) * t * yc + t * t * yr;
    // clenched = a tight wobble: two slow waves, not a row of stitches
    if (m.zig > 0) y += Math.sin(t * Math.PI * 4) * m.zig * w * 0.11;
    top.push([x, y]);
    bot.push([x, y + H * Math.pow(Math.sin(Math.PI * t), 0.75)]);
  }
  if (m.open < 0.04) return poly(top, PAL.ink, F.mt * (1 - 0.18 * clamp(m.zig)), ' class="mouth"');
  const d = P(top.concat(bot.reverse()));
  const mid = `${id}-mouth`;
  let inner = '';
  if (m.tongue > 0) inner += ell(cx, cy + lift + H * 0.95, w * 0.26, H * 0.42 * m.tongue, SKIN.tongue);
  if (m.teeth > 0) inner += rr(cx - w * 0.42, Math.min(yl, yr) - 4, w * 0.84, H * 0.3 * m.teeth + 6, 4, PAL.paper);
  return `<clipPath id="${mid}"><path d="${d}"/></clipPath>` +
    `<path class="mouth" d="${d}" fill="${PAL.ink}" stroke="${PAL.ink}" stroke-width="${N(F.mt)}" stroke-linejoin="round"/>` +
    (inner ? `<g clip-path="url(#${mid})">${inner}</g>` : '');
}

/** Laptop light: two small concentric flat pools of lighter skin on the chin only (stepped, never a gradient).
 *  They start below the mouth line and stay faint, so the lower face never reads as a mask.
 *  The lime of the screen lives in the pupils (fx.glint) and on the lid's top edge, never on the skin.
 *  yStart = the top of the outer pool in head units (keep it below the mouth). */
function glowBands(clipD, yTop, yBot, k, id, w = 240, yStart = 86) {
  if (k <= 0.01) return { defs: '', out: '' };
  const cid = `${id}-glow`, cyP = yBot + 44;
  const ry1 = cyP - yStart, ry2 = cyP - (yStart + 22);
  return {
    defs: `<clipPath id="${cid}"><path d="${clipD}"/></clipPath>`,
    out: `<g clip-path="url(#${cid})" class="glow">` +
      ell(0, cyP, w * 0.5, ry1, SKIN.light, ` opacity="${N(0.34 * k)}"`) +
      ell(0, cyP, w * 0.32, ry2, SKIN.light, ` opacity="${N(0.26 * k)}"`) + `</g>`,
  };
}
/** Rounded-rect outline as a path (for clip paths). */
const rrPath = (x, y, w, h, r) => `M${N(x + r)},${N(y)} H${N(x + w - r)} A${N(r)},${N(r)} 0 0 1 ${N(x + w)},${N(y + r)} V${N(y + h - r)} A${N(r)},${N(r)} 0 0 1 ${N(x + w - r)},${N(y + h)} H${N(x + r)} A${N(r)},${N(r)} 0 0 1 ${N(x)},${N(y + h - r)} V${N(y + r)} A${N(r)},${N(r)} 0 0 1 ${N(x + r)},${N(y)} Z`;
const circPath = (cx, cy, r) => `M${N(cx - r)},${N(cy)} A${N(r)},${N(r)} 0 1 0 ${N(cx + r)},${N(cy)} A${N(r)},${N(r)} 0 1 0 ${N(cx - r)},${N(cy)} Z`;

const wrap = (inner, defs, cls, ex = '') => `<g class="${cls}"${ex}>${defs ? `<defs>${defs}</defs>` : ''}${inner}</g>`;

// ------------------------------------------------------------------ props
/** Iced coffee. (x, y) = bottom centre of the cup, a = rotation (deg). Straw is the lime accent. */
export function icedCoffee(x, y, { a = 0, s = 1, straw = -14, strawLen = 1, sleeve = PAL.ink, dots = true, id = nextId('cup') } = {}) {
  const H = 150, wt = 96, wb = 72, cid = `${id}-cupc`;
  const body = P([[-wt / 2, -H], [wt / 2, -H], [wb / 2, 0], [-wb / 2, 0]]);
  const ice = [[-18, -100, 20], [14, -84, -14], [-6, -66, 32]].map(([ix, iy, ra]) => rr(ix - 15, iy - 15, 30, 30, 7, PAL.paper, ` opacity="0.38" transform="rotate(${ra} ${ix} ${iy})"`)).join('');
  const sr = straw * Math.PI / 180, L = 120 * strawLen;
  return `<g class="cup" transform="translate(${N(x)} ${N(y)}) rotate(${N(a)}) scale(${s})">` +
    `<defs><clipPath id="${cid}"><path d="${body}"/></clipPath></defs>` +
    cap(6, -H - 12, 6 + Math.sin(sr) * L, -H - 12 - Math.cos(sr) * L, 13, PAL.lime, ' class="straw"') +
    `<g clip-path="url(#${cid})">` + rr(-60, -H, 120, H, 0, PAL.paper, ' opacity="0.55"') +
    rr(-60, -H * 0.86, 120, H, 0, SKIN.coffee) + rr(-60, -H * 0.86, 120, 22, 0, SKIN.milk) + ice +
    rr(-60, -H * 0.52, 120, 40, 0, sleeve) +
    // sleeve dots only when no hand covers the sleeve (a held cup would show them as stray flecks between the fingers)
    (dots ? circ(-14, -H * 0.52 + 20, 4.5, PAL.lime) + circ(0, -H * 0.52 + 20, 4.5, PAL.lime) + circ(14, -H * 0.52 + 20, 4.5, PAL.lime) : '') + `</g>` +
    rr(-wt / 2 - 6, -H - 14, wt + 12, 16, 8, PAL.paperBright) + path(`M${-wt / 2 + 4},${-H - 12} Q0,${-H - 44} ${wt / 2 - 4},${-H - 12} Z`, PAL.paperBright, ' opacity="0.9"') +
    `</g>`;
}

/** Laptop seen from behind (lid facing camera). (x, y) = bottom centre of the lid. */
export function laptopBack(x, y, { w = 330, h = 220, color = PAL.smokeLight, logo = true, light = 0 } = {}) {
  return `<g class="laptop" transform="translate(${N(x)} ${N(y)})">` +
    (light > 0 ? rr(-w / 2 + 10, -h - 7, w - 20, 20, 10, PAL.lime, ` opacity="${N(light)}"`) : '') +
    rr(-w / 2, -h, w, h, 22, color) + rr(-w / 2 - 14, -8, w + 28, 22, 10, PAL.smoke) +
    (logo ? circ(-22, -h / 2, 8, PAL.smokeDeep) + circ(0, -h / 2, 8, PAL.smokeDeep) + circ(22, -h / 2, 8, PAL.smokeDeep) : '') + `</g>`;
}

// ------------------------------------------------------------------ حمود · Hamoud — the one who does everything
// Silhouette: slumped round shoulders, ink hoodie with the hood bunched behind the neck, a capsule head with a
// fallen fringe and one cowlick that refuses to lie down, stubble, eye bags. Lime = laptop light. Tile colour: paper.
const HAM = {
  head: { w: 232, h: 272, r: 102, cy: -488 },
  F: { ex: 49, ey: 2, rx: 25, ry: 28, pr: 0.5, by: -46, bl: 50, bt: 12, my: 74, mw: 54, mt: 9, bag: SKIN.deep },
};
const HAM_EXPR = {
  neutral: { all: { upper: 0.3, upperTilt: -0.14 }, m: { curve: -0.05, mw: 0.85 }, fx: { bags: 0.7 } },
  exhausted: { all: { upper: 0.52, upperTilt: -0.32, lookY: 0.25, pupil: 0.95, browY: 0.1, browAngle: -0.32, browArch: 0.15 },
    m: { open: 0.16, curve: -0.25, mw: 0.78 }, fx: { bags: 1.25, glow: 1, glint: 1, headTilt: -3, headY: 10 } },
  // dead inside, not shocked: heavy flat lids resting on tiny centred pupils, flat brows, flat mouth, deep bags
  deadStare: { all: { upper: 0.44, upperTilt: 0, lower: 0.1, pupil: 0.46, hl: 0, scale: 1.04, browY: 0.08, browAngle: 0, browArch: -0.04, browLen: 0.92 },
    m: { mw: 0.5, curve: 0 }, fx: { bags: 1.25 } },
  twitch: { all: { pupil: 0.55, hl: 0.6 },
    L: { upper: 0.05, browY: -0.25, browAngle: -0.12 },
    R: { upper: 0.46, upperTilt: 0.28, lower: 0.34, lowerTilt: 0.2, browY: 0.22, browAngle: 0.42, browArch: -0.2 },
    m: { mw: 0.9, zig: 0.7, tilt: 0.25, curve: 0.08 }, fx: { bags: 1.1, twitch: 1, ticks: 1, headTilt: 2 } },
  talk: { all: { upper: 0.28, upperTilt: -0.2, browY: -0.12, browAngle: -0.15 }, m: { open: 0.35, mw: 0.75, tongue: 1 }, fx: { bags: 0.8 } },
  listen: { all: { upper: 0.42, upperTilt: -0.26, lookX: -0.7, lookY: 0.05, pupil: 0.8, hl: 0.9, browY: 0.04, browAngle: -0.22, browArch: 0.1 },
    m: { mw: 0.62, curve: -0.08 }, fx: { bags: 1.15, glow: 0.9, glint: 0.9 } },
  done: { all: { upper: 0.3, upperTilt: -0.14, browAngle: -0.12 }, m: { open: 0.32, curve: 0.25, mw: 0.85, teeth: 0.6 }, fx: { bags: 0.8 } },
};

export function makeHamoud(expr = 'neutral', o = {}) {
  const X = getExpr('hamoud', expr), id = o.id || nextId('ham'), pose = o.pose || 'neutral';
  const { w, h, r } = HAM.head, cy = HAM.head.cy + X.fx.headY;
  const hoodie = PAL.ink, hood = '#2B2B28', hair = PAL.ink;
  let s = '', defs = '';
  // torso: slumped shoulders = very round corners
  s += rr(-242, -330, 484, 360, 158, hoodie, ' class="torso"');
  s += rr(-150, -398, 300, 132, 66, hood, ' class="hood"');
  s += rr(-36, cy + h / 2 - 50, 72, 100, 22, SKIN.shade, ' class="neck"');
  s += path(`M-58,-332 Q0,-262 58,-332 Z`, hoodie);                        // neckline dip
  s += cap(-44, -300, -50, -172, 11, PAL.paper, ' class="string"') + cap(44, -300, 40, -198, 11, PAL.paper, ' class="string"');
  s += rr(-58, -182, 16, 26, 6, PAL.smoke) + rr(32, -208, 16, 26, 6, PAL.smoke);
  s += rr(-150, -120, 300, 150, 40, '#161615', ' class="pocket"');
  if (pose === 'typing') s += cap(-170, -150, -80, -40, 70, '#1F1F1D') + cap(170, -150, 80, -40, 70, '#1F1F1D');
  // head
  const head = `<g class="head" transform="rotate(${N(X.fx.headTilt)} 0 ${N(cy + h / 2)}) translate(0 ${N(cy)})">`;
  let hs = '';
  hs += circ(-w / 2 + 4, 10, 30, SKIN.base) + circ(w / 2 - 4, 10, 30, SKIN.base) + circ(-w / 2 + 2, 10, 15, SKIN.shade) + circ(w / 2 - 2, 10, 15, SKIN.shade);
  hs += rr(-w / 2, -h / 2, w, h, r, SKIN.base, ' class="skin"');
  hs += path(`M${-w / 2 + 14},40 Q${-w / 2 + 20},${h / 2 - 6} 0,${h / 2} Q${w / 2 - 20},${h / 2 - 6} ${w / 2 - 14},40 Q0,70 ${-w / 2 + 14},40 Z`, SKIN.shade, ` opacity="${N(0.55 * (1 - 0.7 * X.fx.glow))}" class="stubble"`);
  // laptop light sits on the skin, under the features
  const gl = glowBands(rrPath(-w / 2, -h / 2, w, h, r), -h / 2, h / 2, X.fx.glow, id);
  defs += gl.defs; hs += gl.out;
  const fc = face(HAM.F, X, { id, blink: o.blink || 0 });
  defs += fc.defs;
  hs += fc.under + fc.out;
  // hair: cap + tuft/cowlick + floppy fringe falling to screen-right
  hs += path(`M${-w / 2 - 4},-34 L${-w / 2 - 4},-70 Q${-w / 2 - 6},${-h / 2 - 14} 0,${-h / 2 - 14} Q${w / 2 + 6},${-h / 2 - 14} ${w / 2 + 4},-70 L${w / 2 + 4},-44 Q${w / 2 - 8},-92 ${w / 2 - 44},-98 L${-w / 2 + 48},-98 Q${-w / 2 + 6},-90 ${-w / 2 - 4},-34 Z`, hair, ' class="hair"');
  // o.hair: 'cowlick' (default — one curl that refuses to lie down) | 'messy' (two tufts, for the 3 a.m. episodes)
  if ((o.hair || 'cowlick') === 'cowlick') {
    hs += tri([[-70, -h / 2 - 2], [-20, -h / 2 - 8], [-62, -h / 2 - 44]], hair, 22, ' class="tuft"');
    hs += `<path class="cowlick" d="M-4,${-h / 2 - 6} Q-2,${-h / 2 - 50} 34,${-h / 2 - 58}" fill="none" stroke="${hair}" stroke-width="20" stroke-linecap="round"/>`;
  } else {
    hs += tri([[-w / 2 + 10, -104], [-60, -136], [-w / 2 - 10, -150]], hair, 24, ' class="tuft"');
    hs += tri([[-62, -138], [-14, -146], [-48, -178]], hair, 22, ' class="tuft"');
  }
  // fringe flicks to screen-right but stops well above the brow line, so the R brow always reads on skin
  hs += tri([[-36, -128], [36, -132], [w / 2 - 20, -86], [22, -100]], hair, 18, ' class="fringe"');
  s += head + hs + '</g>';
  if (pose === 'laptop') s += laptopBack(0, 24, { w: 400, h: 230, light: X.fx.glow });
  return wrap(s, defs, 'hamoud');
}

/** Kuwaiti dishdasha front: a narrow band collar, then a thin placket line with three small buttons.
 *  (No thick bar and no hanging end — that would read as the Emirati kandura tassel.) y = top of the collar band. */
function dishCollar(shade, btn, { y = -338, w = 96 } = {}) {
  return rr(-w / 2, y, w, 22, 11, shade, ' class="collar"') +
    rr(-2.5, y + 20, 5, 118, 2.5, shade, ' class="placket"') +
    [40, 68, 96].map(dy => circ(0, y + dy, 5.5, btn, ' class="button"')).join('');
}

// ------------------------------------------------------------------ عزوز · Azooz — does nothing, has notes
// Silhouette: the tall peaked ghutra (a rounded tent) with the black double agal, relaxed square shoulders,
// one ghutra end thrown back (asymmetric), short trimmed beard, iced coffee with the lime straw. Tile colour: ink.
const AZ = {
  head: { w: 232, h: 256, r: 100, cy: -500 },
  F: { ex: 50, ey: 0, rx: 24, ry: 26, pr: 0.5, by: -46, bl: 52, bt: 12, my: 68, mw: 56, mt: 9 },
};
const AZ_EXPR = {
  neutral: { all: { upper: 0.38, upperTilt: 0.04, lookX: -0.1 }, L: { browY: -0.1 }, R: { browY: 0.05, browAngle: 0.1 }, m: { curve: 0.18, tilt: 0.35, mw: 0.85 } },
  smug: { all: { upper: 0.5, upperTilt: 0.06, lower: 0.14, lowerCurve: 0.1, lookX: -0.55, lookY: 0.1 }, L: { browY: -0.42, browAngle: -0.18, browArch: 0.35 }, R: { browY: 0.08, browAngle: 0.18 },
    m: { curve: 0.28, tilt: 0.55, mw: 0.8 } },
  sip: { all: { upper: 0.56, upperTilt: 0.02, lower: 0.12, lowerCurve: 0.15, lookX: -0.7, lookY: -0.05 }, L: { browY: -0.5, browAngle: -0.2, browArch: 0.4 }, R: { browY: 0.06, browAngle: 0.16 },
    m: { mw: 0.36, open: 0.34, mx: 0, my: 0 } },
  talk: { all: { upper: 0.22, upperTilt: -0.1, lookX: -0.35, lookY: -0.35 }, L: { browY: -0.38, browAngle: -0.22, browArch: 0.25 }, R: { browY: -0.3, browAngle: -0.2, browArch: 0.2 },
    m: { open: 0.42, mw: 0.62, curve: 0.12, tongue: 1 } },
  notes: { all: { upper: 0.44, upperTilt: 0.04, lower: 0.08, lowerCurve: 0.1, lookX: 0.62, lookY: 0.05 }, L: { browY: -0.46, browAngle: -0.2, browArch: 0.35 }, R: { browY: 0.02, browAngle: 0.14 },
    m: { open: 0.4, mw: 0.6, curve: 0.18, tilt: 0.3, tongue: 1, mx: 0.15 } },
  innocent: { all: { upper: 0.16, upperTilt: -0.16, pupil: 1.05, lookX: -0.2, lookY: -0.55, hl: 1.2 }, L: { browY: -0.48, browAngle: -0.3, browArch: 0.2 }, R: { browY: -0.44, browAngle: -0.3, browArch: 0.2 },
    m: { open: 0.38, mw: 0.5, curve: 0.05, tongue: 1, mx: -0.15 } },
};

export function makeAzooz(expr = 'neutral', o = {}) {
  const X = getExpr('azooz', expr), id = o.id || nextId('az'), pose = o.pose || 'hold';
  const { w, h, r } = AZ.head, cy = AZ.head.cy + X.fx.headY;
  const dish = '#ECEBDE', dishShade = '#D9D8CA', ghutra = PAL.paperBright, ghShade = '#DCDBCD';
  let s = '', defs = '';
  const top = cy - h / 2;            // head top
  const peak = top - 112;            // the ghutra peak
  // every ghutra layer turns with the head (fx.headTilt), so the front peak never slides off the back peak
  const hRot = `rotate(${N(X.fx.headTilt)} 0 ${N(cy + h / 2)})`;
  // ghutra back panel (shade) — wider, falls behind the shoulders
  s += `<g transform="${hRot}">` + path(`M-226,-200 L-196,${top + 90} Q-188,${top - 40} -40,${peak + 18} Q0,${peak - 4} 40,${peak + 18} Q188,${top - 40} 196,${top + 90} L226,-200 Z`, ghShade, ' class="ghutra-back"') + `</g>`;
  // dishdasha
  s += rr(-250, -322, 500, 352, 104, dish, ' class="torso"');
  s += rr(-34, cy + h / 2 - 40, 68, 76, 20, SKIN.shade, ' class="neck"');
  s += dishCollar(dishShade, '#C4C3B4');
  // head + face
  let hs = '';
  hs += rr(-w / 2, -h / 2, w, h, r, SKIN.base, ' class="skin"');
  // neat short beard: a band hugging the jaw, thickest at the chin, leaving the mouth its own skin island
  hs += path(`M${-w / 2},6 L${-w / 2},${h / 2 - r} Q${-w / 2},${h / 2} 0,${h / 2} Q${w / 2},${h / 2} ${w / 2},${h / 2 - r} L${w / 2},6 L${w / 2 - 16},6 Q${w / 2 - 22},74 62,100 Q0,116 -62,100 Q${-w / 2 + 22},74 ${-w / 2 + 16},6 Z`, PAL.ink, ' opacity="0.62" class="beard"');
  const fc = face(AZ.F, X, { id, blink: o.blink || 0 });
  defs += fc.defs; hs += fc.under + fc.out;
  s += `<g class="head" transform="rotate(${N(X.fx.headTilt)} 0 ${N(cy + h / 2)}) translate(0 ${N(cy)})">${hs}</g>`;
  // ghutra front: one inverted-U shape framing the face, peaked on top; it turns with the head (fx.headTilt).
  // The face opening starts well below the head top, so a band of white ghutra crosses the forehead under the agal.
  const outer = `M-188,-300 L-182,${top + 92} Q-176,${top - 26} -44,${peak + 22} Q0,${peak - 6} 44,${peak + 22} Q176,${top - 26} 182,${top + 92} L188,-300`;
  const op = top + 52;               // top of the face opening (centre)
  const inner = `L110,-300 L108,${op + 74} Q108,${op} 0,${op} Q-108,${op} -108,${op + 74} L-110,-300 Z`;
  let gh = path(outer + ' ' + inner, ghutra, ' class="ghutra"');
  // agal: two ink cords riding on the crown, over the cloth, well clear of the skin
  const ay = top - 28;
  gh += `<path class="agal" d="M-152,${ay} Q0,${ay + 16} 152,${ay}" fill="none" stroke="${PAL.ink}" stroke-width="16" stroke-linecap="round"/>`;
  gh += `<path d="M-152,${ay + 26} Q0,${ay + 42} 152,${ay + 26}" fill="none" stroke="${PAL.ink}" stroke-width="16" stroke-linecap="round"/>`;
  // one end hangs in front (screen-left), the other is thrown back
  gh += path(`M-188,-302 L-112,-302 L-120,-96 Q-152,-80 -184,-96 Z`, ghutra, ' class="ghutra-end"');
  s += `<g transform="${hRot}">${gh}</g>`;
  // arm + cup
  if (pose === 'hold' || pose === 'sip' || pose === 'talk') {
    let hx, hy, ca, elbow;
    if (pose === 'hold') { hx = -78; hy = -118; ca = 2; elbow = [-200, -10]; }
    else if (pose === 'talk') { hx = -84; hy = -176; ca = -6; elbow = [-200, -40]; }
    else { hx = -10; hy = cy + AZ.F.my + 217; ca = 0; elbow = [-210, -60]; }   // straw tip = mouth centre
    s += cap(elbow[0], elbow[1], hx, hy + 6, 74, dishShade, ' class="arm"');
    const strawA = pose === 'sip' ? -8 : -16;
    s += icedCoffee(hx + 18, hy + 44, { a: ca, straw: strawA, strawLen: pose === 'sip' ? 0.84 : 1, dots: false, id: id + 'c' });
    s += rr(hx - 26, hy - 18, 70, 58, 26, SKIN.base, ' class="hand"') + rr(hx + 28, hy - 26, 22, 40, 11, SKIN.shade, ' class="thumb"');
  }
  if (pose === 'palm') {
    s += cap(-200, -40, -120, -170, 74, dishShade, ' class="arm"');
    s += path(`M-176,-196 Q-120,-150 -60,-206 L-58,-178 Q-120,-120 -178,-170 Z`, SKIN.base, ' class="palm"');
  }
  return wrap(s, defs, 'azooz');
}

// ------------------------------------------------------------------ الدكتور · the professor — joking or threatening?
// Silhouette: wide boxy head + bald dome, silver side hair and full silver beard, thick square ink glasses,
// broad square shoulders in a dark smoke blazer, ink tie, lime pen in the pocket. Tile colour: ink.
const PROF = {
  head: { w: 264, h: 270, r: 108, cy: -500 },
  // brows sit high (by −76) so a clear skin gap separates them from the glasses' top rim at phone size
  F: { ex: 58, ey: -6, rx: 22, ry: 25, pr: 0.56, by: -76, bl: 60, bt: 13, my: 66, mw: 66, mt: 9 },
  glasses: { w: 86, h: 72, t: 8 },   // frame outer size + rim thickness
};
const PROF_EXPR = {
  neutral: { all: { upper: 0.32, browY: 0.05 }, m: { curve: 0.1, mw: 0.8 } },
  ambiguous: { all: { upper: 0.5, upperTilt: 0.1, lower: 0.06, pupil: 0.82, hl: 0.6 }, L: { browY: 0.05, browAngle: 0.08 }, R: { browY: -0.28, browAngle: -0.05, browArch: 0.3 },
    m: { curve: 0.62, mw: 1.12, tilt: 0.05 }, fx: { lensGlint: 1 } },
  laugh: { all: { upper: 0.4, lower: 0.5, lowerCurve: 0.5, browY: -0.25, browArch: 0.3 }, m: { curve: 0.5, open: 0.4, mw: 1.0, teeth: 0.8 } },
  stern: { all: { upper: 0.36, upperTilt: 0.28, browY: 0.15, browAngle: 0.3 }, m: { curve: -0.12, mw: 0.7 } },
};

export function makeProf(expr = 'neutral', o = {}) {
  const X = getExpr('prof', expr), id = o.id || nextId('pr');
  const { w, h, r } = PROF.head, cy = PROF.head.cy + X.fx.headY;
  // blazer one step darker than the café table (smoke) and far from Badr's light winter dishdasha
  const blazer = PAL.smokeDeep, lapel = '#4C4E48', shirt = PAL.paper, beard = PAL.silver;
  let s = '', defs = '';
  s += rr(-282, -330, 564, 360, 74, blazer, ' class="torso"');
  s += rr(-40, cy + h / 2 - 60, 80, 100, 22, SKIN.shade, ' class="neck"');
  s += path(P([[-70, -334], [70, -334], [0, -170]]), shirt, ' class="shirt"');
  s += path(P([[-70, -334], [-34, -334], [0, -270], [0, -150], [-96, -120], [-104, -300]]), lapel, ' class="lapel"');
  s += path(P([[70, -334], [34, -334], [0, -270], [0, -150], [96, -120], [104, -300]]), lapel);
  s += path(P([[-14, -300], [14, -300], [20, -200], [0, -174], [-20, -200]]), PAL.ink, ' class="tie"') + rr(-17, -318, 34, 24, 8, PAL.ink);
  s += rr(120, -226, 96, 16, 6, lapel, ' class="pocket"') + rr(150, -262, 14, 48, 7, PAL.lime, ' class="pen"') + rr(150, -226, 14, 10, 3, lapel);
  let hs = '';
  hs += circ(-w / 2 + 2, 6, 30, SKIN.base) + circ(w / 2 - 2, 6, 30, SKIN.base) + circ(-w / 2, 6, 15, SKIN.shade) + circ(w / 2, 6, 15, SKIN.shade);
  hs += rr(-w / 2, -h / 2, w, h, r, SKIN.base, ' class="skin"');
  hs += rr(-w / 2 - 8, -46, 40, 86, 20, beard, ' class="sidehair"') + rr(w / 2 - 32, -46, 40, 86, 20, beard);
  hs += circ(-70, -h / 2 + 34, 20, SKIN.light, ' opacity="0.55" class="shine"');
  // full silver beard + moustache, mouth opening drawn on top
  hs += path(`M${-w / 2 + 4},0 L${-w / 2 + 6},${h / 2 - 70} Q${-w / 2 + 14},${h / 2 + 22} 0,${h / 2 + 30} Q${w / 2 - 14},${h / 2 + 22} ${w / 2 - 6},${h / 2 - 70} L${w / 2 - 4},0 Q${w / 2 - 30},34 ${w / 2 - 52},40 L${-w / 2 + 52},40 Q${-w / 2 + 30},34 ${-w / 2 + 4},0 Z`, beard, ' class="beard"');
  hs += path(`M-62,${PROF.F.my - 10} Q-40,${PROF.F.my - 40} 0,${PROF.F.my - 30} Q40,${PROF.F.my - 40} 62,${PROF.F.my - 10} Q0,${PROF.F.my - 16} -62,${PROF.F.my - 10} Z`, '#D8D7CB', ' class="moustache"');
  const fc = face({ ...PROF.F, brow: PAL.ink }, X, { id, blink: o.blink || 0 });
  defs += fc.defs; hs += fc.under + fc.out;
  // glasses: thick ink square frames with a faint lens tint over the eyes
  const gx = PROF.F.ex, gy = PROF.F.ey, { w: gw, h: gh, t: gt } = PROF.glasses;
  for (const sx of [-1, 1]) {
    const lid = `${id}-lens${sx}`;
    const x0 = sx * gx - gw / 2, y0 = gy - gh / 2;
    hs += `<path class="frame" fill-rule="evenodd" fill="${PAL.ink}" d="${rrPath(x0, y0, gw, gh, 20)} ${rrPath(x0 + gt, y0 + gt, gw - 2 * gt, gh - 2 * gt, 13)}"/>`;
    hs += rr(x0 + gt, y0 + gt, gw - 2 * gt, gh - 2 * gt, 13, PAL.paper, ' opacity="0.1"');
    if (X.fx.lensGlint > 0.01 && sx > 0) {
      defs += `<clipPath id="${lid}">${rr(x0 + gt, y0 + gt, gw - 2 * gt, gh - 2 * gt, 13, '#000')}</clipPath>`;
      hs += `<g clip-path="url(#${lid})" opacity="${N(0.85 * X.fx.lensGlint)}">` + path(P([[x0 + 20, y0 + gh], [x0 + 44, y0 + gh], [x0 + 74, y0], [x0 + 50, y0]]), PAL.paperBright) + path(P([[x0 + 52, y0 + gh], [x0 + 60, y0 + gh], [x0 + 90, y0], [x0 + 82, y0]]), PAL.paperBright) + `</g>`;
    }
  }
  hs += rr(-gx + gw / 2 - 2, gy - 12, 2 * gx - gw + 4, 10, 5, PAL.ink, ' class="bridge"');
  hs += rr(-w / 2 + 2, gy - 22, gx - gw / 2 + w / 2 - 6, 9, 4.5, PAL.ink) + rr(gx + gw / 2 - 4, gy - 22, w / 2 - gx - gw / 2 + 2, 9, 4.5, PAL.ink);
  s += `<g class="head" transform="rotate(${N(X.fx.headTilt)} 0 ${N(cy + h / 2)}) translate(0 ${N(cy)})">${hs}</g>`;
  return wrap(s, defs, 'prof');
}

// ------------------------------------------------------------------ بدر · Badr — asks the question nobody wants asked
// Silhouette: a perfect-circle head with big ears, neat side-parted hair cap, slim shoulders in
// a light-grey winter dishdasha, the raised index finger. Biggest eyes in the cast. Tile colour: lime.
const BADR = {
  head: { r: 126, cy: -496 },
  F: { ex: 52, ey: 6, rx: 29, ry: 32, pr: 0.54, by: -46, bl: 46, bt: 12, my: 70, mw: 58, mt: 9 },
};
const BADR_EXPR = {
  neutral: { all: { upper: 0.08, browY: -0.12, browArch: 0.15 }, m: { curve: 0.38, mw: 0.85 } },
  handUp: { all: { upper: 0.0, pupil: 1.12, hl: 1.25, lookY: -0.25, lookX: 0.2, scale: 1.06, browY: -0.55, browArch: 0.4, browAngle: -0.12 },
    m: { open: 0.55, curve: 0.55, mw: 0.95, teeth: 0.7, tongue: 0.8 }, fx: { headTilt: -5 } },
  question: { all: { upper: 0.04, pupil: 1.1, browY: -0.4, browArch: 0.3 }, m: { open: 0.3, mw: 0.5, curve: 0.1, tongue: 1 } },
};

export function makeBadr(expr = 'neutral', o = {}) {
  const X = getExpr('badr', expr), id = o.id || nextId('bd'), pose = o.pose || 'neutral';
  const R = BADR.head.r, cy = BADR.head.cy + X.fx.headY;
  // a light-grey winter dishdasha: clearly lighter than the professor's dark blazer and than the café table
  const dish = PAL.smokeLight, dishShade = '#9C9D94', hair = PAL.ink;
  let s = '', defs = '';
  if (pose === 'handUp') {   // raised arm sits behind the torso's shoulder line
    s += cap(-170, -250, -232, -700, 76, dishShade, ' class="arm"');
    s += rr(-276, -812, 86, 92, 32, SKIN.base, ' class="fist"');
    s += cap(-248, -812, -248, -890, 30, SKIN.base, ' class="finger"');
    s += rr(-206, -786, 30, 48, 14, SKIN.shade, ' class="thumb"');
  }
  s += rr(-222, -318, 444, 348, 128, dish, ' class="torso"');
  s += rr(-32, cy + R - 44, 64, 70, 18, SKIN.shade, ' class="neck"');
  s += dishCollar(dishShade, '#7E7F77', { y: -334, w: 90 });
  if (pose === 'neutral') s += rr(-166, -196, 122, 156, 12, PAL.paper, ' class="pages"') + rr(-176, -200, 116, 160, 14, PAL.ink, ' class="notebook"') + rr(-150, -170, 64, 26, 6, PAL.lime, ' class="sticker"') + rr(-196, -150, 52, 40, 18, SKIN.base, ' class="hand"');
  let hs = '';
  hs += circ(-R + 4, 12, 36, SKIN.base) + circ(R - 4, 12, 36, SKIN.base) + circ(-R + 2, 12, 18, SKIN.shade) + circ(R - 2, 12, 18, SKIN.shade);
  hs += circ(0, 0, R, SKIN.base, ' class="skin"');
  const fc = face(BADR.F, X, { id, blink: o.blink || 0 });
  defs += fc.defs; hs += fc.under + fc.out;
  // hair cap with a side part (a skin-coloured notch) + one upright tuft
  hs += path(`M${-R - 2},-28 Q${-R - 2},${-R - 10} 0,${-R - 12} Q${R + 2},${-R - 10} ${R + 2},-28 Q${R - 14},-70 ${R - 40},-78 L-30,-82 Q${-R + 14},-74 ${-R - 2},-28 Z`, hair, ' class="hair"');
  hs += path(`M-46,${-R - 6} L-34,${-R - 6} L-22,-86 L-36,-86 Z`, SKIN.base, ' class="part"');
  s += `<g class="head" transform="rotate(${N(X.fx.headTilt)} 0 ${N(cy + R)}) translate(0 ${N(cy)})">${hs}</g>`;
  return wrap(s, defs, 'badr');
}

// ------------------------------------------------------------------ registry
export const CAST = {
  hamoud: { name: 'حمود', role: 'المظلوم اللي يسوّي كل شي', make: makeHamoud, expr: HAM_EXPR, tile: PAL.paper, ink: PAL.ink, build: 'HEAD: CAPSULE · TILE: PAPER',
    box: [-280, -720, 560, 750], face: [-170, -680, 340, 380] },
  azooz: { name: 'عزوز', role: 'ما سوّى شي… وعنده ملاحظات', make: makeAzooz, expr: AZ_EXPR, tile: PAL.char, ink: PAL.paper, build: 'HEAD: TENT · TILE: INK',
    box: [-280, -760, 560, 790], face: [-190, -740, 380, 420] },
  prof: { name: 'الدكتور', role: 'يمزح؟ ولا يهدد؟ محد يدري', make: makeProf, expr: PROF_EXPR, tile: PAL.char, ink: PAL.paper, build: 'HEAD: WIDE BOX · TILE: INK',
    box: [-300, -700, 600, 730], face: [-180, -670, 360, 400] },
  badr: { name: 'بدر', role: 'يذكّر الدكتور بالواجب', make: makeBadr, expr: BADR_EXPR, tile: PAL.lime, ink: PAL.ink, build: 'HEAD: CIRCLE · TILE: LIME',
    box: [-300, -720, 600, 750], face: [-180, -660, 360, 400] },
};
