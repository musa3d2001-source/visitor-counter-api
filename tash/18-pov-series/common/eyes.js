// POV series — cartoon EYES (the character). Pure SVG, every frame a pure function of the state you pass to set().
//
//   import { makeEyes, exprAt, makeBlinker, lookAt } from '../common/eyes.js';
//   const eyes = makeEyes({ size: 240 });            // size = eye height in px
//   root.appendChild(eyes.el); eyes.place(540, 760);  // pair centre (between the eyes) on the page
//   const keys = [{ t: 0, expr: 'neutral' }, { t: 1.2, expr: 'shock' }, { t: 1.8, expr: 'pain', dur: 0.08 }];
//   const blink = makeBlinker(7);
//   seek(t) => eyes.set({ expr: exprAt(t, keys), blink: blink(t), look: lookAt(t, [{ t: 0, x: 0, y: 0 }, { t: 1, x: -.8, y: .2 }]) });
//
// "L" = the eye on the LEFT of the screen, "R" = the eye on the RIGHT of the screen (not the character's left/right).
// No globals, no timers, no randomness except seeded rng: the same state always draws the same pixels.
import { clamp, lerp, E, rng } from '/_system/motion/kit.js';

const NS = 'http://www.w3.org/2000/svg';
const INK = '#0B0B0B', PAPER = '#F5F5E9';
let UID = 0; // instance counter (deterministic: creation order is deterministic)

// ------------------------------------------------------------------ expression presets
// Per-eye parameters (all numeric, so any two expressions can be cross-faded):
//   upper / lower       0..1  how far the upper lid comes down / the lower lid comes up (0 = out of the way)
//   upperTilt/lowerTilt       + = the lid's INNER end (toward the nose) is lower
//   upperCurve                + = the upper lid arches up in the middle (a natural lid)
//   lowerCurve                + = the lower lid pushes up in the middle (happy crescent «^»)
//   close               0..1  wink-style close (happy squeeze line)
//   squeeze             0..1  eyes squeezed shut as chevrons «> <» (pain)
//   pupil                     pupil size multiplier (shock .4, happy 1.06)
//   scale, sx, sy             eye size / extra stretch
//   red, spiral, x      0..1  red-eye pupil, dizzy spiral pupil, x_x pupil
//   lookX, lookY              bias added to the look vector
//   browY                     brow height in eye half-heights (− = up)
//   browAngle                 radians, + = INNER end down (angry), − = inner end up (sad/worried)
//   browArch                  + = arched up in the middle
//   browThick, browLen, browX thickness / length multipliers, x shift toward the nose
const DEF = {
  upper: 0, upperTilt: 0, upperCurve: 0.3, lower: 0, lowerTilt: 0, lowerCurve: 0, close: 0, squeeze: 0,
  pupil: 1, scale: 1, sx: 1, sy: 1, red: 0, spiral: 0, x: 0, lookX: 0, lookY: 0,
  browY: 0, browAngle: 0, browArch: 0.18, browThick: 1, browLen: 1, browX: 0,
};
const KEYS = Object.keys(DEF);

