// شعبة 404 (Section 404) — "flat-bold" character kit.
//
// Every character is a pure function that returns SVG markup (a <g>), so a frame-rendered episode can rebuild it per frame:
//   makeHamoud(expr, opts)   makeAzooz(expr, opts)   makeDoctor(expr, opts)   makeBadr(expr, opts)
//
//   expr  a preset name ('neutral', 'exhausted', 'dead', 'twitch', ...) or an object deep-merged over the character's
//         neutral face, e.g. { base: 'exhausted', look: { dx: -.6 } }.  Fields (all numeric ones are tweenable):
//           brow  { dy, dx, rot, arch, len }       rot > 0 lifts the INNER end (worried), < 0 drops it (cross)
//           eye   { top, bot, tilt, btilt, sx, sy, closed }   lid coverage 0..1; tilt > 0 drops the inner lid corner
//           look  { dx, dy, size, hl, sparkle, screen }       pupil direction -1..1, pupil size multiplier
//           mouth { shape, w, open, curve, cl, cr, dx, dy, teeth, dimple }
//                 shape: line | wobble | open | grin | o | sip     (curve > 0 = smile sag, cl/cr = corner y offsets)
//           fx    { bags, blush, sweat, twitch: 'l'|'r', glow, night, glint: 'l'|'r' }   (glow/night: laptop light, dark room)
//           tilt  head tilt in degrees
//         brow / eye / look accept per-side overrides: { brow: { rot: 6, r: { dy: -14 } } }  (l / r = screen left / right)
//   opts  { x, y, s, line, pose, flip, lean, cls }
//           x, y   where the character's waist centre goes;  s  scale;  line  outline width in character units (8)
//           pose   per character ('down' | 'laptop' | 'cup' | 'sip' | 'talk' | 'point' | 'raise' | 'clasp')
//           عزوز also takes cup: false (no cup in 'talk' / 'point' / 'cup'), pointRot (deg, default 50 = up-right),
//           talkRot, cupTip.
//
// Character units: origin = waist centre, up = negative y.  Bust ≈ 780 units tall, head ≈ 400 units (big-head style).
// Parts carry classes (head, eye-l, pupil-r, lid-l, brow-r, mouth, arm-r, prop-cup, ...) for later DOM tweaks;
// exprOf(who, expr) resolves a preset; mixExpr(a, b, k) blends two resolved expressions (brow raises, mouth flaps,
// twitches); blink(ex, k) closes the lids.  e.g. makeHamoud(blink(mixExpr(exprOf('hamoud','neutral'), exprOf('hamoud','dead'), k), b))

export const PAL = {
  ink: '#0B0B0B', paper: '#F5F5E9', lime: '#C6FF00', smoke: '#8E9088',
  white: '#FFFDF6', mouth: '#5E1F25', tongue: '#E07A6E', glow: '#CDEBFF', blush: '#E8806B',
};
const INK = PAL.ink;

// ---------------------------------------------------------------- utils
let UID = 0;
const uid = p => `fb-${p}-${++UID}`;
const n = v => Math.round(v * 10) / 10;          // coordinates
const n3 = v => Math.round(v * 1000) / 1000;     // scales and opacities (0.1 steps would snap 0.56 → 0.6 and band fades)
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const isNum = v => typeof v === 'number';

export function merge(a, b) {
  if (b === undefined) return a;
  if (!isObj(a) || !isObj(b)) return b;
  const o = { ...a };
  for (const k in b) o[k] = merge(a[k], b[k]);
  return o;
}

/** Blend two resolved expressions.  Numbers lerp; a number missing on one side counts as 0 (so fx such as sweat, glow,
 *  blush fade in/out); per-side l / r values are expanded against the shared ones and tweened side by side; strings and
 *  booleans (mouth shape, fx.twitch, fx.glint, look.hl …) switch at k = .5. */
export function mixExpr(a, b, k) {
  if ((isNum(a) || isNum(b)) && (isNum(a) || a === undefined) && (isNum(b) || b === undefined)) {
    const x = a ?? 0, y = b ?? 0;
    return x + (y - x) * k;
  }
  if ((isObj(a) || a === undefined) && (isObj(b) || b === undefined) && (isObj(a) || isObj(b))) {
    const A = a || {}, B = b || {};
    if ('l' in A || 'r' in A || 'l' in B || 'r' in B) {
      const { l: _al, r: _ar, ...sa } = A, { l: _bl, r: _br, ...sb } = B;
      return { ...mixExpr(sa, sb, k), l: mixExpr(sideOf(A, 'l'), sideOf(B, 'l'), k), r: mixExpr(sideOf(A, 'r'), sideOf(B, 'r'), k) };
    }
    const o = {};
    for (const key of new Set([...Object.keys(A), ...Object.keys(B)])) o[key] = mixExpr(A[key], B[key], k);
    return o;
  }
  return k < 0.5 ? a : b;
}

/** Close the eyes of a resolved expression by k (0 open … 1 shut) — blinks, slow-blinks, the dead-inside close. */
export function blink(ex, k) {
  const e = ex.eye, out = { ...ex, eye: { ...e } };
  for (const s of ['l', 'r']) {
    const t = e[s]?.top ?? e.top, b = e[s]?.bot ?? e.bot;
    out.eye[s] = { ...(e[s] || {}), top: t + (1 - b - t) * clamp(k) };
  }
  return out;
}

const sideOf = (o, s) => { const { l, r, ...rest } = o || {}; return { ...rest, ...((s === 'l' ? l : r) || {}) }; };

const BASE = {
  brow: { dy: 0, dx: 0, rot: 0, arch: 7, len: 1 },
  eye: { top: 0.1, bot: 0, tilt: 0, btilt: 0, sx: 1, sy: 1, closed: 'down' },
  look: { dx: 0, dy: 0, size: 1, hl: true, sparkle: false, screen: false },
  mouth: { shape: 'line', w: 62, open: 0, curve: 5, cl: 0, cr: 0, dx: 0, dy: 0, teeth: false, dimple: '' },
  fx: {},
  tilt: 0,
};

const SIDED = ['brow', 'eye', 'look'];
/** Lay expression e over an already-resolved one.  A shared field that e sets (brow.rot, eye.top …) also clears the
 *  per-side value the layer below had for that field, so neutral's lopsided l / r brows can't override a preset's
 *  "both brows up".  e's own l / r still win over its own shared values. */
function layer(under, e) {
  const u = { ...under };
  for (const p of SIDED) {
    if (!isObj(e[p]) || !isObj(u[p]) || !(isObj(u[p].l) || isObj(u[p].r))) continue;
    const shared = Object.keys(e[p]).filter(f => f !== 'l' && f !== 'r');
    if (!shared.length) continue;
    const up = { ...u[p] };
    for (const s of ['l', 'r']) {
      if (!isObj(up[s])) continue;
      up[s] = { ...up[s] };
      for (const f of shared) delete up[s][f];
    }
    u[p] = up;
  }
  return merge(u, e);
}

function resolve(table, expr) {
  const e = typeof expr === 'string' ? (table[expr] || table.neutral) : expr || {};
  const { base, ...rest } = e;
  return layer(base ? resolve(table, base) : layer(BASE, table.neutral), rest);
}

// ---------------------------------------------------------------- drawing primitives
const shape = (d, fill, L, attrs = '') =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${n(L)}" stroke-linejoin="round" stroke-linecap="round"${attrs}/>`;
const stroke = (d, w, col = INK, attrs = '') =>
  `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${attrs}/>`;
/** An outlined tube along a path (arms, straps, straws): ink stroke underneath, colour stroke on top. */
export const tube = (d, w, col, L, cls = '') => `<g${cls ? ` class="${cls}"` : ''}>${stroke(d, w + 2 * L)}${stroke(d, w, col)}</g>`;
const ell = (cx, cy, rx, ry, fill, L = 0, attrs = '') =>
  `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${L ? ` stroke="${INK}" stroke-width="${n(L)}"` : ''}${attrs}/>`;

/** Rounded-rectangle-ish head with independent top / bottom corner radii (cubic corners). */
export function boxPath(w, h, rt, rb) {
  const x = w / 2, y = h / 2, k = 0.45;
  return `M ${-x + rt} ${-y} L ${x - rt} ${-y} C ${x - rt * k} ${-y} ${x} ${-y + rt * k} ${x} ${-y + rt} ` +
    `L ${x} ${y - rb} C ${x} ${y - rb * k} ${x - rb * k} ${y} ${x - rb} ${y} L ${-x + rb} ${y} ` +
    `C ${-x + rb * k} ${y} ${-x} ${y - rb * k} ${-x} ${y - rb} L ${-x} ${-y + rt} C ${-x} ${-y + rt * k} ${-x + rt * k} ${-y} ${-x + rt} ${-y} Z`;
}

/** Torso: rounded shoulders at y = sy (half-width sw), flaring/narrowing to half-width ww at y = by. */
export const torsoPath = (sw, ww, sy, r, by = 90) =>
  `M ${-sw} ${sy + r} C ${-sw} ${sy + r * 0.35} ${-sw + r * 0.35} ${sy} ${-sw + r} ${sy} L ${sw - r} ${sy} ` +
  `C ${sw - r * 0.35} ${sy} ${sw} ${sy + r * 0.35} ${sw} ${sy + r} L ${ww} ${by} L ${-ww} ${by} Z`;

// ---------------------------------------------------------------- hands & props
/** Hand at the wrist point (x, y), fingers pointing along rot (0 = up). kind: open | fist | point | grip */
export function hand(x, y, rot, kind, skin, L, s = 1, cls = 'hand') {
  const lw = L / s;
  let d = '';
  if (kind === 'open') {
    d = shape('M -22 -14 Q -46 -22 -56 -46 Q -60 -60 -48 -62 Q -38 -60 -30 -46 L -24 -36', skin, lw) +
      shape('M -24 6 L -28 -46 L -28 -70 Q -28 -82 -20.5 -82 Q -13 -82 -13 -72 L -13 -84 Q -13 -96 -5 -96 Q 3 -96 3 -86 ' +
        'L 3 -88 Q 3 -100 11 -100 Q 19 -100 19 -88 L 19 -78 Q 19 -88 25 -88 Q 31 -88 31 -78 L 30 -44 L 25 6 Z', skin, lw) +
      stroke('M -13 -72 L -13 -54 M 3 -86 L 3 -58 M 19 -78 L 19 -56', lw * 0.62);
  } else if (kind === 'point') {
    // index finger straight out along the -x edge (longer than the fist is tall, so it never reads as a thumbs-up),
    // the other three fingers curled (knuckle creases), the thumb folded across them.  Rotate 40–60° to aim it.
    d = shape('M -30 -44 L -28.5 -124 Q -28 -138 -17 -138 Q -6 -138 -5.5 -124 L -4 -44 Z', skin, lw) +
      stroke('M -23.5 -124 Q -17 -129 -10.5 -124', lw * 0.5) +
      shape('M -28 6 L -31 -40 Q -31 -66 -8 -66 L 12 -66 Q 33 -66 33 -42 L 29 6 Z', skin, lw) +
      stroke('M 8 -65 L 8 -40 M 21 -63 L 21 -38', lw * 0.55) +
      shape('M -31 -6 Q -18 -32 10 -36 Q 25 -38 26 -27 Q 27 -17 14 -16 Q -6 -14 -22 6 Z', skin, lw);
  } else if (kind === 'grip') {
    d = shape('M -30 6 L -32 -44 Q -32 -64 -12 -64 L 14 -64 Q 32 -64 32 -44 L 30 6 Z', skin, lw) +
      stroke('M -31 -44 L 31 -44 M -31 -24 L 31 -24 M -30 -4 L 30 -4', lw * 0.62);
  } else { // fist
    d = shape('M -28 6 L -30 -40 Q -30 -62 -8 -62 L 10 -62 Q 30 -62 30 -40 L 28 6 Z', skin, lw) +
      stroke('M -10 -62 L -10 -46 M 10 -62 L 10 -46', lw * 0.65);
  }
  return `<g class="${cls}" transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n3(s)})">${d}</g>`;
}

/** Clear iced-coffee cup (bottom centre at x, y). straw: lime by default — the one sanctioned accent. */
export function icedCoffee(x, y, L, { s = 1, tilt = 0, straw = PAL.lime, strawTip = null, level = 0.72, grip = null, gripSide = -1 } = {}) {
  const id = uid('cup'), lw = L / s;
  const cup = 'M -58 -190 L 58 -190 L 44 0 Q 43 8 35 8 L -35 8 Q -43 8 -44 0 Z';
  const top = -190 + 190 * (1 - level);
  let g = `<clipPath id="${id}"><path d="${cup}"/></clipPath>`;
  // straw behind the lid dome, poking out of the top
  const tip = strawTip || [36, -330];
  g += tube(`M 6 -170 L ${tip[0]} ${tip[1]}`, 14, straw, lw * 0.8, 'straw');
  g += `<path d="${cup}" fill="#FFFFFF" opacity=".6"/>`;
  g += `<g clip-path="url(#${id})">` +
    `<rect x="-70" y="${n(top)}" width="140" height="210" fill="#6E3F27"/>` +
    `<path d="M -70 ${n(top)} Q -35 ${n(top - 12)} 0 ${n(top)} T 70 ${n(top)} L 70 ${n(top + 30)} Q 35 ${n(top + 44)} 0 ${n(top + 30)} T -70 ${n(top + 30)} Z" fill="#C49167"/>` +
    `<rect x="-36" y="${n(top - 26)}" width="40" height="38" rx="9" fill="#FFFFFF" opacity=".55" transform="rotate(-12 -16 ${n(top - 7)})"/>` +
    `<rect x="10" y="${n(top - 14)}" width="36" height="34" rx="9" fill="#FFFFFF" opacity=".45" transform="rotate(14 28 ${n(top + 3)})"/>` +
    `<rect x="-44" y="-182" width="12" height="170" rx="6" fill="#FFFFFF" opacity=".55"/>` +
    `</g>`;
  g += shape(cup, 'none', lw);
  g += shape('M -66 -188 L 66 -188 L 62 -204 Q 0 -246 -62 -204 Z', '#FFFFFF', lw);
  g += stroke('M -64 -196 L 64 -196', lw * 0.55, '#BFC2BA');
  if (grip) {
    // fingers wrapped around the front of the cup (four stacked pads) + the thumb over the top edge
    const k = gripSide, fx = x0 => x0 * k;
    const pad = (y0, len) => shape(`M ${fx(-64)} ${y0} L ${fx(-64 + len)} ${y0} Q ${fx(-64 + len + 12)} ${y0 + 10} ${fx(-64 + len)} ${y0 + 20} L ${fx(-64)} ${y0 + 20} Z`, grip, lw * 0.85);
    g += shape(`M ${fx(-70)} -150 Q ${fx(-74)} -96 ${fx(-66)} -50 L ${fx(-50)} -50 L ${fx(-50)} -150 Z`, grip, lw * 0.85);
    g += pad(-150, 46) + pad(-128, 50) + pad(-106, 48) + pad(-84, 40);
    g += shape(`M ${fx(-62)} -152 Q ${fx(-44)} -174 ${fx(-18)} -168 Q ${fx(-8)} -162 ${fx(-18)} -154 Q ${fx(-40)} -152 ${fx(-50)} -140 Z`, grip, lw * 0.85);
  }
  return `<g class="prop-cup" transform="translate(${n(x)} ${n(y)}) rotate(${n(tilt)}) scale(${s})">${g}</g>`;
}