/** The expression library. pop = squash(+)/stretch(−) impulse played when the expression is entered via exprAt. */
export const EXPRESSIONS = {
  neutral: { all: {}, pop: 0.07 },
  happy: { all: { lower: 0.3, lowerCurve: 0.34, pupil: 1.06, lookY: -0.12, browY: -0.12, browArch: 0.4, browAngle: -0.1 }, pop: 0.12 },
  cool: {   // proud / cool: half lids, one brow up (screen-left brow; use flip:true for the other side)
    all: { upper: 0.46, upperCurve: 0.04, upperTilt: -0.06, pupil: 0.96 },
    L: { browY: -0.34, browArch: 0.45, browAngle: -0.2 },
    R: { browY: 0.06, browArch: 0.04, browAngle: 0.12 }, pop: 0.08,
  },
  shock: { all: { scale: 1.14, sy: 1.06, pupil: 0.4, browY: -0.52, browArch: 0.55, browAngle: -0.16, browThick: 0.92 }, pop: -0.26 },
  pain: {   // squint-pain: eyes squeezed shut «> <», brows pressed down and knitted
    all: { squeeze: 1, browY: 0.2, browAngle: 0.46, browArch: -0.04, browThick: 1.1, sx: 1.04 }, pop: 0.24,
  },
  squint: { // strain / suspicion: narrow slits, lids pressed, brows down
    all: { upper: 0.56, upperTilt: 0.32, upperCurve: 0, lower: 0.4, lowerCurve: -0.12, lowerTilt: 0.1, pupil: 0.92,
      browY: 0.16, browAngle: 0.5, browArch: -0.05, browThick: 1.1, sx: 1.04 }, pop: 0.18,
  },
  dizzy: {
    all: { upper: 0.1, lower: 0.06, spiral: 1 },
    L: { browY: -0.2, browAngle: -0.28, browArch: 0.32 },
    R: { browY: 0.04, browAngle: 0.22, browArch: 0.08 }, pop: 0.12,
  },
  red: { all: { scale: 1.05, pupil: 1.16, red: 1, browY: -0.34, browArch: 0.5, browAngle: -0.1 }, pop: -0.14 },
  faint: { all: { upper: 0.1, lower: 0.02, x: 1, scale: 0.96, browY: 0.14, browAngle: -0.36, browArch: 0.1 }, pop: 0.16 },
  sleepy: { all: { upper: 0.58, upperCurve: 0.08, upperTilt: -0.08, pupil: 0.96, lookY: 0.25, browY: 0.1, browAngle: -0.12, browArch: 0.06 }, pop: 0.04 },
  wink: {   // screen-left eye closes (use flip:true to wink the other eye)
    all: { lower: 0.3, lowerCurve: 0.45, pupil: 1.05, browArch: 0.4 },
    L: { close: 1, browY: 0.04, browAngle: 0.1 },
    R: { browY: -0.22, browAngle: -0.12 }, pop: 0.1,
  },
  sad: { all: { upper: 0.22, upperTilt: -0.3, upperCurve: 0.1, lower: 0.08, pupil: 1.14, lookY: 0.15, browY: -0.1, browAngle: -0.48, browArch: 0.15 }, pop: 0.06 },
  meh: { all: { upper: 0.5, upperCurve: 0, pupil: 0.84, browY: 0.06, browAngle: 0.02, browArch: 0 }, pop: 0.05 },
  angry: { all: { upper: 0.3, upperTilt: 0.48, upperCurve: 0, lower: 0.14, pupil: 0.9, browY: 0.18, browAngle: 0.55, browArch: -0.06, browThick: 1.12 }, pop: 0.14 },
};
export const EXPRESSION_NAMES = Object.keys(EXPRESSIONS);

/** Pose object for an expression name (or a pose passed through). flip swaps L/R (the asymmetric ones: cool, dizzy, wink). */
export function pose(expr = 'neutral', { flip = false } = {}) {
  if (expr && typeof expr === 'object') return flip ? flipPose(expr) : expr;
  const p = EXPRESSIONS[expr];
  if (!p) throw new Error(`eyes: unknown expression "${expr}" (have: ${EXPRESSION_NAMES.join(', ')})`);
  const L = { ...DEF, ...p.all, ...(p.L || {}) }, R = { ...DEF, ...p.all, ...(p.R || {}) };
  const out = { L, R, pop: p.pop ?? 0.08, squash: 0, name: expr };
  return flip ? flipPose(out) : out;
}
export function flipPose(p) { return { ...p, L: p.R, R: p.L }; }

/** Linear blend of two poses (k may overshoot 0..1 — that is the point: eased with outBack it overshoots). */
export function blendPose(a, b, k) {
  const mix = (x, y) => { const o = {}; for (const key of KEYS) o[key] = lerp(x[key], y[key], k); return o; };
  return { L: mix(a.L, b.L), R: mix(a.R, b.R), pop: b.pop, squash: lerp(a.squash || 0, b.squash || 0, k), name: k < 0.5 ? a.name : b.name };
}

/**
 * Expression timeline → pose at time t, with eased crossfades (outBack overshoot) and a squash/stretch "boing" on every change.
 * keys: [{ t, expr, dur?, pop?, flip? }] sorted by t. dur = crossfade seconds (default 0.12), pop overrides the preset impulse.
 * Returns a pose: pass it as set({ expr: pose }).
 */
export function exprAt(t, keys, { dur = 0.12, back = 1.6 } = {}) {
  if (!keys || !keys.length) return pose('neutral');
  const ease = x => (x <= 0 ? 0 : x >= 1 ? 1 : E.outBack(x, back));
  let from = pose(keys[0].expr, keys[0]), to = from, t0 = -Infinity, d = 1;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; if (t < k.t) break;
    from = blendPose(from, to, ease((k.t - t0) / d));
    to = pose(k.expr, k); t0 = k.t; d = k.dur ?? dur;
  }
  const p = blendPose(from, to, ease((t - t0) / d));
  p.squash = squashAt(t, keys);
  return p;
}

/** Impulse gain: peak squash ≈ pop × 0.75 (shock: −0.26 → ≈ 20 % stretch at ~60 ms, rebound by ~0.2 s). */
export const SQUASH_GAIN = 1.3;

/** Sum of the squash/stretch impulses of all keys up to t (+ = squash: wider & shorter, − = stretch). */
export function squashAt(t, keys) {
  let s = 0;
  keys.forEach((k, i) => {
    if (i === 0 && !(k.pop && k.t > 0)) return;
    const amp = k.pop ?? (EXPRESSIONS[k.expr]?.pop ?? 0.08), dt = t - k.t;
    if (dt >= 0 && dt < 0.8) s += amp * SQUASH_GAIN * Math.sin(2 * Math.PI * dt / 0.34) * Math.exp(-dt / 0.13);
  });
  return s;
}

/** One blink: 0 → 1 (closed) → 0. Close fast (55 ms), hold 30 ms, open slower (115 ms). dt = seconds since the blink started. */
export function blinkShape(dt, { close = 0.055, hold = 0.03, open = 0.115 } = {}) {
  if (dt < 0) return 0;
  if (dt < close) return E.inQuad(dt / close);
  if (dt < close + hold) return 1;
  if (dt < close + hold + open) return 1 - E.outQuad((dt - close - hold) / open);
  return 0;
}
/** Blink value at t for explicit blink start times. */
export function blinkAt(t, times, opts) { let b = 0; for (const s of times) b = Math.max(b, blinkShape(t - s, opts)); return b; }
/** Idle-blink generator from a seed: returns fn(t) → 0..1. Blinks every min..max s, sometimes a double blink. */
export function makeBlinker(seed = 1, { start = 0.6, end = 120, min = 2.2, max = 4.4, double = 0.22, skip = [] } = {}) {
  const r = rng(seed * 7919 + 13), times = [];
  for (let s = start + r() * 0.8; s < end; s += min + r() * (max - min)) {
    if (!skip.some(([a, b]) => s > a - 0.25 && s < b)) { times.push(s); if (r() < double) times.push(s + 0.24); }
  }
  const fn = t => blinkAt(t, times);
  fn.times = times;
  return fn;
}

/** Look-at timeline with quick saccades: keys [{t, x, y, dur?}] → {x, y} (−1..1). Default saccade 0.09 s, outExpo. */
export function lookAt(t, keys, { dur = 0.09 } = {}) {
  if (!keys || !keys.length) return { x: 0, y: 0 };
  let x = keys[0].x ?? 0, y = keys[0].y ?? 0;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]; if (t < k.t) break;
    const e = E.outExpo(clamp((t - k.t) / (k.dur ?? dur)));
    // start value = where the previous saccade had reached at k.t (keys are usually ≥ dur apart, so ≈ previous target)
    x = lerp(x, k.x ?? 0, e); y = lerp(y, k.y ?? 0, e);
  }
  return { x, y };
}

// ------------------------------------------------------------------ geometry helpers
const f1 = v => (Math.round(v * 10) / 10).toString();
function el(tag, attrs = {}, parent = null) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function setA(e, k, v) { if (e.getAttribute(k) !== v) e.setAttribute(k, v); }
const SPIRAL = (() => { // unit Archimedean spiral (radius 1), 3.1 turns
  const pts = [], TH = 3.1 * 2 * Math.PI;
  for (let th = 0; th <= TH; th += 0.16) { const r = 0.08 + 0.92 * th / TH; pts.push(`${(r * Math.cos(th)).toFixed(3)},${(r * Math.sin(th)).toFixed(3)}`); }
  return 'M' + pts.join(' L');
})();
const DROP = 'M0,-2.15 C0.32,-1.45 1,-0.8 1,0 A1,1 0 0 1 -1,0 C-1,-0.8 -0.32,-1.45 0,-2.15 Z';