/** Laptop seen from behind (lid toward camera), bottom centre at (x, y). */
export function laptopBack(x, y, L, { w = 360, h = 240, color = '#C9CCC4', shadeCol = '#A9ADA4', sticker = true } = {}) {
  const hw = w / 2;
  let g = shape(`M ${-hw - 14} -6 L ${hw + 14} -6 L ${hw + 6} 12 L ${-hw - 6} 12 Z`, shadeCol, L);
  g += shape(boxPath(w, h, 22, 10).replace(/^M/, 'M'), color, L, ` transform="translate(0 ${-h / 2 - 6})"`);
  g += `<rect x="${-hw + 18}" y="${-h + 8}" width="${w - 36}" height="10" rx="5" fill="#FFFFFF" opacity=".35"/>`;
  if (sticker) {
    g += `<g transform="translate(${hw * 0.42} ${-h * 0.62})"><rect x="-46" y="-26" width="92" height="52" rx="26" fill="${INK}"/>` +
      [-22, 0, 22].map(dx => `<circle cx="${dx}" cy="0" r="8" fill="${PAL.lime}"/>`).join('') + `</g>`;
    g += `<g transform="translate(${-hw * 0.38} ${-h * 0.42}) rotate(-8)"><rect x="-44" y="-22" width="88" height="44" rx="8" fill="${PAL.paper}" stroke="${INK}" stroke-width="${n(L * 0.6)}"/>` +
      `<text x="0" y="10" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="900" font-size="30" fill="${INK}">404</text></g>`;
  }
  return `<g class="prop-laptop" transform="translate(${n(x)} ${n(y)})">${g}</g>`;
}

// ---------------------------------------------------------------- face parts
function eye(cx, cy, E, e, p, skin, L, side, P = null) {
  const sgn = side === 'l' ? 1 : -1;
  const rx = E.rx * e.sx, ry = E.ry * e.sy;
  const top = clamp(e.top), bot = clamp(e.bot);
  if (top + bot >= 0.96) {                      // closed
    const y = cy - ry + 2 * ry * (top / (top + bot));
    const k = e.closed === 'happy' ? -ry * 0.75 : e.closed === 'flat' ? 0 : ry * 0.35;
    return stroke(`M ${n(cx - rx * 1.05)} ${n(y)} Q ${n(cx)} ${n(y + k)} ${n(cx + rx * 1.05)} ${n(y)}`, L * 1.15, INK, ` class="eye eye-${side} closed"`);
  }
  const id = uid('eye');
  const pr = Math.min(rx, ry) * 0.6 * p.size;
  const px = cx + p.dx * (rx - pr * 0.95), py = cy + p.dy * (ry - pr * 0.95);
  let s = `<g class="eye eye-${side}"><clipPath id="${id}">${ell(cx, cy, rx, ry, '#000')}</clipPath><g clip-path="url(#${id})">`;
  s += ell(cx, cy, rx, ry, PAL.white);
  s += `<g class="pupil pupil-${side}">${ell(px, py, pr, pr * 1.08, INK)}`;
  if (p.hl) {
    s += p.screen
      ? `<rect x="${n(px - pr * 0.05)}" y="${n(py - pr * 0.7)}" width="${n(pr * 0.62)}" height="${n(pr * 0.42)}" rx="${n(pr * 0.08)}" fill="${PAL.glow}"/>`
      : `<circle cx="${n(px + pr * 0.34)}" cy="${n(py - pr * 0.38)}" r="${n(Math.max(2.5, pr * 0.3))}" fill="#FFFFFF"/>`;
  }
  if (p.sparkle) s += `<circle cx="${n(px - pr * 0.36)}" cy="${n(py + pr * 0.34)}" r="${n(pr * 0.15)}" fill="#FFFFFF"/>`;
  s += `</g>`;
  // lids: skin rect + (under laptop light / night) the same light layers the rest of the head gets, then the lid line.
  // The rotation sits on the rect / line, not the group, so the light layers stay in head space and match the face.
  const lid = (cls, ly, y, rot, w) => {
    const T = ` transform="rotate(${n(rot)} ${n(cx)} ${n(ly)})"`;
    const r = `<rect x="${n(cx - rx * 2)}" y="${n(y)}" width="${n(rx * 4)}" height="${n(ry * 3)}"${T}`;
    return `<g class="lid ${cls}">${r} fill="${skin}"/>${P ? lightIn(`${r}/>`, P) : ''}` +
      stroke(`M ${n(cx - rx * 2)} ${n(ly)} L ${n(cx + rx * 2)} ${n(ly)}`, L * w, INK, T) + `</g>`;
  };
  if (top > 0.01) {
    const ly = cy - ry + 2 * ry * top;
    s += lid(`lid-${side}`, ly, ly - ry * 3, sgn * e.tilt, 0.95);
  }
  if (bot > 0.01) {
    const ly = cy + ry - 2 * ry * bot;
    s += lid(`lid-low-${side}`, ly, ly, -sgn * e.btilt, 0.8);
  }
  s += `</g>${ell(cx, cy, rx, ry, 'none', L * 0.85)}</g>`;
  return s;
}

function brow(cx, cy, B, b, side, L) {
  const hw = (B.len * b.len) / 2;
  const rot = (side === 'l' ? -1 : 1) * b.rot;
  const x = cx + (side === 'l' ? -1 : 1) * b.dx;
  const d = `M ${n(-hw)} 0 Q 0 ${n(-b.arch * 2)} ${n(hw)} 0`;
  const t = `translate(${n(x)} ${n(cy + b.dy)}) rotate(${n(rot)})`;
  if (B.col) return `<g class="brow brow-${side}" transform="${t}">${stroke(d, B.w + L * 1.3)}${stroke(d, B.w, B.col)}</g>`;
  return `<g class="brow brow-${side}" transform="${t}">${stroke(d, B.w)}</g>`;
}

const NOSES = {
  hook: 'M 6 -26 Q -14 4 -4 15 Q 5 20 13 12',
  bump: 'M -10 -10 Q -18 14 0 14 Q 16 14 10 -6',
  long: 'M 10 -52 Q 4 -14 -14 8 Q -12 23 3 21 Q 13 19 17 10',
  button: 'M -15 0 Q 0 17 15 0',
};
const nose = (x, y, N, L) => `<path class="nose" transform="translate(${n(x)} ${n(y)})" d="${NOSES[N.kind]}" fill="none" stroke="${INK}" stroke-width="${n(L * 0.85)}" stroke-linecap="round" stroke-linejoin="round"/>`;

function mouth(cx, cy, m, L) {
  const hw = m.w / 2, x0 = cx + m.dx, y0 = cy + m.dy;
  const lx = x0 - hw, rx = x0 + hw, ly = y0 + m.cl, ry = y0 + m.cr;
  const sw = L * 1.2;
  if (m.shape === 'open' || m.shape === 'grin') {
    const topC = y0 + (m.shape === 'grin' ? m.curve * 0.9 : m.curve * 0.4);
    const botC = y0 + m.curve + m.open * 2;
    const d = `M ${n(lx)} ${n(ly)} Q ${n(x0)} ${n(topC)} ${n(rx)} ${n(ry)} Q ${n(x0)} ${n(botC)} ${n(lx)} ${n(ly)} Z`;
    const midTop = (ly + ry) / 4 + topC / 2, midBot = (ly + ry) / 4 + botC / 2;
    const id = uid('m');
    let s = `<g class="mouth"><clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${PAL.mouth}"/><g clip-path="url(#${id})">`;
    s += ell(x0 + hw * 0.1, midBot + 2, hw * 0.6, Math.max(9, (midBot - midTop) * 0.5), PAL.tongue);
    if (m.teeth) s += `<rect x="${n(lx - 6)}" y="${n(Math.min(ly, ry, midTop) - 30)}" width="${n(m.w + 12)}" height="${n(midTop - Math.min(ly, ry, midTop) + 30 + (midBot - midTop) * 0.3)}" fill="${PAL.white}"/>`;
    return s + `</g>${shape(d, 'none', sw)}</g>`;
  }
  if (m.shape === 'o' || m.shape === 'sip') {
    const ry2 = Math.max(8, m.open / 2), rx2 = m.shape === 'sip' ? hw * 0.55 : hw;
    let s = `<g class="mouth">${ell(x0, y0, rx2, ry2, PAL.mouth, sw * 0.9)}`;
    if (m.shape === 'sip') s += stroke(`M ${n(x0 - rx2 - 8)} ${n(y0 - 6)} l -6 -6 M ${n(x0 + rx2 + 8)} ${n(y0 - 6)} l 6 -6`, L * 0.6);
    return s + `</g>`;
  }
  let d;
  if (m.shape === 'wobble') {
    const N = 4, amp = 4.5;
    d = `M ${n(lx)} ${n(ly)}`;
    for (let i = 1; i <= N; i++) {
      const x1 = lx + (m.w * (i - 0.5)) / N, x2 = lx + (m.w * i) / N;
      const yb = ly + ((ry - ly) * i) / N;
      d += ` Q ${n(x1)} ${n(yb + (i % 2 ? -amp : amp) + m.curve * 0.5)} ${n(x2)} ${n(yb)}`;
    }
  } else d = `M ${n(lx)} ${n(ly)} Q ${n(x0)} ${n(y0 + m.curve * 2)} ${n(rx)} ${n(ry)}`;
  let s = stroke(d, sw);
  const dim = (x, y, k) => stroke(`M ${n(x + k * 2)} ${n(y - 10)} Q ${n(x + k * 12)} ${n(y - 2)} ${n(x + k * 4)} ${n(y + 10)}`, L * 0.7);
  if (m.dimple === 'r' || m.dimple === 'both') s += dim(rx, ry, 1);
  if (m.dimple === 'l' || m.dimple === 'both') s += dim(lx, ly, -1);
  return `<g class="mouth">${s}</g>`;
}

/** The whole face for a face spec F (eye/brow/nose/mouth geometry) and a resolved expression.
 *  P: the head's light layers (lightPaint, already emitted by glowOver on the head) so the lids get the same tint. */
function face(F, ex, L, P = null) {
  const E = F.eye, fx = ex.fx || {};
  let s = '';
  if (fx.blush) s += [-1, 1].map(k => ell(k * F.cheek.dx, F.cheek.y, 34, 19, PAL.blush, 0, ` opacity="${n3(0.42 * clamp(fx.blush))}"`)).join('');
  if (fx.bags) {
    for (const k of [-1, 1]) {
      const cx = k * E.dx, cy = E.y, rx = E.rx, ry = E.ry;
      s += `<path class="bags" d="M ${n(cx - rx * 0.92)} ${n(cy + ry * 0.62)} Q ${n(cx)} ${n(cy + ry * 1.85)} ${n(cx + rx * 0.92)} ${n(cy + ry * 0.62)} Q ${n(cx)} ${n(cy + ry * 1.3)} ${n(cx - rx * 0.92)} ${n(cy + ry * 0.62)} Z" fill="${F.bags}" opacity="${n3(clamp(fx.bags))}"/>`;
      s += stroke(`M ${n(cx - rx * 0.5)} ${n(cy + ry * 1.72)} Q ${n(cx)} ${n(cy + ry * 2.0)} ${n(cx + rx * 0.5)} ${n(cy + ry * 1.72)}`, 4.5, F.bags, ` opacity="${n3(clamp(fx.bags))}"`);
    }
  }
  if (F.lines) s += F.lines(ex, L);
  for (const side of ['l', 'r']) s += eye((side === 'l' ? -1 : 1) * E.dx, E.y, E, sideOf(ex.eye, side), sideOf(ex.look, side), F.skin, L, side, P);
  for (const side of ['l', 'r']) s += brow((side === 'l' ? -1 : 1) * E.dx, F.brow.y, F.brow, sideOf(ex.brow, side), side, L);
  s += nose(F.nose.x || 0, F.nose.y, F.nose, L);
  s += mouth(0, F.mouth.y, ex.mouth, L);
  if (fx.twitch) {
    const k = fx.twitch === 'l' ? -1 : 1, cx = k * (E.dx + E.rx + 16), cy = E.y - 4;
    s += stroke(`M ${n(cx)} ${n(cy - 30)} l ${n(k * 14)} -14 M ${n(cx + k * 6)} ${n(cy)} l ${n(k * 20)} 0 M ${n(cx)} ${n(cy + 30)} l ${n(k * 14)} 14`, L * 0.8);
  }
  if (fx.sweat) {
    const { x, y } = F.sweat;
    s += `<g class="sweat" opacity="${n3(clamp(fx.sweat))}">` +
      shape(`M ${x} ${y - 34} Q ${x + 20} ${y - 4} ${x + 18} ${y + 8} Q ${x + 14} ${y + 24} ${x} ${y + 24} Q ${x - 14} ${y + 24} ${x - 18} ${y + 8} Q ${x - 20} ${y - 4} ${x} ${y - 34} Z`, '#A9DBF5', L * 0.8) +
      ell(x - 6, y + 6, 4, 7, '#FFFFFF') + `</g>`;
  }
  return s;
}

/** Laptop light / dark room as reusable layers over the box [x0, y0, w, h].  fx.glow: cool screen light rising from
 *  below; fx.night: cool tint over everything (dark room).  Both 0..1.  Returns null when there is no light to add. */
const HEAD_LIGHT_BOX = [-240, -300, 480, 500];
function lightPaint(fx, [x0, y0, w, h]) {
  const k = clamp(fx.glow || 0), night = clamp(fx.night || 0);
  if (k <= 0 && night <= 0) return null;
  const g = uid('glow');
  const defs = `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0 + h}" x2="0" y2="${y0}">` +
    `<stop offset="0" stop-color="${PAL.glow}" stop-opacity="${n3(0.55 * k)}"/><stop offset=".45" stop-color="${PAL.glow}" stop-opacity="${n3(0.16 * k)}"/>` +
    `<stop offset=".75" stop-color="${PAL.glow}" stop-opacity="0"/></linearGradient>`;
  const layers = (night > 0 ? `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#6F86B8" opacity="${n3(0.5 * night)}" style="mix-blend-mode:multiply"/>` : '') +
    (k > 0 ? `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#${g})" style="mix-blend-mode:screen"/>` : '');
  return { defs, layers };
}
/** P's light layers clipped to the given clip-path content (markup of one or more shapes). */
const lightIn = (clipMarkup, P) => { const c = uid('gclip'); return `<clipPath id="${c}">${clipMarkup}</clipPath><g clip-path="url(#${c})" class="glow">${P.layers}</g>`; };
/** Light P on a shape (clipped to path d). */
const glowOver = (d, P) => (P ? `<defs>${P.defs}</defs>` + lightIn(`<path d="${d}"/>`, P) : '');

const NECK_D = (w = 44, chin = -332) => `M ${-w} ${chin - 40} L ${-w} -270 L ${w} -270 L ${w} ${chin - 40} Z`;
const neck = (skin, shade, L, w = 44, chin = -332) =>
  shape(NECK_D(w, chin), skin, L) +
  `<rect x="${-w + L / 2}" y="${chin - 40}" width="${2 * w - L}" height="62" fill="${shade}"/>`;