/**
 * makeEyes(opts) → { el, g, set(state), place(x, y), geom }
 * opts: size (eye height px, default 240), gap (px between the eyes, default .1·size), outline (px, default .036·size),
 *       white (default Paper #F5F5E9), ink (#0B0B0B), tearSide ('R'|'L'), browThick (px, default .155·size),
 *       tearColor (default a pale cartoon blue), onDark (true on dark backgrounds: brows / shut line / chevrons in Paper),
 *       line (explicit colour for those strokes)
 * state (all optional): expr (name | pose from exprAt), blink 0..1, wink (number = screen-left eye, or {l, r}),
 *       look {x, y} −1..1, cross (+ = pupils converge), brow {l, r} (y offsets, − = up; or {y, a} with a = extra angle),
 *       squash (+ squash / − stretch), tear 0..1 (0–.3 wells up, .3–1 falls), spin (deg, dizzy spiral rotation),
 *       pupil (multiplier), red (0..1 override), scale, tilt (deg), x, y (translate of g, for use inside your own SVG)
 */
export function makeEyes(opts = {}) {
  const o = { size: 240, white: PAPER, ink: INK, tearSide: 'R', tearColor: '#BFE3F0', ...opts };
  const H = o.size, B0 = H / 2, A0 = B0 * 0.8;
  const gap = o.gap ?? H * 0.1, OUT = o.outline ?? H * 0.036, BT = o.browThick ?? H * 0.155;
  const LINE = o.line ?? (o.onDark ? PAPER : o.ink);   // brows, shut-eye line, «> <» chevrons (must read on the background)
  const id = `pov-eyes-${++UID}`;
  const hw = Math.ceil(A0 * 2.7 + gap / 2 + OUT * 2), top = Math.ceil(B0 * 2.75), bot = Math.ceil(B0 * 3.2);

  const svg = el('svg', { viewBox: `${-hw} ${-top} ${2 * hw} ${top + bot}`, width: 2 * hw, height: top + bot, overflow: 'visible' });
  svg.style.cssText = `position:absolute;left:0;top:0;overflow:visible;width:${2 * hw}px;height:${top + bot}px`;
  const g = el('g', {}, svg);
  const defs = el('defs', {}, g);
  const eyes = [0, 1].map(i => {
    const cid = `${id}-clip${i}`, gid = `${id}-shade${i}`, rid = `${id}-red${i}`;
    const clip = el('clipPath', { id: cid }, defs); const clipP = el('path', {}, clip);
    const shade = el('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0 }, defs);
    el('stop', { offset: '0', 'stop-color': mixHex(o.white, '#8E9088', 0.32) }, shade);
    el('stop', { offset: '1', 'stop-color': o.white }, shade);
    const red = el('radialGradient', { id: rid, cx: '0.5', cy: '0.52', r: '0.5' }, defs);
    [['0', '#FF8A5C'], ['0.38', '#F0432A'], ['0.78', '#C2141C'], ['1', '#7A0A10']].forEach(([of, c]) => el('stop', { offset: of, 'stop-color': c }, red));
    const grp = el('g', {}, g);
    const white = el('path', { fill: `url(#${gid})` }, grp);
    const inner = el('g', { 'clip-path': `url(#${cid})` }, grp);
    const pupil = el('ellipse', { fill: o.ink }, inner);
    const redE = el('ellipse', { fill: `url(#${rid})` }, inner);
    const spiral = el('path', { d: SPIRAL, fill: 'none', stroke: o.ink, 'stroke-width': f1(OUT * 1.25), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke' }, inner);
    const xx = el('path', { d: 'M-1,-1 L1,1 M1,-1 L-1,1', fill: 'none', stroke: o.ink, 'stroke-width': f1(OUT * 1.9), 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }, inner);
    const spec = el('circle', { fill: o.white }, inner);
    const outline = el('path', { fill: 'none', stroke: o.ink, 'stroke-width': f1(OUT), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, grp);
    const lash = el('path', { fill: 'none', stroke: o.ink, 'stroke-width': f1(OUT * 1.9), 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, grp);
    const chev = el('path', { fill: 'none', stroke: LINE, 'stroke-width': f1(OUT * 2.1), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, grp);
    const brow = el('path', { fill: LINE }, grp);
    const tear = el('path', { d: DROP, fill: o.tearColor, stroke: o.ink, 'stroke-width': f1(OUT * 0.75), 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }, grp);
    return { clipP, shade, white, pupil, redE, spiral, xx, spec, outline, lash, chev, brow, tear, grp };
  });

  const N = 64, EXP = 2.25;
  const US = Array.from({ length: N }, (_, j) => -Math.cos(Math.PI * j / (N - 1)));

  function drawEye(i, P, s, squash) {
    const V = eyes[i], inner = i === 0 ? 1 : -1, side = i === 0 ? 'l' : 'r';
    const sc = P.scale * (s.scale ?? 1);
    const sx = P.sx * (1 + squash * 0.55), sy = P.sy * (1 - squash);
    const A = A0 * sc * sx, B = B0 * sc * sy;
    const cx = -inner * (A + gap / 2), cy = 0;
    // closing: blink (relaxed line) and wink/close (happy squeeze line)
    const wv = typeof s.wink === 'number' ? (side === 'l' ? s.wink : 0) : (s.wink?.[side] ?? 0);
    const sq = clamp(P.squeeze), winkK = clamp(P.close + wv), blinkK = Math.max(clamp(s.blink ?? 0), clamp(sq * 1.7)), kc = Math.max(winkK, blinkK);
    const wW = kc > 0 ? winkK / kc : 0;
    const tops = new Array(N), bots = new Array(N), lashOn = new Array(N);
    let tearY = 0, tearX = 0, bestD = 9;
    const tearU = -0.3 * inner;
    for (let j = 0; j < N; j++) {
      const u = US[j], x = cx + u * A, au = Math.abs(u);
      const e = Math.pow(Math.max(0, 1 - Math.pow(au, EXP)), 1 / EXP);
      const eT = cy - B * e, eB = cy + B * e * 0.98;
      const sIn = u * inner, w = 1 - u * u;
      const upY = cy + B * (-1.08 + 2 * P.upper) + P.upperTilt * B * sIn - P.upperCurve * B * w;
      const loY = cy + B * (1.08 - 2 * P.lower) + P.lowerTilt * B * sIn - P.lowerCurve * B * w;
      const c0 = cy + B * 0.3 * w, cW = cy - B * 0.3 * w; // closed lines meet the eye corners: relaxed «‿», happy «︵»
      const c = Math.min(Math.max(lerp(c0, cW, wW), upY), loY);
      const up = lerp(upY, c, kc), lo = lerp(loY, c, Math.pow(kc, 2.2));   // the upper lid does the travelling
      let tp = Math.max(eT, up), bt = Math.min(eB, lo);
      if (tp > bt) { const m = clamp((up + lo) / 2, eT, eB); tp = bt = m; }
      tops[j] = [x, tp]; bots[j] = [x, bt]; lashOn[j] = up > eT + 0.6 && (tp < bt - 0.3 || kc > 0.5);
      const du = Math.abs(u - tearU); if (du < bestD) { bestD = du; tearX = x; tearY = bt; }
    }
    // outline from the OPEN columns only (collapsed corner columns would spike); fully shut → the closing line itself
    const open = []; for (let j = 0; j < N; j++) if (bots[j][1] - tops[j][1] > 0.25) open.push(j);
    const shut = open.length < 2;
    const T_ = shut ? tops : open.map(j => tops[j]), B_ = shut ? bots : open.map(j => bots[j]);
    const pts = a => a.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L');
    const d = 'M' + pts(T_) + ' L' + pts(B_.slice().reverse()) + ' Z';
    setA(V.white, 'd', d); setA(V.clipP, 'd', d); setA(V.outline, 'd', d);
    setA(V.shade, 'y1', f1(cy - B)); setA(V.shade, 'y2', f1(cy - B * 0.35));
    // lash line: where the upper lid cuts the eye (thicker); the whole line when shut
    let best = null, run = null;
    if (shut) best = [0, N - 1];
    else {
      for (const j of open) {
        if (lashOn[j]) { if (run && j === run[1] + 1) run[1] = j; else { if (run && (!best || run[1] - run[0] > best[1] - best[0])) best = run; run = [j, j]; } }
      }
      if (run && (!best || run[1] - run[0] > best[1] - best[0])) best = run;
    }
    setA(V.lash, 'd', best && best[1] > best[0] ? 'M' + pts(tops.slice(best[0], best[1] + 1)) : '');
    setA(V.lash, 'stroke', shut ? LINE : o.ink);

    // squeeze «> <»: past the half-way point the closed eye is replaced by a chevron that folds open
    const sqOn = sq >= 0.5, q = E.outBack(clamp((sq - 0.5) / 0.5), 2.2);
    for (const e of [V.white, V.outline, V.lash]) e.style.display = sqOn ? 'none' : '';
    if (sqOn) {
      const tip = [cx + inner * 0.46 * A, cy + 0.04 * B], ox = cx - inner * 0.52 * A;
      setA(V.chev, 'd', `M${f1(ox)},${f1(cy - 0.5 * B * q)} L${f1(tip[0])},${f1(tip[1])} L${f1(ox)},${f1(cy + 0.5 * B * q)}`);
      V.chev.style.display = '';
    } else V.chev.style.display = 'none';

    // pupil (+ red-eye overlay, spiral, x_x, specular dot), clipped to the visible eye
    const lookIn = s.look || { x: 0, y: 0 };
    let lx = (lookIn.x ?? 0) + P.lookX + (s.cross ?? 0) * inner * 0.5, ly = (lookIn.y ?? 0) + P.lookY;
    const ln = Math.hypot(lx, ly); if (ln > 1) { lx /= ln; ly /= ln; }
    const pm = s.pupil ?? 1;
    const prBase = A0 * 0.47 * sc * Math.sqrt(Math.max(0.2, sx * sy)) * Math.max(0, P.pupil) * pm;
    const vis = (1 - clamp(P.spiral)) * (1 - clamp(P.x));
    const pr = prBase * vis;
    const px = cx + lx * Math.max(0, A - pr * 1.02 - OUT * 0.3), py = cy + ly * Math.max(0, B - pr * 1.02 - OUT * 0.3);   // pupil kisses the rim at full look
    const rx = pr * (1 - 0.1 * Math.abs(lx)), ry = pr;
    for (const e of [V.pupil, V.redE]) { setA(e, 'cx', f1(px)); setA(e, 'cy', f1(py)); setA(e, 'rx', f1(Math.max(0, rx))); setA(e, 'ry', f1(Math.max(0, ry))); }
    const red = clamp(s.red ?? P.red);
    setA(V.redE, 'opacity', red.toFixed(3)); V.redE.style.display = red > 0.001 ? '' : 'none';
    const sr = pr > 3 ? Math.max(2.2, pr * 0.25) : 0;
    setA(V.spec, 'cx', f1(px - pr * 0.33)); setA(V.spec, 'cy', f1(py - pr * 0.37)); setA(V.spec, 'r', f1(sr));
    const spv = clamp(P.spiral);
    if (spv > 0.01) {
      const R = Math.min(A, B) * 0.7 * spv, sp = (s.spin ?? 0) * (i === 0 ? 1 : 1);
      setA(V.spiral, 'transform', `translate(${f1(cx + lx * A * 0.25)} ${f1(cy + ly * B * 0.25)}) rotate(${(sp % 360).toFixed(1)}) scale(${R.toFixed(2)})`);
      V.spiral.style.display = '';
    } else V.spiral.style.display = 'none';
    const xv = clamp(P.x);
    if (xv > 0.01) {
      const R = Math.min(A, B) * 0.4 * xv;
      setA(V.xx, 'transform', `translate(${f1(cx + lx * A * 0.2)} ${f1(cy + ly * B * 0.2)}) scale(${R.toFixed(2)})`);
      V.xx.style.display = '';
    } else V.xx.style.display = 'none';

    // brow: tapered thick stroke (inner end thicker), quadratic centre line, round ends
    const bo = s.brow?.[side];
    const boY = typeof bo === 'number' ? bo : (bo?.y ?? 0), boA = typeof bo === 'object' && bo ? (bo.a ?? 0) : 0;
    const th = P.browAngle + boA, h = A0 * 0.8 * P.browLen * sc * Math.min(1, sx);   // brows narrow with a stretch so they never meet
    const bcx = cx + inner * P.browX * A0, bcy = cy - B - B0 * 0.44 * sc + (P.browY + boY) * B0;
    const vx = inner * h * Math.cos(th), vy = h * Math.sin(th);
    const pin = [bcx + vx, bcy + vy], pout = [bcx - vx, bcy - vy];
    const nx = inner * Math.sin(th), ny = -Math.cos(th);
    const arch = P.browArch * h * 0.6 * 2;
    const ctl = [bcx + nx * arch, bcy + ny * arch];
    const bt = BT * P.browThick * sc;
    const M = 14, Lp = [], Rp = [];
    const Pq = s_ => [(1 - s_) ** 2 * pin[0] + 2 * s_ * (1 - s_) * ctl[0] + s_ * s_ * pout[0], (1 - s_) ** 2 * pin[1] + 2 * s_ * (1 - s_) * ctl[1] + s_ * s_ * pout[1]];
    const Tq = s_ => { const tx = 2 * (1 - s_) * (ctl[0] - pin[0]) + 2 * s_ * (pout[0] - ctl[0]), ty = 2 * (1 - s_) * (ctl[1] - pin[1]) + 2 * s_ * (pout[1] - ctl[1]); const l = Math.hypot(tx, ty) || 1; return [tx / l, ty / l]; };
    const W_ = s_ => bt * lerp(1.0, 0.6, s_) * (0.9 + 0.2 * Math.sin(Math.PI * s_));
    for (let k = 0; k <= M; k++) {
      const s_ = k / M, p = Pq(s_), t_ = Tq(s_), n = [-t_[1], t_[0]], w = W_(s_) / 2;
      Lp.push([p[0] + n[0] * w, p[1] + n[1] * w]); Rp.push([p[0] - n[0] * w, p[1] - n[1] * w]);
    }
    const cap = (s_, dirSign) => { // semicircle around an end
      const p = Pq(s_), t_ = Tq(s_), n = [-t_[1], t_[0]], r = W_(s_) / 2, pts = [];
      for (let k = 1; k < 8; k++) {
        const a = Math.PI * k / 8, c = Math.cos(a), sn = Math.sin(a);
        pts.push([p[0] + dirSign * (n[0] * c + t_[0] * sn) * r, p[1] + dirSign * (n[1] * c + t_[1] * sn) * r]);
      }
      return pts;
    };
    const ring = [...Lp, ...cap(1, 1), ...Rp.slice().reverse(), ...cap(0, -1)];
    setA(V.brow, 'd', 'M' + ring.map(p => f1(p[0]) + ',' + f1(p[1])).join(' L') + ' Z');

    // tear (one side): wells up on the lower lid, then drops with gravity, stretching
    const tv = side === o.tearSide.toLowerCase() ? clamp(s.tear ?? 0) : 0;
    if (tv > 0.001) {
      const kIn = clamp(tv / 0.3), kF = clamp((tv - 0.3) / 0.7);
      const rT = A0 * 0.2 * sc * (kIn < 1 ? E.outBack(kIn, 2) : 1);
      const ty = tearY + rT * 0.6 + kF * kF * B0 * 2.1, tx = tearX - inner * kF * A0 * 0.12;
      setA(V.tear, 'transform', `translate(${f1(tx)} ${f1(ty)}) scale(${(rT * (1 - 0.14 * kF)).toFixed(2)} ${(rT * (1 + 0.32 * kF)).toFixed(2)})`);
      setA(V.tear, 'opacity', (1 - clamp((kF - 0.82) / 0.18)).toFixed(3));
      V.tear.style.display = '';
    } else V.tear.style.display = 'none';
  }

  const geom = { size: H, eyeW: A0 * 2, eyeH: B0 * 2, gap, outline: OUT, hw, top, bot,
    centers: [{ x: -(A0 + gap / 2), y: 0 }, { x: A0 + gap / 2, y: 0 }] };
  let placed = { x: 0, y: 0 };

  function set(s = {}) {
    const p = typeof s.expr === 'object' && s.expr ? s.expr : pose(s.expr || 'neutral');
    const squash = (p.squash || 0) + (s.squash || 0);
    drawEye(0, p.L, s, squash); drawEye(1, p.R, s, squash);
    const tr = [];
    if (s.x || s.y) tr.push(`translate(${f1(s.x || 0)} ${f1(s.y || 0)})`);
    if (s.tilt) tr.push(`rotate(${s.tilt.toFixed(2)})`);
    setA(g, 'transform', tr.join(' '));
  }
  /** Put the standalone <svg> so that the pair centre (between the eyes, at eye-centre height) sits at page (x, y). */
  function place(x, y) { placed = { x, y }; svg.style.left = (x - hw).toFixed(1) + 'px'; svg.style.top = (y - top).toFixed(1) + 'px'; }
  /** Look vector toward a page point from the placed pair centre; range = px distance that maps to a full look (1). */
  function lookToward(px, py, range = 600) { let x = (px - placed.x) / range, y = (py - placed.y) / range; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y }; }
  set({});
  return { el: svg, g, set, place, lookToward, geom };
}

function mixHex(a, b, k) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join('');
}