const earD = (x, y, k, rx = 26, ry = 37) => `M ${x} ${y - ry} C ${x + k * rx * 1.4} ${y - ry} ${x + k * rx * 1.4} ${y + ry} ${x} ${y + ry} Z`;
const ear = (x, y, skin, L, k, rx = 26, ry = 37) =>
  shape(earD(x, y, k, rx, ry), skin, L) +
  stroke(`M ${n(x + k * 4)} ${n(y - ry * 0.45)} Q ${n(x + k * rx * 0.85)} ${n(y)} ${n(x + k * 4)} ${n(y + ry * 0.45)}`, L * 0.6);

/** Flat shadow the fringe casts on the forehead (hair path offset down, clipped to the head). */
function hairShadow(hairD, headD, col, dy = 16) {
  const id = uid('hs');
  return `<clipPath id="${id}"><path d="${headD}"/></clipPath><path clip-path="url(#${id})" d="${hairD}" transform="translate(0 ${dy})" fill="${col}"/>`;
}

function wrap(inner, o, cls) {
  const s = o.s ?? 1, fx = o.flip ? -1 : 1;
  return `<g class="char ${cls}" transform="translate(${n(o.x ?? 0)} ${n(o.y ?? 0)}) rotate(${n(o.lean ?? 0)}) scale(${n3(s * fx)} ${n3(s)})">${inner}</g>`;
}

// ================================================================= حمود  HAMOUD
// The one who does all the work. Square head, messy hair with one cowlick, permanent eye bags, slate hoodie.
export const HAMOUD = {
  skin: '#C68B5E', shade: '#A26C45', hair: '#1E1A19', cloth: '#4D6A85', clothShade: '#3C5369', clothLite: '#5F7E9B',
  head: boxPath(352, 384, 84, 120), headY: -530,
  face: {
    skin: '#C68B5E', eye: { dx: 70, y: 14, rx: 33, ry: 38 }, brow: { y: -54, len: 74, w: 18 },
    nose: { kind: 'hook', y: 70 }, mouth: { y: 128 }, bags: '#8E5F63', cheek: { dx: 110, y: 88 }, sweat: { x: 150, y: -70 },
  },
  expr: {
    neutral: { brow: { rot: 7, arch: 5, dy: 4 }, eye: { top: 0.34 }, mouth: { shape: 'line', w: 64, curve: -3 }, fx: { bags: 1 } },
    exhausted: { brow: { rot: 13, dy: 8, arch: 4 }, eye: { top: 0.52, bot: 0.06 }, look: { dy: 0.4, screen: true }, mouth: { shape: 'open', w: 46, open: 9, curve: -4, cl: 4, cr: 4 }, fx: { bags: 1, glow: 1, night: 1 }, tilt: -3 },
    dead: { brow: { rot: 0, arch: 0, dy: -6 }, eye: { top: 0.04, bot: 0 }, look: { size: 0.3, hl: false }, mouth: { shape: 'line', w: 40, curve: 0 }, fx: { bags: 1 } },
    twitch: { brow: { l: { rot: 6, dy: 0 }, r: { rot: -12, dy: 12 } }, eye: { l: { top: 0.18 }, r: { top: 0.42, bot: 0.32, tilt: 10 } }, look: { size: 0.62 }, mouth: { shape: 'line', w: 66, curve: 0, cl: 3, cr: -9 }, fx: { bags: 1, twitch: 'r', sweat: 1 } },
    proud: { brow: { rot: 4, dy: -6, arch: 9 }, eye: { top: 0.22, bot: 0.1 }, mouth: { shape: 'line', w: 66, curve: 7 }, fx: { bags: 1 } },
  },
};

const HAMOUD_HAIR = 'M -186 -36 C -198 -140 -152 -222 -66 -232 C -46 -248 -22 -252 -2 -246 L 8 -292 Q 16 -304 26 -294 L 32 -248 ' +
    'C 100 -252 178 -214 188 -118 L 188 -44 Q 178 -84 156 -94 Q 146 -76 132 -66 Q 124 -102 100 -110 Q 82 -92 60 -84 ' +
    'Q 50 -114 22 -118 Q 2 -98 -20 -90 Q -34 -120 -62 -120 Q -84 -98 -106 -90 Q -120 -116 -146 -110 Q -170 -92 -186 -36 Z';
function hamoudHair(L, C) {
  const d = HAMOUD_HAIR;
  return `<g class="hair">${shape(d, C.hair, L)}${stroke('M -96 -196 Q -60 -214 -24 -206 M 60 -206 Q 100 -200 128 -176', L * 0.55, '#4A4442')}</g>`;
}

export function makeHamoud(expr = 'neutral', o = {}) {
  const C = HAMOUD, ex = resolve(C.expr, expr), L = o.line ?? 8, pose = o.pose ?? 'down';
  const F = C.face;
  let g = '';
  // hood bunched behind the neck
  g += shape('M -138 -284 C -136 -342 -78 -364 0 -364 C 78 -364 136 -342 138 -284 C 96 -262 -96 -262 -138 -284 Z', C.clothShade, L);
  g += neck(C.skin, C.shade, L);
  // body
  const torso = torsoPath(204, 182, -300, 66);
  g += shape(torso, C.cloth, L);
  // hood rims crossing into a V, drawstrings, pocket seam
  g += tube('M -116 -296 C -96 -262 -50 -236 4 -226', 24, C.clothLite, L) + tube('M 116 -296 C 96 -262 50 -236 -4 -226', 24, C.clothLite, L);
  g += tube('M -28 -238 L -34 -150', 7, PAL.paper, L * 0.7) + tube('M 28 -238 L 38 -142', 7, PAL.paper, L * 0.7);
  g += stroke('M -120 40 Q -110 -40 -78 -44 L 78 -44 Q 110 -40 120 40', L * 0.75, C.clothShade);
  // arms
  const armW = 72;
  let front = '';
  if (pose === 'laptop') {
    g += tube('M -178 -258 Q -216 -150 -196 -60 Q -176 -10 -110 -20', armW, C.cloth, L, 'arm arm-l');
    g += tube('M 178 -258 Q 216 -150 196 -60 Q 176 -10 110 -20', armW, C.cloth, L, 'arm arm-r');
    front += hand(-92, -24, 80, 'fist', C.skin, L, 1, 'hand hand-l') + hand(92, -24, -80, 'fist', C.skin, L, 1, 'hand hand-r');
  } else {
    g += tube('M -176 -258 Q -212 -140 -196 60', armW, C.cloth, L, 'arm arm-l');
    g += tube('M 176 -258 Q 212 -140 196 60', armW, C.cloth, L, 'arm arm-r');
  }
  // laptop light / dark room on the body (torso + the bit of neck under the chin)
  g += glowOver(torso + NECK_D(), lightPaint({ glow: (ex.fx.glow || 0) * 0.7, night: ex.fx.night }, [-230, -380, 460, 480]));
  // head: skin, fringe shadow, then the light over both, then the face (lids get the same light via P)
  let h = ear(-174, 22, C.skin, L, -1) + ear(174, 22, C.skin, L, 1);
  h += shape(C.head, C.skin, L, ' class="head"');
  h += hairShadow(HAMOUD_HAIR, C.head, C.shade);
  const P = lightPaint(ex.fx, HEAD_LIGHT_BOX);
  h += glowOver(C.head + earD(-174, 22, -1) + earD(174, 22, 1), P);
  h += face(F, ex, L, P);
  h += hamoudHair(L, C);
  g += `<g class="head-group" transform="translate(0 ${C.headY}) rotate(${n(ex.tilt)} 0 190)">${h}</g>`;
  g += front;
  return wrap(g, o, 'hamoud');
}

// ================================================================= عزوز  AZOOZ
// Does nothing, has notes. Soft pear head (a broad jaw, not heavy: the smugness lives in the brows, lids, props and
// posture), neat swept hair with shades parked on it, chinstrap beard, white dishdasha, iced coffee with a lime straw.
export const AZOOZ = {
  skin: '#D9A67B', shade: '#BC8659', hair: '#251D19', beard: '#2E231D', cloth: '#FBFAF3', clothShade: '#E1DFD3',
  head: 'M 0 -194 C 98 -194 140 -152 146 -84 C 151 -22 178 16 178 90 C 178 162 116 200 0 200 C -116 200 -178 162 -178 90 C -178 16 -151 -22 -146 -84 C -140 -152 -98 -194 0 -194 Z',
  headY: -530, earX: 150,
  face: {
    skin: '#D9A67B', eye: { dx: 66, y: 18, rx: 30, ry: 34 }, brow: { y: -46, len: 66, w: 16 },
    nose: { kind: 'bump', y: 74 }, mouth: { y: 128 }, bags: '#B07F66', cheek: { dx: 106, y: 92 }, sweat: { x: 128, y: -50 },
  },
  expr: {
    neutral: { brow: { l: { dy: -12, rot: -2, arch: 9 }, r: { dy: 2, rot: -6 } }, eye: { top: 0.44, bot: 0.06 }, look: { dx: 0.25 }, mouth: { shape: 'line', w: 56, curve: 3, cl: 3, cr: -10, dimple: 'r' } },
    sip: { brow: { l: { dy: -18, rot: -2, arch: 10 }, r: { dy: 4, rot: -8 } }, eye: { top: 0.55, bot: 0.08 }, look: { dx: 0.7, dy: 0.1 }, mouth: { shape: 'sip', w: 40, open: 18, dx: 6 } },
    innocent: { brow: { rot: 16, dy: -18, arch: 9 }, eye: { top: 0.08, bot: 0 }, look: { dx: -0.45, dy: -0.4 }, mouth: { shape: 'open', w: 50, open: 24, curve: 4 }, tilt: 5 },
    notes: { brow: { l: { dy: -16, rot: 2, arch: 10 }, r: { dy: 0, rot: -4 } }, eye: { top: 0.36, bot: 0.06 }, look: { dx: 0.65, dy: 0.25 }, mouth: { shape: 'open', w: 52, open: 22, curve: 2, cl: 2, cr: -6 } },
  },
};

// neat short cut swept to one side; sunglasses parked on top (he is on holiday, permanently)
const AZOOZ_HAIR = 'M -150 -62 C -156 -128 -128 -196 -66 -224 C -14 -248 66 -250 116 -222 C 156 -200 164 -150 152 -110 L 150 -62 ' +
    'Q 140 -96 114 -104 Q 76 -96 46 -116 Q 4 -132 -48 -120 Q -112 -108 -150 -62 Z';
function azoozHair(L, C) {
  const d = AZOOZ_HAIR;
  const lens = (x, r) => `<g transform="rotate(${r} ${x} -196)">${shape(`M ${x - 46} -214 L ${x + 46} -214 Q ${x + 48} -176 ${x + 14} -172 L ${x - 18} -172 Q ${x - 48} -176 ${x - 46} -214 Z`, '#151515', L * 0.85)}` +
    stroke(`M ${x - 28} -204 L ${x - 12} -186`, L * 0.6, '#5C5F66') + `</g>`;
  // temples run back over the hair: clipped to the hair shape so no stub floats outside it
  const tc = uid('tmp');
  return `<g class="hair">${shape(d, C.hair, L)}${stroke('M -60 -196 C -10 -222 60 -228 118 -206', L * 0.55, '#4D403A')}</g>` +
    `<g class="shades"><clipPath id="${tc}"><path d="${d}"/></clipPath>` +
    `<g clip-path="url(#${tc})">${stroke('M -96 -204 L -160 -184 M 96 -204 L 160 -184', L * 0.8)}</g>` +
    `${lens(-56, 4)}${lens(56, -4)}${stroke('M -10 -206 Q 0 -214 10 -206', L * 0.8)}</g>`;
}

export function makeAzooz(expr = 'neutral', o = {}) {
  const C = AZOOZ, ex = resolve(C.expr, expr), L = o.line ?? 8, pose = o.pose ?? 'cup';
  const F = C.face;
  let g = '';
  g += neck(C.skin, C.shade, L, 46);
  const torso = torsoPath(194, 184, -296, 74);
  g += shape(torso, C.cloth, L);
  // Kuwaiti dishdasha: band collar, placket with a single button, soft folds
  g += shape('M -60 -306 Q 0 -292 60 -306 L 62 -280 Q 0 -262 -62 -280 Z', C.cloth, L);
  g += stroke('M 0 -272 L 0 -120', L * 0.7) + ell(0, -252, 5.5, 5.5, INK);
  g += stroke('M -128 -200 Q -120 -120 -132 -20 M 120 -170 Q 126 -100 116 -10', L * 0.6, C.clothShade);
  const armW = 70;
  let front = '';
  const armL = (d, cls = 'arm arm-l') => tube(d, armW, C.cloth, L, cls);
  // screen-right arm.  Bent arms are two tubes — upper arm behind, forearm drawn on top from the elbow — so the sleeve
  // never folds into a U-loop with a hole in it.
  if (pose === 'talk') {
    // "wallah, I'm only saying": elbow at his side, open palm up beside the shoulder
    g += armL('M 170 -256 Q 214 -200 228 -128', 'arm arm-r');
    front += tube('M 228 -128 Q 228 -200 200 -256', armW, C.cloth, L, 'arm forearm-r');
    front += hand(198, -262, o.talkRot ?? 14, 'open', C.skin, L, 1, 'hand hand-r');
  } else if (pose === 'point') {
    // "one note…": elbow tucked at his side, forearm up across the chest, index finger aimed at whoever is screen-right
    g += armL('M 170 -256 Q 206 -190 204 -112', 'arm arm-r');
    front += tube('M 204 -112 Q 208 -178 198 -234', armW, C.cloth, L, 'arm forearm-r');
    front += hand(196, -236, o.pointRot ?? 50, 'point', C.skin, L, 1.2, 'hand hand-r');
  } else {
    g += armL('M 170 -256 Q 206 -140 192 60', 'arm arm-r');
  }
  // screen-left arm: holds the cup (chest height, or up at the mouth for 'sip'); opts.cup === false → arm down, no cup
  const cupTip = o.cupTip;
  if (pose === 'sip') {
    g += armL('M -170 -256 Q -236 -150 -196 -128 Q -160 -116 -138 -236');
    front += icedCoffee(-84, -138, L, { tilt: 8, strawTip: [46, -275], grip: C.skin });
  } else if (pose !== 'down' && o.cup !== false) {
    g += armL('M -170 -256 Q -228 -170 -192 -124 Q -178 -110 -156 -118');
    front += icedCoffee(-92, -10, L, { strawTip: cupTip || [40, -330], grip: C.skin });
  } else {
    g += armL('M -170 -256 Q -206 -140 -192 60');
  }
  // head
  const ex0 = C.earX;
  let h = ear(-ex0, 26, C.skin, L, -1, 24, 34) + ear(ex0, 26, C.skin, L, 1, 24, 34);
  h += shape(C.head, C.skin, L, ' class="head"');
  const clip = uid('az');
  // thin chinstrap beard + goatee (a band along the jaw, clipped to the head)
  h += `<clipPath id="${clip}"><path d="${C.head}"/></clipPath><g clip-path="url(#${clip})" class="beard">` +
    `<path d="M -220 36 L -164 36 C -162 94 -156 132 -130 154 C -94 180 -54 180 -24 178 L -24 152 Q 0 144 24 152 L 24 178 C 54 180 94 180 130 154 C 156 132 162 94 164 36 L 220 36 L 220 260 L -220 260 Z" fill="${C.beard}"/></g>`;
  h += shape('M -40 106 Q -20 96 0 101 Q 20 96 40 106 Q 20 111 0 108 Q -20 111 -40 106 Z', C.beard, L * 0.4);
  h += shape(C.head, 'none', L);
  h += hairShadow(AZOOZ_HAIR, C.head, C.shade);
  const P = lightPaint(ex.fx, HEAD_LIGHT_BOX);
  h += glowOver(C.head + earD(-ex0, 26, -1, 24, 34) + earD(ex0, 26, 1, 24, 34), P);
  h += face(F, ex, L, P);
  h += azoozHair(L, C);
  g += `<g class="head-group" transform="translate(0 ${C.headY}) rotate(${n(ex.tilt)} 0 196)">${h}</g>`;
  g += front;
  return wrap(g, o, 'azooz');
}

// ================================================================= الدكتور  THE PROFESSOR
// Joking or threatening? Tall oval face, white ghutra + black agal, rectangular glasses, salt-and-pepper beard,
// charcoal winter dishdasha (band collar, buttoned placket), pen in the pocket.
export const DOCTOR = {
  skin: '#B47A51', shade: '#94603C', beard: '#B9B3AA', ghutra: '#FCFCF7', ghutraShade: '#E2E1D7', cloth: '#5E646E', clothShade: '#4A4F58', clothLite: '#7A808A',
  head: 'M 0 -204 C 84 -204 142 -128 142 -6 C 142 120 86 206 0 206 C -86 206 -142 120 -142 -6 C -142 -128 -84 -204 0 -204 Z',
  headY: -546,
  face: {
    skin: '#B47A51', eye: { dx: 60, y: 6, rx: 25, ry: 28 }, brow: { y: -50, len: 70, w: 15, col: '#C9C4BC' },
    nose: { kind: 'long', y: 70 }, mouth: { y: 134 }, bags: '#8E5C40', cheek: { dx: 96, y: 92 }, sweat: { x: 120, y: -60 },
    lines: (ex, L) => stroke('M -100 4 l -16 -8 M -100 18 l -16 4 M 100 4 l 16 -8 M 100 18 l 16 4', L * 0.55) +
      stroke('M -58 96 Q -72 120 -64 144 M 58 96 Q 72 120 64 144', L * 0.55, '#8B5A3A'),
  },
  expr: {
    neutral: { brow: { rot: 0, arch: 5, dy: 0 }, eye: { top: 0.28, bot: 0.12 }, mouth: { shape: 'line', w: 70, curve: 5, cl: -2, cr: -4 } },
    ambiguous: { brow: { l: { dy: -20, rot: -6, arch: 10 }, r: { dy: 6, rot: -10, arch: 3 } }, eye: { top: 0.22, bot: 0.06 }, look: { size: 0.78 }, mouth: { shape: 'line', w: 108, curve: 7, cl: -12, cr: -12, dimple: 'both' }, fx: { glint: 'r' } },
    laugh: { brow: { rot: 6, dy: -10, arch: 9 }, eye: { top: 0.5, bot: 0.5, closed: 'happy' }, mouth: { shape: 'grin', w: 92, open: 30, curve: 6, teeth: true } },
    stern: { brow: { rot: -12, dy: 6, arch: 2 }, eye: { top: 0.32, bot: 0.18, tilt: 8 }, mouth: { shape: 'line', w: 60, curve: -3 } },
  },
};

const GHUTRA = 'M -170 -150 C -166 -244 -96 -286 0 -286 C 96 -286 166 -244 170 -150 L 194 100 C 204 190 226 262 252 330 ' +
  'L 172 452 L 112 300 C 108 230 120 170 116 120 L -116 120 C -120 170 -108 230 -112 300 L -172 452 L -252 330 C -226 262 -204 190 -194 100 Z';
function ghutraBack(C, L) {
  return `<g class="ghutra-back">${shape(GHUTRA, C.ghutra, L)}` +
    stroke('M -192 130 L -222 300 M -170 200 L -186 390 M 192 130 L 222 300 M 170 200 L 186 390', L * 0.6, C.ghutraShade) + `</g>`;
}
function ghutraFront(C, L) {
  // the cloth's front edge over the forehead (clipped to the ghutra silhouette) + the agal: two black cords
  const id = uid('gh');
  const edge = 'M -158 -70 C -136 -116 -74 -136 0 -136 C 74 -136 136 -116 158 -70';
  let s = `<clipPath id="${id}"><path d="${GHUTRA}"/></clipPath><g clip-path="url(#${id})">` +
    `<path d="M -200 -300 L 200 -300 L 200 -60 L 158 -70 C 136 -116 74 -136 0 -136 C -74 -136 -136 -116 -158 -70 L -200 -60 Z" fill="${C.ghutra}"/>` +
    stroke('M -120 -150 Q 0 -170 120 -150', L * 0.55, C.ghutraShade) +
    stroke('M -200 -186 Q 0 -150 200 -186', 19) + stroke('M -200 -214 Q 0 -178 200 -214', 19) +
    stroke('M -200 -200 Q 0 -164 200 -200', 3.5, '#4A4A4A') + `</g>`;
  s += stroke(edge, L) + stroke('M -194 100 L -170 -150 C -166 -244 -96 -286 0 -286 C 96 -286 166 -244 170 -150 L 194 100', L);
  return `<g class="ghutra">${s}</g>`;
}
function glasses(L, glint) {
  const lens = (x) => `<rect x="${x - 46}" y="-26" width="92" height="64" rx="16" fill="#FFFFFF" fill-opacity=".14" stroke="${INK}" stroke-width="${n(L * 0.85)}"/>`;
  let s = lens(-60) + lens(60) + stroke('M -14 -2 Q 0 -10 14 -2', L * 0.85) + stroke('M -106 -10 L -140 -16 M 106 -10 L 140 -16', L * 0.85);
  if (glint) {
    const x = glint === 'l' ? -60 : 60, id = uid('gl');
    s += `<clipPath id="${id}"><rect x="${x - 46}" y="-26" width="92" height="64" rx="16"/></clipPath>` +
      `<g clip-path="url(#${id})"><path d="M ${x - 60} 40 L ${x + 10} -40 L ${x + 52} -40 L ${x - 18} 40 Z" fill="#FFFFFF"/>` +
      `<path d="M ${x + 2} 40 L ${x + 64} -40 L ${x + 76} -40 L ${x + 14} 40 Z" fill="#FFFFFF"/></g>` +
      `<rect x="${x - 46}" y="-26" width="92" height="64" rx="16" fill="none" stroke="${INK}" stroke-width="${n(L * 0.85)}"/>`;
  }
  return `<g class="glasses">${s}</g>`;
}

export function makeDoctor(expr = 'neutral', o = {}) {
  const C = DOCTOR, ex = resolve(C.expr, expr), L = o.line ?? 8, pose = o.pose ?? 'clasp';
  const F = C.face;
  let g = '';
  g += neck(C.skin, C.shade, L, 44, -340);
  const torso = torsoPath(198, 186, -296, 70);
  g += shape(torso, C.cloth, L);
  // dishdasha: band collar round the neck, buttoned placket, chest pocket with a pen (screen right)
  g += shape('M -58 -310 Q 0 -294 58 -310 L 60 -282 Q 0 -264 -60 -282 Z', C.cloth, L);
  g += stroke('M -50 -296 Q 0 -282 50 -296', L * 0.5, C.clothLite);
  g += stroke('M 0 -272 L 0 -100', L * 0.7) + ell(0, -246, 6, 6, C.clothLite, L * 0.5) + ell(0, -200, 6, 6, C.clothLite, L * 0.5);
  g += stroke('M 66 -170 L 104 -170 M 132 -170 L 150 -170', L * 0.7, C.clothShade) +
    shape('M 108 -200 L 128 -200 L 128 -150 Q 118 -142 108 -150 Z', '#E7C35A', L * 0.6) + stroke('M 124 -196 L 124 -172', L * 0.45);
  const armW = 70;
  let front = '';
  if (pose === 'clasp') {
    g += tube('M -170 -256 Q -214 -150 -170 -60 Q -130 -20 -40 -40', armW, C.cloth, L, 'arm arm-l');
    g += tube('M 170 -256 Q 214 -150 170 -60 Q 130 -20 40 -40', armW, C.cloth, L, 'arm arm-r');
    front += hand(-24, -40, 72, 'fist', C.skin, L, 1, 'hand hand-l') + hand(24, -46, -72, 'fist', C.skin, L, 1, 'hand hand-r');
  } else {
    g += tube('M -170 -256 Q -206 -140 -192 60', armW, C.cloth, L, 'arm arm-l');
    g += tube('M 170 -256 Q 206 -140 192 60', armW, C.cloth, L, 'arm arm-r');
  }
  let h = ghutraBack(C, L);
  h += shape(C.head, C.skin, L, ' class="head"');
  const clip = uid('dr');
  h += `<clipPath id="${clip}"><path d="${C.head}"/></clipPath><g clip-path="url(#${clip})" class="beard">` +
    `<path d="M -200 40 L -128 40 C -126 120 -84 170 0 172 C 84 170 126 120 128 40 L 200 40 L 200 280 L -200 280 Z" fill="${C.beard}"/></g>`;
  h += shape(C.head, 'none', L);
  h += shape('M -52 110 Q -26 92 0 100 Q 26 92 52 110 Q 30 118 0 112 Q -30 118 -52 110 Z', C.beard, L * 0.55);
  h += face(F, ex, L);
  h += glasses(L, ex.fx.glint);
  h += ghutraFront(C, L);
  g += `<g class="head-group" transform="translate(0 ${C.headY}) rotate(${n(ex.tilt)} 0 200)">${h}</g>`;
  g += front;
  return wrap(g, o, 'doctor');
}

// ================================================================= بدر  BADR
// Asks the question nobody wants asked. Round head, big sparkly eyes, ears that stick out, mustard sweatshirt over a
// white collar, backpack straps — and a hand that is always half-way up.
export const BADR = {
  skin: '#CC9262', shade: '#AC7446', hair: '#1D1917', cloth: '#E2A03A', clothShade: '#C2832A', strap: '#2D5A64',
  head: 'M 0 -186 C 112 -186 194 -110 194 6 C 194 124 110 196 0 196 C -110 196 -194 124 -194 6 C -194 -110 -112 -186 0 -186 Z',
  headY: -526,
  face: {
    skin: '#CC9262', eye: { dx: 72, y: 20, rx: 37, ry: 42 }, brow: { y: -56, len: 60, w: 15 },
    nose: { kind: 'button', y: 82 }, mouth: { y: 128 }, bags: '#A06B4C', cheek: { dx: 122, y: 96 }, sweat: { x: 150, y: -60 },
  },
  expr: {
    neutral: { brow: { dy: -10, rot: 4, arch: 10 }, eye: { top: 0 }, look: { sparkle: true }, mouth: { shape: 'line', w: 60, curve: 9 }, fx: { blush: 1 } },
    eager: { brow: { dy: -22, rot: 8, arch: 12 }, eye: { top: 0, sx: 1.06, sy: 1.08 }, look: { dy: -0.3, dx: -0.15, sparkle: true }, mouth: { shape: 'grin', w: 92, open: 34, curve: 10, teeth: true }, fx: { blush: 1 }, tilt: -4 },
    oops: { brow: { rot: 14, dy: -8 }, eye: { top: 0.05 }, look: { dx: -0.6, size: 0.8 }, mouth: { shape: 'line', w: 52, curve: -1, cl: 4, cr: -4 }, fx: { blush: 1, sweat: 1 } },
  },
};

const BADR_HAIR = 'M -186 -44 C -196 -150 -118 -212 0 -212 C 118 -212 196 -150 186 -44 Q 172 -100 120 -116 Q 70 -124 34 -108 ' +
    'Q 24 -134 2 -140 Q -10 -118 -40 -114 Q -110 -114 -150 -98 Q -178 -82 -186 -44 Z';
function badrHair(L, C) {
  const d = BADR_HAIR;
  return `<g class="hair">${shape(d, C.hair, L)}${shape('M -8 -208 Q -16 -250 18 -262 Q 6 -240 14 -210 Z', C.hair, L * 0.8)}` +
    stroke('M -110 -170 Q -60 -192 -10 -188', L * 0.55, '#4A4442') + `</g>`;
}

export function makeBadr(expr = 'neutral', o = {}) {
  const C = BADR, ex = resolve(C.expr, expr), L = o.line ?? 8, pose = o.pose ?? 'down';
  const F = C.face;
  let g = '';
  g += neck(C.skin, C.shade, L, 42, -330);
  const torso = torsoPath(190, 176, -292, 76);
  g += shape(torso, C.cloth, L);
  // ribbed neckline + white shirt collar points
  g += shape('M -78 -300 Q 0 -250 78 -300 L 64 -288 Q 0 -246 -64 -288 Z', C.clothShade, L * 0.8);
  g += shape('M -56 -300 L -8 -262 L -40 -246 Z', PAL.white, L * 0.8) + shape('M 56 -300 L 8 -262 L 40 -246 Z', PAL.white, L * 0.8);
  // backpack straps with buckles
  g += tube('M -118 -294 C -124 -200 -132 -100 -132 90', 30, C.strap, L) + tube('M 118 -294 C 124 -200 132 -100 132 90', 30, C.strap, L);
  g += shape('M -146 -152 L -116 -152 L -116 -132 L -146 -132 Z', '#9AA3A0', L * 0.6) + shape('M 118 -152 L 148 -152 L 148 -132 L 118 -132 Z', '#9AA3A0', L * 0.6);
  const armW = 66;
  let front = '';
  g += tube('M -170 -252 Q -204 -140 -190 60', armW, C.cloth, L, 'arm arm-l');
  if (pose === 'raise') {
    front += tube('M 168 -250 C 236 -300 262 -420 246 -560', armW, C.cloth, L, 'arm arm-r');
    front += stroke('M 222 -536 L 270 -540', L * 0.7, C.clothShade);
    front += hand(246, -572, 6, 'open', C.skin, L, 1.18, 'hand hand-r');
  } else {
    g += tube('M 170 -252 Q 204 -140 190 60', armW, C.cloth, L, 'arm arm-r');
  }
  let h = ear(-188, 26, C.skin, L, -1, 32, 42) + ear(188, 26, C.skin, L, 1, 32, 42);
  h += shape(C.head, C.skin, L, ' class="head"');
  h += hairShadow(BADR_HAIR, C.head, C.shade);
  h += face(F, ex, L);
  h += badrHair(L, C);
  g += `<g class="head-group" transform="translate(0 ${C.headY}) rotate(${n(ex.tilt)} 0 190)">${h}</g>`;
  g += front;
  return wrap(g, o, 'badr');
}

// ---------------------------------------------------------------- registry
export const CAST = {
  hamoud: { make: makeHamoud, def: HAMOUD, ar: 'حمود' },
  azooz: { make: makeAzooz, def: AZOOZ, ar: 'عزوز' },
  doctor: { make: makeDoctor, def: DOCTOR, ar: 'الدكتور' },
  badr: { make: makeBadr, def: BADR, ar: 'بدر' },
};
/** Fully resolved expression object for a character (feed two of these to mixExpr to tween). */
export const exprOf = (who, expr) => resolve(CAST[who].def.expr, expr);
