// شعبة 404 (Section 404) — recurring cast, style key "comic-warm".
// Warm comic-strip cartoon: tapered brush lines (variable width), a subtle hand-drawn wobble
// (feTurbulence → feDisplacementMap), soft two-tone cel shading lit from the top-left.
//
// Every character is a pure function  make<Name>({ expr, pose, x, y, scale, tilt, only }) → SVG markup string.
// Faces are built from swappable, numeric parts so an episode can animate them per frame:
//   brow[i] {y, in, out, arch}   lid[i] 0 open → 1 closed   low[i] lower-lid rise   slant[i] lid droop
//   look [x, y] -1..1            pupil (size)               shine 0/1
//   mouth {open 0..1, smile -1..1, width, skew -1..1, shape: 'std' | 'sip' | 'wavy'}
//   fx {bags, sweat, twitch, twitchSide, blush, glow, glint, gloom}   tilt (head, degrees)
// Index 0 = screen-left eye/brow, 1 = screen-right.  mixExpr(a, b, k) interpolates two expressions.
//
// Poses:  makeAzooz 'hold' (default, iced coffee at chest) | 'sip' | 'talk' (cup + raised palm) | 'none'
//         makeBadr  'rest' (hands on backpack straps) | 'handUp'        makeHamoud / makeProf: arms at rest
//         makeProf  pen: false hides the red pen in the breast pocket
// Expression presets (EXPR): neutral, exhausted, deadStare, twitch, smugSip, smugAsk, innocent, ambiguous, sideEyeTired, eager.
// Laughs land on behaviour, never on looks: no make-up cues on the (all-male) cast, skin tones spread across roles.
// Layers: only: 'back' | 'front' splits body and foreground arms so props (a laptop, a table) can go between.
// Put charDefs() once inside the <svg><defs> of any page that draws the cast (wobble filter, glow gradients).

export const INK = '#2A1E18';                       // warm brown-black line
export const BRAND = { ink: '#0B0B0B', paper: '#F5F5E9', lime: '#C6FF00', smoke: '#8E9088' };
export const LW = { out: 5.5, mid: 3.8, in: 2.7 };

// Skin tones are spread across the cast on purpose: no tone belongs only to one role.
// Deepest = the professor; Badr and Hamoud mid; Azooz a touch lighter but still mid-warm.
// Hamoud and Azooz share most two-shots, so their faces are kept close in value (within ~20 luminance on the
// rendered frame): the "does all the work / does nothing" gag must never be carried by a skin-tone contrast.
export const SKIN = {
  hamoud: { base: '#C88E62', shade: '#AA724B', deep: '#8B5937', blush: '#D47C62' },
  azooz: { base: '#D09E76', shade: '#B4805B', deep: '#986746', blush: '#D68B71' },
  prof: { base: '#9C6542', shade: '#7E4E2F', deep: '#603921', blush: '#B4624B' },
  badr: { base: '#C99064', shade: '#A9724B', deep: '#8A5A39', blush: '#D9806A' },
};
export const HAIR = { black: '#1F1713', blackHi: '#4B3B31', grey: '#D3CDC4', greyShade: '#A9A298', brown: '#2A1C15', brownHi: '#56402F' };
export const CLOTH = {
  hoodie: { base: '#5E8193', shade: '#466677', hi: '#7EA0B1' },
  thobe: { base: '#F3F2EC', shade: '#CBD1D3', deep: '#B0B8BC' },
  ghutra: { base: '#FCF9F2', shade: '#DED5C4', deep: '#C5B9A3' },
  agal: '#1A1514',
  blazer: { base: '#6F523F', shade: '#56402F', hi: '#88684F' },
  shirt: { base: '#E3ECF2', shade: '#BFCCD7' },
  tie: { base: '#2E3C5A', shade: '#202A42', hi: '#4A5C84' },
  sweater: { base: '#DDA33B', shade: '#B9832A', hi: '#F0C163' },
  strap: { base: '#2F5F67', shade: '#21454D' },
};
const MOUTH = { in: '#4C1B17', tongue: '#D4675E', teeth: '#FFF9EE' };
const EYE_WHITE = '#FFFCF5';

// ---------------------------------------------------------------- tiny geometry kit
let _uid = 0;
const uid = p => `cw${p}${(++_uid).toString(36)}`;
const r1 = v => Math.round(v * 10) / 10;
const pt = p => `${r1(p[0])},${r1(p[1])}`;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ellD = (cx, cy, rx, ry) => `M${r1(cx - rx)},${r1(cy)}A${r1(rx)},${r1(ry)} 0 1 0 ${r1(cx + rx)},${r1(cy)}A${r1(rx)},${r1(ry)} 0 1 0 ${r1(cx - rx)},${r1(cy)}Z`;
const mirrorX = d => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, a, c) => `${r1(-parseFloat(a))},${c}`);
const line = (d, w = LW.mid, c = INK, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;

/** Tapered brush stroke along a cubic Bézier (the "inked" line): thin tips a·w / b·w, full width mid-stroke. */
export function brush(p0, p1, p2, p3, w, { a = .2, b = .2, fill = INK, n = 22, op = 1 } = {}) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, m = 1 - t;
    const x = m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0];
    const y = m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1];
    let dx = 3 * m * m * (p1[0] - p0[0]) + 6 * m * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    let dy = 3 * m * m * (p1[1] - p0[1]) + 6 * m * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    if (Math.abs(dx) + Math.abs(dy) < 1e-6) { dx = p3[0] - p0[0]; dy = p3[1] - p0[1]; }
    const l = Math.hypot(dx, dy) || 1, s = Math.pow(Math.sin(Math.PI * t), .55);
    const h = w * (t < .5 ? lerp(a, 1, s) : lerp(b, 1, s)) / 2;
    L.push([x - dy / l * h, y + dx / l * h]); R.push([x + dy / l * h, y - dx / l * h]);
  }
  return `<path d="M${L.map(pt).join('L')}L${R.reverse().map(pt).join('L')}Z" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
}
/** Quadratic brush (p0 → control c → p2) and straight brush. */
export const bq = (p0, c, p2, w, o) => brush(p0, [p0[0] + 2 / 3 * (c[0] - p0[0]), p0[1] + 2 / 3 * (c[1] - p0[1])], [p2[0] + 2 / 3 * (c[0] - p2[0]), p2[1] + 2 / 3 * (c[1] - p2[1])], p2, w, o);
export const bl = (p0, p2, w, o) => bq(p0, [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2], p2, w, o);

/** Light from top-left: everything of shape d NOT covered by d shifted by (dx,dy) gets `color` (use inside a clip of d). */
function crescent(d, dx, dy, color, op = 1) {
  const id = uid('m');
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-3000" y="-3000" width="6000" height="6000"><rect x="-3000" y="-3000" width="6000" height="6000" fill="#fff"/><path d="${d}" transform="translate(${dx},${dy})" fill="#000"/></mask>` +
    `<rect x="-3000" y="-3000" width="6000" height="6000" fill="${color}"${op < 1 ? ` opacity="${op}"` : ''} mask="url(#${id})"/>`;
}
/** A filled, cel-shaded, outlined shape. `shade` markup is clipped to the shape. */
function part(d, fill, shade = '', { sw = LW.out, stroke = INK } = {}) {
  const id = uid('c');
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fill}"/>` +
    (shade ? `<g clip-path="url(#${id})">${shade}</g>` : '') +
    (sw ? `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` : '');
}
/** Ink-then-fill union: thick ink pass for every item, then every fill — seams between items vanish. */
function union(items, sw = LW.out) {
  let ink = '', fill = '';
  for (const it of items) {
    if (it.w) {
      ink += `<path d="${it.d}" fill="none" stroke="${INK}" stroke-width="${it.w + 2 * sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      fill += `<path d="${it.d}" fill="none" stroke="${it.fill}" stroke-width="${it.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
      ink += `<path d="${it.d}" fill="${INK}" stroke="${INK}" stroke-width="${2 * sw}" stroke-linejoin="round"/>`;
      fill += `<path d="${it.d}" fill="${it.fill}"/>`;
    }
  }
  return ink + fill;
}
/** Tube limb (sleeve) through points with a cel-shade crescent on the lower-right. */
function limb(pts, w, C, { sw = LW.out } = {}) {
  const d = 'M' + pts.map(pt).join('L'), id = uid('l');
  const st = (c, ww, tr = '') => `<path d="${d}"${tr} fill="none" stroke="${c}" stroke-width="${ww}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return st(INK, w + 2 * sw) + st(C.base, w) +
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-3000" y="-3000" width="6000" height="6000">${st('#fff', w)}</mask>` +
    `<g mask="url(#${id})">${st(C.shade, w + 4)}${st(C.base, w, ` transform="translate(${r1(-w * .3)},${r1(-w * .22)})"`)}</g>`;
}

// ---------------------------------------------------------------- shared defs
/** Filters used by the cast. wobble = displacement in px (≈2–3.5 reads hand-drawn without boiling). */
export function charDefs({ wobble = 2.8, freq = .032, seed = 7 } = {}) {
  return `<filter id="cw-wob" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="${wobble}" xChannelSelector="R" yChannelSelector="G"/></filter>` +
    `<linearGradient id="cw-glow" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#8FD6FF" stop-opacity=".55"/><stop offset=".55" stop-color="#8FD6FF" stop-opacity=".18"/><stop offset="1" stop-color="#8FD6FF" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="cw-halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#A8E2FF" stop-opacity=".55"/><stop offset=".5" stop-color="#8FD6FF" stop-opacity=".2"/><stop offset="1" stop-color="#8FD6FF" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="cw-gloom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55628C" stop-opacity=".55"/><stop offset="1" stop-color="#55628C" stop-opacity="0"/></linearGradient>`;
}

// ---------------------------------------------------------------- expressions
const bb = (y = 0, inn = 0, out = 0, arch = 4) => ({ y, in: inn, out, arch });
const BASE = {
  brow: [bb(), bb()], lid: [.12, .12], low: [0, 0], slant: [0, 0], look: [0, 0], pupil: 1, shine: 1,
  mouth: { open: 0, smile: .15, width: 1, skew: 0, shape: 'std', teeth: 1 },
  fx: { bags: 0, sweat: 0, twitch: 0, twitchSide: 1, blush: 0, glow: 0, glint: 0, gloom: 0 },
  tilt: 0,
};
/** Generic expression presets (merged over each character's resting face). */
export const EXPR = {
  neutral: {},
  exhausted: { lid: [.52, .56], slant: [.5, .5], low: [.06, .06], look: [0, .3], pupil: .9, brow: [bb(6, -12, 6, 2), bb(6, -12, 6, 2)], mouth: { open: .2, smile: -.4, width: .78 }, fx: { bags: 1, glow: 1, sweat: 1 }, tilt: 5 },
  deadStare: { lid: [.2, .2], low: [.12, .12], slant: [0, 0], look: [0, 0], pupil: .3, shine: 0, brow: [bb(2, 0, 0, 0), bb(2, 0, 0, 0)], mouth: { open: 0, smile: -.05, width: .6 }, fx: { bags: 1, gloom: 1 }, tilt: 0 },
  twitch: { lid: [.2, .38], low: [.12, .46], slant: [0, -.2], pupil: .3, shine: 0, brow: [bb(2, 0, 0, 0), bb(-6, 9, -12, -3)], mouth: { open: 0, smile: -.15, width: .72, skew: .55, shape: 'wavy' }, fx: { bags: 1, twitch: 1, twitchSide: 1 }, tilt: -2 },
  smugSip: { lid: [.48, .48], low: [.2, .2], slant: [-.2, -.2], look: [.7, -.05], brow: [bb(-14, 0, -10, 9), bb(0, 5, 0, 2)], mouth: { shape: 'sip' }, tilt: -4 },
  // EP01 final line «عادي أقولك ملاحظاتي ولا تتحسس؟»: smug half-lids, one brow up, small closed smirk, eyes on Hamoud
  smugAsk: { lid: [.46, .46], low: [.2, .2], slant: [-.18, -.18], look: [.62, .05], brow: [bb(-17, 0, -11, 7), bb(2, 5, 1, 1)], mouth: { open: 0, smile: .42, width: .78, skew: .5 }, tilt: -4 },
  innocent: { lid: [.04, .04], low: [0, 0], slant: [-.05, -.05], look: [.55, -.28], pupil: 1.1, brow: [bb(-18, -10, 2, 6), bb(-18, -10, 2, 6)], mouth: { open: .8, smile: .35, width: 1.02 }, tilt: 6 },
  ambiguous: { lid: [.42, .42], low: [.2, .2], slant: [-.12, -.12], look: [0, 0], brow: [bb(-6, 2, -2, 3), bb(-1, 1, 0, 3)], mouth: { smile: .75, width: 1.3, skew: .3 }, fx: { glint: 1 }, tilt: -3 },
  sideEyeTired: { lid: [.46, .5], slant: [.35, .35], low: [.08, .08], look: [-.8, .1], pupil: .7, brow: [bb(4, -4, 4, 1), bb(2, -2, 6, 1)], mouth: { open: 0, smile: -.12, width: .62 }, fx: { bags: 1, glow: .6 }, tilt: -3 },
  eager: { lid: [-.1, -.1], low: [0, 0], pupil: 1.12, look: [0, -.3], brow: [bb(-18, -5, 0, 8), bb(-18, -5, 0, 8)], mouth: { open: .62, smile: .85, width: 1.05 }, fx: { blush: .7 }, tilt: 4 },
};
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(a, b) {
  if (!b) return a;
  const o = { ...a };
  for (const k in b) o[k] = isObj(b[k]) && isObj(a[k]) ? merge(a[k], b[k]) : b[k];
  return o;
}
function resolveX(rest, expr) { return merge(merge(BASE, rest), typeof expr === 'string' ? (EXPR[expr] || {}) : (expr || {})); }
/** Interpolate two expression objects (numbers lerp, everything else switches at k = .5). */
export function mixExpr(a, b, k) {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, k);
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mixExpr(v, b[i], k));
  if (isObj(a) && isObj(b)) { const o = {}; for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = key in a && key in b ? mixExpr(a[key], b[key], k) : (key in b ? b[key] : a[key]); return o; }
  return k < .5 ? a : b;
}
/** Resolved expression for a character (useful to build keyframes for mixExpr). */
export function exprFor(char, expr) { return resolveX(REST[char] || {}, expr); }

// ---------------------------------------------------------------- face parts
// Eyes: no lash flicks and no wing — the upper-lid line is a plain, evenly tapered stroke clipped to the eye,
// so every face reads by its lids/brows/mouth (the behaviour), never by eye make-up.
function eyeSVG(F, X, i) {
  const s = i ? 1 : -1, E = F.eye, cx = s * E.x, cy = E.y, rx = E.rx, ry = E.ry;
  const lidV = X.lid[i], sl = X.slant[i];
  const lowV = Math.max(X.low[i], (lidV - .8) / .2 * .25);
  const glow = X.fx.glow || 0;
  const cid = uid('e'), cid2 = uid('e');
  const ell = ellD(cx, cy, rx, ry);
  const yT = cy - ry + 1.5 * ry * lidV;
  const sag = ry * .34 * (1 - clamp(lidV)) + 1.5;
  const o = [cx + s * rx * 1.35, yT + sl * ry * .5], n = [cx - s * rx * 1.35, yT - sl * ry * .5];
  const cU = [cx, yT + 2 * sag];
  const lidD = `M${r1(n[0])},${r1(cy - ry - 40)}L${r1(o[0])},${r1(cy - ry - 40)}L${pt(o)}Q${pt(cU)} ${pt(n)}Z`;
  const yB = cy + ry - 2 * ry * lowV, hump = ry * .42 * clamp(lowV * 3);
  const lowD = `M${r1(n[0])},${r1(cy + ry + 40)}L${r1(o[0])},${r1(cy + ry + 40)}L${r1(o[0])},${r1(yB)}Q${r1(cx)},${r1(yB - 2 * hump)} ${r1(n[0])},${r1(yB)}Z`;
  // how open the slit is at the centre (fraction of eye height). A (nearly) shut eye drops the eyeball outline
  // above/below the lids, so it never reads as an empty ring drawn on the skin.
  const slit = ((yB - hump) - (yT + sag)) / (2 * ry), shut = clamp((.18 - slit) / .14);
  const px = cx + X.look[0] * rx * .45, py = cy + X.look[1] * ry * .4, pr = rx * .54 * X.pupil;
  let p = `<circle cx="${r1(px)}" cy="${r1(py)}" r="${r1(pr)}" fill="#3A2216"/><circle cx="${r1(px)}" cy="${r1(py)}" r="${r1(pr * .56)}" fill="#0E0806"/>`;
  if (X.shine && pr > 6) p += `<circle cx="${r1(px - pr * .34)}" cy="${r1(py - pr * .38)}" r="${r1(pr * .3)}" fill="#fff"/><circle cx="${r1(px + pr * .34)}" cy="${r1(py + pr * .3)}" r="${r1(pr * .13)}" fill="#fff"/>`;
  // screen glow = one small cool catchlight only; the whites and the brown iris keep their colour
  if (glow && pr > 6) p += `<rect x="${r1(px - pr * .16)}" y="${r1(py - pr * .5)}" width="${r1(pr * .46)}" height="${r1(pr * .3)}" rx="2" fill="#D6F3FF" opacity="${(.9 * Math.min(1, glow)).toFixed(2)}"/>`;
  const whiteOp = 1 - clamp((shut - .6) / .4);   // a fully shut eye is skin between the two lid lines
  let svg = `<clipPath id="${cid}"><path d="${ell}"/></clipPath><path d="${ell}" fill="${whiteOp < 1 ? F.skin.base : EYE_WHITE}"/>`;
  if (whiteOp > 0 && whiteOp < 1) svg += `<path d="${ell}" fill="${EYE_WHITE}" opacity="${whiteOp.toFixed(2)}"/>`;
  svg += `<g clip-path="url(#${cid})">${lidV < .98 && whiteOp > 0 ? p : ''}<path d="${lidD}" fill="${F.skin.base}"/><path d="${lowD}" fill="${F.skin.base}"/>`;
  if (glow) {   // the lids take the same screen-glow wash as the face, so they don't read as a different colour
    const lc = uid('e');
    svg += `<clipPath id="${lc}"><path d="${lidD}"/><path d="${lowD}"/>${whiteOp < 1 ? `<path d="${ell}"/>` : ''}</clipPath><g clip-path="url(#${lc})">${glowWash(glow)}</g>`;
  }
  svg += `</g>`;
  if (shut < 1) svg += line(ell, LW.in, INK, shut > 0 ? ` opacity="${r1(1 - shut)}"` : '');
  if (shut > 0) {   // keep only the outline that borders the visible slit
    const mid = uid('e');
    svg += `<mask id="${mid}" maskUnits="userSpaceOnUse" x="${r1(cx - rx * 2)}" y="${r1(cy - ry * 3)}" width="${r1(rx * 4)}" height="${r1(ry * 6)}">` +
      `<rect x="${r1(cx - rx * 2)}" y="${r1(cy - ry * 3)}" width="${r1(rx * 4)}" height="${r1(ry * 6)}" fill="#fff"/><path d="${lidD}" fill="#000"/><path d="${lowD}" fill="#000"/></mask>` +
      `<g mask="url(#${mid})">${line(ell, LW.in)}</g>`;
  }
  svg += `<clipPath id="${cid2}"><path d="${ellD(cx, cy, rx * 1.05, ry * 1.1)}"/></clipPath><g clip-path="url(#${cid2})">${bq(n, cU, o, F.lash || 4.2, { a: .5, b: .6 })}`;
  if (lowV > .04) svg += bq([n[0], yB], [cx, yB - 2 * hump], [o[0], yB], 3, { a: .3, b: .5 });
  svg += `</g>`;
  const bags = (X.fx.bags || 0) * (1 - .45 * shut);   // lighter bags under a shut eye (never a "black eye")
  if (bags > .02) {
    svg += `<path d="M${r1(cx - rx * .85)},${r1(cy + ry * .92)}Q${r1(cx)},${r1(cy + ry * 1.62)} ${r1(cx + rx * .9)},${r1(cy + ry * .9)}Q${r1(cx)},${r1(cy + ry * 1.25)} ${r1(cx - rx * .85)},${r1(cy + ry * .92)}Z" fill="#7A5A78" opacity="${r1(.28 * bags)}"/>`;
    svg += bq([cx - s * rx * .75, cy + ry * 1.12], [cx, cy + ry * 1.55], [cx + s * rx * .85, cy + ry * 1.02], 3, { a: .2, b: .2, op: .75 * bags });
    svg += bq([cx - s * rx * .3, cy + ry * 1.5], [cx + s * rx * .2, cy + ry * 1.7], [cx + s * rx * .65, cy + ry * 1.38], 2.4, { a: .2, b: .2, op: .55 * bags });
  }
  return svg;
}
function browSVG(F, X, i) {
  const s = i ? 1 : -1, B = X.brow[i], G = F.brow;
  const cx = s * G.x, cy = G.y + B.y;
  const inner = [cx - s * G.len / 2, cy + B.in], outer = [cx + s * G.len / 2, cy + B.out];
  const ak = G.archK ?? 1;   // < 1 = flatter brow shape for this character (expressions keep their relative arch)
  const c = [cx + s * 2, (inner[1] + outer[1]) / 2 - B.arch * 2 * ak];
  let svg = bq(inner, c, outer, G.w, { a: G.taperIn ?? .8, b: G.taperOut ?? .28, fill: G.color });
  if (G.bushy) for (let k = 0; k < 4; k++) {   // a few stray hairs for bushy brows
    const t = .15 + k * .22, x = lerp(inner[0], outer[0], t), y = lerp(inner[1], outer[1], t) - B.arch * 2 * ak * Math.sin(Math.PI * t) * .9;
    svg += bq([x, y - G.w * .2], [x + s * 6, y - G.w * .7], [x + s * 12, y - G.w * .55 - (k % 2) * 3], 3.2, { a: .9, b: .1, fill: G.color });
  }
  svg += bq([inner[0] + s * 2, inner[1] + G.w * .28], [c[0], c[1] + G.w * .3], [outer[0] - s * 4, outer[1] + G.w * .12], 2, { a: .3, b: .1, fill: INK, op: .55 });
  return svg;
}
function mouthSVG(F, X) {
  const M = X.mouth, my = F.mouth.y, w = F.mouth.w * M.width, sm = M.smile, sk = M.skew, op = M.open;
  const L = [-w / 2, my - sm * w * .17 + sk * w * .07], R = [w / 2, my - sm * w * .17 - sk * w * .15];
  if (M.shape === 'sip') {   // pursed lips around a straw
    const rx = w * .17, ry = w * .14;
    return `<path d="${ellD(4, my, rx, ry)}" fill="${MOUTH.in}" stroke="${INK}" stroke-width="${LW.mid}"/>` +
      bq([-rx - 6, my - 3], [-rx - 12, my + 4], [-rx - 6, my + 10], 2.6, { a: .2, b: .2 }) +
      bq([rx + 12, my - 4], [rx + 18, my + 3], [rx + 13, my + 10], 2.6, { a: .2, b: .2 });
  }
  if (M.shape === 'wavy') {  // tense squiggle
    const n = 6; let d = `M${pt(L)}`;
    for (let k = 1; k <= n; k++) {
      const t0 = (k - .5) / n, t1 = k / n, amp = (k % 2 ? -1 : 1) * 7 * (1 - Math.abs(t0 - .5));
      d += ` Q${r1(lerp(L[0], R[0], t0))},${r1(lerp(L[1], R[1], t0) + amp * 2)} ${r1(lerp(L[0], R[0], t1))},${r1(lerp(L[1], R[1], t1))}`;
    }
    return line(d, 5.2);
  }
  if (op < .04) {
    const c = [sk * w * .12, my + sm * w * .32 - Math.abs(sk) * w * .05];
    let s = bq(L, c, R, 6.4, { a: .4, b: .4 });
    if (sm > .3 || sk > .2) s += bq([R[0] - 3, R[1] - 6], [R[0] + 6, R[1] - 1], [R[0] + 2, R[1] + 8], 3, { a: .2, b: .3 });
    if (sm > .45) s += bq([L[0] + 3, L[1] - 6], [L[0] - 6, L[1] - 1], [L[0] - 2, L[1] + 8], 3, { a: .2, b: .3 });
    return s;
  }
  const h = w * .62 * op, id = uid('o');
  const cu = [sk * w * .08, my + sm * w * .24 - h * .12];
  const cl = [sk * w * .05, my + sm * w * .26 + h * 1.55];
  const d = `M${pt(L)}Q${pt(cu)} ${pt(R)}Q${pt(cl)} ${pt(L)}Z`;
  const midTop = (L[1] + R[1]) / 4 + cu[1] / 2, midBot = (L[1] + R[1]) / 4 + cl[1] / 2;
  let s = `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${MOUTH.in}"/><g clip-path="url(#${id})">`;
  if (M.teeth) s += `<rect x="${r1(-w)}" y="${r1(midTop - 20)}" width="${r1(w * 2)}" height="${r1(20 + (midBot - midTop) * .24)}" fill="${MOUTH.teeth}"/>`;
  s += `<ellipse cx="${r1(sk * w * .05)}" cy="${r1(midBot + 2)}" rx="${r1(w * .3)}" ry="${r1((midBot - midTop) * .42)}" fill="${MOUTH.tongue}"/></g>`;
  s += `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${LW.mid + .6}" stroke-linejoin="round"/>`;
  s += bq([L[0] - 4, L[1] - 3], [L[0] - 9, L[1] + 3], [L[0] - 5, L[1] + 9], 2.6, { a: .3, b: .2 });
  return s;
}
/** Laptop-screen glow over skin (head coordinates): a gentle cool wash from below, capped at .5. */
function glowWash(g) {
  const k = Math.min(1, g);
  return `<rect x="-200" y="-200" width="400" height="400" fill="url(#cw-glow)" opacity="${(.5 * k).toFixed(3)}"/><rect x="-200" y="-200" width="400" height="400" fill="#7FC4F0" opacity="${(.05 * k).toFixed(3)}"/>`;
}
/** Face overlays inside the head clip: glow wash, gloom lines, blush. */
function faceWash(F, X, d) {
  let s = '';
  const g = X.fx.glow || 0, gl = X.fx.gloom || 0, bl2 = X.fx.blush || 0;
  if (g) s += glowWash(g);   // gentle, so the skin tone barely shifts between beats
  if (gl) {
    s += `<rect x="-200" y="-200" width="400" height="${r1(232 + F.eye.y)}" fill="url(#cw-gloom)" opacity="${gl}"/>`;
  }
  if (bl2) for (const sx of [-1, 1]) {
    const cx = sx * (F.eye.x + 8), cy = F.eye.y + F.eye.ry + 20;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="20" ry="10" fill="${F.skin.blush}" opacity="${r1(.55 * bl2)}"/>`;
    for (let k = 0; k < 3; k++) s += bl([cx - 10 + k * 8, cy + 5], [cx - 4 + k * 8, cy - 5], 2.4, { fill: '#B4523F', op: .7 * bl2 });
  }
  return s;
}
/** Effects drawn on top of the face (outside the head clip). */
function faceFX(F, X) {
  let s = '';
  if (X.fx.sweat) {
    const [x, y] = F.sweat || [F.eye.x + 52, -70], k = X.fx.sweat;
    s += `<path d="M${x},${y - 26 * k} C${x + 13 * k},${y - 4 * k} ${x + 14 * k},${y + 14 * k} ${x},${y + 15 * k} C${x - 14 * k},${y + 14 * k} ${x - 13 * k},${y - 4 * k} ${x},${y - 26 * k}Z" fill="#BDE7FF" stroke="${INK}" stroke-width="2.6"/>` +
      `<ellipse cx="${r1(x - 4 * k)}" cy="${r1(y + 4 * k)}" rx="${r1(3 * k)}" ry="${r1(5 * k)}" fill="#fff"/>`;
  }
  if (X.fx.gloom) {   // manga "gloom" lines over the brow line (drawn on top of hair)
    const gl = X.fx.gloom;
    for (let k = 0; k < 7; k++) { const x = -66 + k * 22; s += bl([x, -100 + (k % 2) * 8], [x, -40 - (k % 2) * 10 - (k % 3) * 4], 3, { a: 1, b: .1, fill: '#6676A8', op: .75 * gl }); }
  }
  if (X.fx.twitch) {
    const i = X.fx.twitchSide ?? 1, sx = i ? 1 : -1, cx = sx * F.eye.x, cy = F.eye.y, k = X.fx.twitch;
    for (const a of [-38, -8, 22]) {
      const r = a * Math.PI / 180, ox = cx + sx * F.eye.rx * 1.25, oy = cy;
      const d0 = F.eye.rx * .55, d1 = F.eye.rx * (1.05 + .25 * k);
      s += bl([ox + sx * Math.cos(r) * d0, oy + Math.sin(r) * d0], [ox + sx * Math.cos(r) * d1, oy + Math.sin(r) * d1], 4, { a: .6, b: .2 });
    }
  }
  return s;
}
function faceSVG(F, X, part = 'all') {
  const upper = (F.under ? F.under(X) : '') + eyeSVG(F, X, 0) + eyeSVG(F, X, 1);
  const lower = (F.nose ? F.nose(X) : '') + mouthSVG(F, X) + (F.over ? F.over(X) : '');
  const brows = browSVG(F, X, 0) + browSVG(F, X, 1) + (F.top ? F.top(X) : '');
  if (part === 'upper') return upper + brows;
  if (part === 'lower') return lower;
  return upper + lower + brows;
}
/** Head = ears (behind) + skin with cel shade (+ cast shadow + wash) + face + hair/headwear on top. */
function headSVG(F, X, { d, behind = '', ears = '', cast = '', inner = '', front = '' }) {
  const id = uid('h');
  const base = behind + ears + `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${F.skin.base}"/>` +
    `<g clip-path="url(#${id})">${crescent(d, -20, -16, F.skin.shade)}${cast}${inner}${faceWash(F, X, d)}</g>` + line(d, LW.out);
  // F.late: nose/mouth/moustache are drawn after `front` (e.g. over a full beard)
  return F.late ? base + faceSVG(F, X, 'upper') + front + faceSVG(F, X, 'lower') + faceFX(F, X)
    : base + faceSVG(F, X) + front + faceFX(F, X);
}
function ear(x, y, s, S, { rx = 19, ry = 28 } = {}) {
  const d = ellD(x, y, rx, ry);
  return part(d, S.base, `<path d="${ellD(x + s * 4, y + 3, rx, ry)}" fill="${S.shade}"/>`, { sw: LW.mid + .6 }) +
    bq([x + s * 8, y - ry * .55], [x - s * 6, y - ry * .2], [x + s * 4, y + ry * .55], 3.2, { a: .3, b: .3 }) +
    bq([x + s * 2, y - ry * .05], [x - s * 4, y + ry * .1], [x + s * 6, y + ry * .3], 2.4, { a: .3, b: .3, op: .7 });
}
function neck(S, x0, x1, top, bot) {
  const d = `M${x0},${top}L${x0 - 2},${bot}Q0,${bot + 12} ${x1 + 2},${bot}L${x1},${top}Z`;
  return part(d, S.base, `<path d="M${x0 - 10},${top}L${x1 + 10},${top}L${x1 + 10},${top + 40}Q0,${top + 64} ${x0 - 10},${top + 40}Z" fill="${S.shade}"/>`, { sw: LW.mid + .6 });
}
function wrap(inner, o, defaults = {}) {
  const { x = 0, y = 0, scale = 1, lean = 0, flip = false, wobble = true } = { ...defaults, ...o };
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${flip ? -scale : scale},${scale}) rotate(${lean})"${wobble ? ' filter="url(#cw-wob)"' : ''}>${inner}</g>`;
}
const pick = (o, base, front) => (o.only === 'front' ? front : o.only === 'back' ? base : base + front);

// ---------------------------------------------------------------- hands & props
/** Open hand, palm to viewer, wrist at (x,y), fingers up. thumb +1 = thumb on screen-right. */
export function handOpen(S, { x = 0, y = 0, rot = 0, sc = 1, thumb = 1 } = {}) {
  const f = [[-19, -50, -25, -90], [-6, -54, -8, -103], [7, -54, 9, -100], [19, -50, 25, -84]];
  const items = f.map(([a, b, c, d]) => ({ d: `M${a},${b}L${c},${d}`, w: 14.5, fill: S.base }));
  items.push({ d: 'M22,-20 L44,-48', w: 16, fill: S.base });
  items.push({ d: 'M-27,-58 C-31,-38 -29,-12 -19,6 L19,6 C29,-12 31,-38 27,-58 Z', fill: S.base });
  let s = union(items, LW.mid);
  s += `<path d="M-14,-6 C-2,4 12,2 20,-10 C24,-28 22,-44 14,-52 C26,-36 24,-12 10,-2 C2,4 -8,2 -14,-6Z" fill="${S.shade}" opacity=".7"/>`;
  for (const [a, b] of [[-12.5, -54], [.5, -55], [13, -54]]) s += bl([a, b + 4], [a + (a < 0 ? -1.5 : 1.5), b - 14], 2.6, { a: .2, b: .5 });
  s += bq([-16, -30], [-4, -22], [10, -34], 2.2, { a: .2, b: .2, op: .6 });
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot}) scale(${thumb * sc},${sc})">${s}</g>`;
}
/** Fingers wrapped around something (cup, strap), seen from the front. Back of hand on +x side (mirror −1 flips). */
export function handGrip(S, { x = 0, y = 0, rot = 0, sc = 1, mirror = 1, len = [44, 47, 43, 34] } = {}) {
  const ys = [-23, -7, 9, 24];
  const items = ys.map((yy, k) => ({ d: `M24,${yy}L${24 - len[k]},${yy + 1}`, w: 15.5, fill: S.base }));
  items.unshift({ d: 'M20,-40 C44,-42 54,-14 52,10 C50,32 40,42 22,40 Z', fill: S.base });
  let s = union(items, LW.mid);
  s += `<path d="M30,-36 C48,-30 52,-6 50,12 C48,30 40,38 26,38 C40,26 42,-10 30,-36Z" fill="${S.shade}"/>`;
  for (let k = 0; k < 3; k++) s += bl([24 - len[k + 1] + 8, ys[k] + 8.5], [20, ys[k] + 8], 2.4, { a: .3, b: .5 });
  for (let k = 0; k < 4; k++) s += bq([24 - len[k] + 2, ys[k] - 4], [24 - len[k] - 2, ys[k] + 1], [24 - len[k] + 3, ys[k] + 5], 2, { a: .4, b: .4, op: .6 });
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot}) scale(${mirror * sc},${sc})">${s}</g>`;
}
/** Iced latte in a clear cup with condensation and a lime straw. (x,y) = cup centre. strawTip in cup-local coords. */
export function icedCoffee({ x = 0, y = 0, sc = 1, rot = 0, strawTip = [26, -156], seed = 3 } = {}) {
  const id = uid('k');
  const body = 'M-47,-76 L47,-76 L36,80 Q0,90 -36,80 Z';
  // one straight straw: base B inside the cup, crossing the lid at C, ending at the tip T
  const T = strawTip, B = [clamp(-T[0] * .3, -26, 26), 44], k = (-84 - B[1]) / (T[1] - B[1]), C = [B[0] + k * (T[0] - B[0]), -84];
  let s = `<clipPath id="${id}"><path d="${body}"/></clipPath>`;
  s += `<path d="${body}" fill="#F3ECE2" opacity=".55"/>`;
  s += `<g clip-path="url(#${id})">` +
    `<path d="M-50,-58 Q-22,-50 0,-57 Q24,-64 50,-56 L50,95 L-50,95Z" fill="#9A6440"/>` +
    `<path d="M-50,10 Q-18,-6 4,8 Q24,20 50,2 L50,95 L-50,95Z" fill="#E8CFAE"/>` +
    bq([-30, 4], [-6, -22], [18, -6], 7, { fill: '#C79A72', op: .9 }) + bq([-6, 24], [14, 6], [34, 16], 5, { fill: '#C79A72', op: .8 }) +
    `<path d="M${pt(B)}L${pt(C)}" stroke="${BRAND.lime}" stroke-width="10" opacity=".55" stroke-linecap="round"/>` +
    [[-22, -44, 26, -12], [14, -36, 24, 14], [-8, -16, 22, 8]].map(([cx, cy, sz, r]) =>
      `<rect x="${cx - sz / 2}" y="${cy - sz / 2}" width="${sz}" height="${sz}" rx="6" transform="rotate(${r} ${cx} ${cy})" fill="#F7EEE4" opacity=".55" stroke="#fff" stroke-width="2"/>`).join('') +
    `<path d="M-40,-70 L-30,74" stroke="#fff" stroke-width="9" opacity=".55" stroke-linecap="round"/>` +
    `<path d="M30,-66 L24,70" stroke="#2A1E18" stroke-width="6" opacity=".12" stroke-linecap="round"/>`;
  let a = seed * 9301 + 49297;   // condensation (deterministic)
  const rnd = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 16; k++) {
    const dx = -40 + rnd() * 76, dy = -52 + rnd() * 124, r = 2 + rnd() * 3.4;
    s += `<ellipse cx="${r1(dx)}" cy="${r1(dy)}" rx="${r1(r * .8)}" ry="${r1(r)}" fill="#fff" opacity=".85"/><path d="M${r1(dx - r * .7)},${r1(dy + r * .4)} Q${r1(dx)},${r1(dy + r * 1.3)} ${r1(dx + r * .7)},${r1(dy + r * .4)}" fill="none" stroke="#5A3A26" stroke-width="1.2" opacity=".55"/>`;
  }
  s += `<path d="M-14,-30 Q-15,10 -12,46" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/><path d="M20,-8 Q21,30 19,58" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>`;
  s += `</g>${line(body, LW.mid + .4)}`;
  // lid
  s += part('M-53,-77 Q0,-94 53,-77 L51,-68 Q0,-80 -51,-68 Z', '#FFFFFF', `<rect x="-60" y="-80" width="120" height="14" fill="#E3DED6" transform="translate(0,6)"/>`, { sw: LW.mid });
  s += union([{ d: `M${pt(C)}L${pt(T)}`, w: 10, fill: BRAND.lime }], LW.in + .3);
  s += bl([C[0] - 2, C[1] - 4], [T[0] - 2, T[1] + 6], 2.4, { fill: '#fff', op: .6 });
  return `<g transform="translate(${r1(x)},${r1(y)}) rotate(${rot}) scale(${sc})">${s}</g>`;
}
/** Back of a laptop lid (screen facing the characters). (x,y) = bottom centre.
 *  stickers: true (default layout) | false | { s404, palm, cup } each [fx, fy, scale] in lid fractions, or null to drop one. */
export function laptopBack({ x = 0, y = 0, w = 330, h = 220, sc = 1, glow = 1, stickers = true } = {}) {
  const lid = `M${-w / 2 + 6},${-h} L${w / 2 - 6},${-h} Q${w / 2},${-h} ${w / 2},${-h + 8} L${w / 2 + 4},-6 Q${w / 2 + 4},0 ${w / 2 - 4},0 L${-w / 2 + 4},0 Q${-w / 2 - 4},0 ${-w / 2 - 4},-6 L${-w / 2},${-h + 8} Q${-w / 2},${-h} ${-w / 2 + 6},${-h}Z`;
  let s = '';
  if (glow) s += `<ellipse cx="0" cy="${-h}" rx="${w * .75}" ry="${h * .55}" fill="url(#cw-halo)" opacity="${glow}"/>`;
  s += part(lid, '#A9AEB3', `<path d="${lid}" transform="translate(${w * .07},${h * .06})" fill="#8E949A"/><rect x="${-w / 2}" y="${-h}" width="${w * .5}" height="${h}" fill="#BFC4C8" opacity=".55"/>`, { sw: LW.out });
  s += `<path d="M${-w / 2 + 8},${-h + 3} L${w / 2 - 8},${-h + 3}" stroke="#E8F7FF" stroke-width="3" opacity="${.8 * glow}"/>`;
  s += part(`M${-w / 2 - 10},0 L${w / 2 + 10},0 L${w / 2 + 4},12 L${-w / 2 - 4},12Z`, '#6E7479', '', { sw: LW.mid });
  if (stickers) {
    // "404" sticker (series tie-in), a palm sticker, a coffee-cup sticker
    const L = stickers === true ? {} : stickers;
    const at = (k, def) => (L[k] === null ? null : (L[k] || def));
    const place = (v, rot) => `transform="translate(${r1(w * v[0])},${r1(h * v[1])}) rotate(${rot}) scale(${v[2] ?? 1})"`;
    const p404 = at('s404', [-.18, -.52]), pPalm = at('palm', [.22, -.66]), pCup = at('cup', [.2, -.26]);
    if (p404) s += `<g ${place(p404, -8)}><rect x="-44" y="-26" width="88" height="52" rx="12" fill="${BRAND.ink}" stroke="${INK}" stroke-width="3"/><text x="0" y="12" text-anchor="middle" direction="ltr" font-family="JetBrains Mono, monospace" font-weight="800" font-size="32" fill="${BRAND.lime}">404</text></g>`;
    if (pPalm) s += `<g ${place(pPalm, 10)}><circle r="26" fill="#F2E3C4" stroke="${INK}" stroke-width="3"/><path d="M0,16 Q2,0 -1,-8" stroke="#7A4E2E" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-1,-8 Q-14,-14 -18,-2 M-1,-8 Q12,-16 18,-4 M-1,-8 Q-6,-20 4,-20" stroke="#3E7A4A" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>`;
    if (pCup) s += `<g ${place(pCup, -6)}><rect x="-22" y="-18" width="44" height="36" rx="8" fill="#E9A23B" stroke="${INK}" stroke-width="3"/><path d="M-8,-8 L-6,10 L6,10 L8,-8Z" fill="#fff" stroke="${INK}" stroke-width="2"/></g>`;
  }
  return `<g transform="translate(${r1(x)},${r1(y)}) scale(${sc})" filter="url(#cw-wob)">${s}</g>`;
}

// ---------------------------------------------------------------- resting faces
const REST = {
  hamoud: { lid: [.3, .32], slant: [.3, .3], brow: [bb(2, -5, 3, 3), bb(2, -5, 3, 3)], mouth: { smile: 0, width: .82 }, fx: { bags: .75 } },
  azooz: { lid: [.34, .34], low: [.1, .1], slant: [-.1, -.1], brow: [bb(-6, 0, -4, 6), bb(0, 3, 0, 3)], mouth: { smile: .35, width: .95, skew: .45 } },
  prof: { lid: [.3, .3], low: [.12, .12], brow: [bb(0, 2, 0, 3), bb(0, 2, 0, 3)], mouth: { smile: .3, width: 1 } },
  badr: { lid: [.02, .02], pupil: 1.08, brow: [bb(-8, -2, 0, 6), bb(-8, -2, 0, 6)], mouth: { smile: .55, width: .9 }, look: [0, -.05] },
};

// ================================================================ حمود — Hamoud
// The one who does all the work: slate hoodie, messy hair with a cowlick, stubble, permanent eye bags.
const HAM = {
  H: [0, -425],
  head: 'M0,-126C68,-126 114,-84 114,-14C114,52 88,106 0,124C-88,106 -114,52 -114,-14C-114,-84 -68,-126 0,-126Z',
  hair: 'M110,-8C118,-52 118,-96 104,-124Q126,-138 112,-160Q100,-178 76,-168Q68,-196 40,-188Q24,-212 2,-196Q-14,-222 -36,-200Q-62,-206 -76,-180Q-106,-184 -110,-152Q-132,-140 -120,-110C-126,-80 -124,-46 -112,-8L-102,-8C-100,-46 -96,-66 -84,-80Q-72,-58 -60,-74Q-46,-54 -30,-78Q-14,-58 2,-80Q18,-60 32,-80Q50,-62 62,-82Q80,-66 88,-82C98,-70 102,-44 100,-8Z',
  cowlick: 'M-6,-196Q-20,-236 10,-248Q0,-226 12,-198Z',
  torso: 'M-74,-298C-128,-294 -180,-280 -200,-242C-220,-204 -224,-110 -222,0L222,0C224,-110 220,-204 200,-242C180,-280 128,-294 74,-298Z',
  hoodBack: 'M-120,-290C-134,-352 -74,-376 0,-374C74,-376 134,-352 120,-290Z',
  collar: 'M-114,-298C-102,-262 -58,-238 0,-236C58,-238 102,-262 114,-298C88,-290 54,-268 0,-266C-54,-268 -88,-290 -114,-298Z',
};
const F_HAMOUD = {
  skin: SKIN.hamoud, eye: { x: 45, y: -2, rx: 25, ry: 29 }, lash: 4.4,
  brow: { x: 46, y: -50, len: 56, w: 13, color: HAIR.black },
  mouth: { y: 76, w: 62 }, sweat: [96, -66],
  nose: () => bq([-15, 30], [-2, 52], [14, 31], 4.6, { a: .3, b: .3 }) + bq([7, -2], [12, 12], [11, 22], 2.6, { a: .1, b: .5, op: .7 }) +
    `<path d="M-6,40 Q2,46 10,40" fill="none" stroke="${SKIN.hamoud.deep}" stroke-width="2.4" opacity=".6"/>`,
};
function stubble() {   // deterministic stipple along the jaw + upper lip
  let s = '', a = 17;
  const rnd = () => ((a = (a * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 90; k++) {
    const t = (.16 + rnd() * .68) * Math.PI, rr = .84 + rnd() * .15;
    const x = Math.cos(t) * 106 * rr, y = 10 + Math.sin(t) * 112 * rr;
    if (y < 66 || (Math.abs(x) < 36 && y < 100)) continue;
    s += `<circle cx="${r1(x)}" cy="${r1(y)}" r="1.5" fill="#3B3440" opacity=".3"/>`;
  }
  for (let k = 0; k < 16; k++) s += `<circle cx="${r1(-30 + rnd() * 60)}" cy="${r1(56 + rnd() * 8)}" r="1.6" fill="#3B3440" opacity=".4"/>`;
  return s;
}
export function makeHamoud(o = {}) {
  const X = resolveX(REST.hamoud, o.expr), S = SKIN.hamoud, C = CLOTH.hoodie, [hx, hy] = HAM.H;
  let b = '';
  b += part(HAM.hoodBack, C.shade, `<path d="${HAM.hoodBack}" transform="translate(-10,-14)" fill="${C.base}" opacity=".35"/>`);
  b += part(HAM.torso, C.base, crescent(HAM.torso, -40, -18, C.shade) +
    bq([-120, -300], [0, -250], [120, -300], 30, { fill: C.shade, op: .7 }) +
    `<path d="M-104,-104 Q0,-110 104,-104 L108,-92 Q0,-98 -108,-92Z" fill="${C.shade}"/>` +
    `<path d="M-200,-250 Q-150,-276 -100,-280" stroke="${C.hi}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".6"/>`);
  b += brush([-168, -238], [-178, -170], [-182, -80], [-180, 0], 4, { a: .1, b: .6 }) + brush([168, -238], [178, -170], [182, -80], [180, 0], 4, { a: .1, b: .6 });
  b += bq([-176, -150], [-158, -132], [-150, -100], 2.6, { op: .7 }) + bq([176, -170], [160, -150], [154, -118], 2.6, { op: .7 });
  b += line('M-128,0 L-104,-104 Q0,-110 104,-104 L128,0', LW.in + .4);
  b += line('M-112,-62 Q-60,-58 -40,-64 M112,-62 Q60,-58 40,-64', 2.2, INK, ' opacity=".5"');
  b += neck(S, -40, 40, -350, -280);
  b += part(HAM.collar, C.base, `<path d="${HAM.collar}" transform="translate(-8,-8)" fill="${C.shade}"/>`, { sw: LW.mid + .8 });
  for (const sx of [-1, 1]) {
    b += union([{ d: `M${sx * 24},-252 Q${sx * 30},-222 ${sx * 28},-186`, w: 6.5, fill: '#EDE7DA' }], LW.in);
    b += `<rect x="${sx * 28 - 4.5}" y="-190" width="9" height="16" rx="3" fill="${INK}"/>`;
  }
  const hair = HAM.hair;
  const head = headSVG(F_HAMOUD, X, {
    d: HAM.head,
    ears: ear(-112, 6, -1, S) + ear(112, 6, 1, S),
    // softer than Azooz's ghutra cast because the hair shadow covers more forehead: keeps the two faces close in value
    cast: `<path d="${hair}" transform="translate(6,13)" fill="${S.shade}" opacity=".7"/>`,
    inner: `<path d="M-108,16C-102,72 -60,118 0,126C60,118 102,72 108,16C94,62 60,90 38,96C30,78 -30,78 -38,96C-60,90 -94,62 -108,16Z" fill="#4E4A5A" opacity=".08"/>` + stubble(),
    front: part(hair, HAIR.black, `` +
      bq([-62, -172], [-30, -192], [0, -184], 7, { fill: HAIR.blackHi }) + bq([22, -178], [52, -182], [72, -160], 6, { fill: HAIR.blackHi }) +
      bq([-100, -150], [-96, -128], [-104, -108], 5, { fill: HAIR.blackHi }), { sw: LW.out }) +
      part(HAM.cowlick, HAIR.black, '', { sw: LW.mid + .6 }) +
      bq([-40, -112], [-30, -96], [-34, -82], 2.6, { fill: HAIR.blackHi }) + bq([30, -116], [40, -98], [34, -84], 2.6, { fill: HAIR.blackHi }),
  });
  b += `<g transform="translate(${hx},${hy}) rotate(${r1(X.tilt + (o.tilt || 0))})">${head}</g>`;
  return wrap(pick(o, b, ''), o);
}

// ================================================================ عزوز — Azooz
// Does nothing, has notes: white dishdasha, Kuwaiti-style ghutra + agal (one tail flipped back), sharp beard, iced latte.
const AZ = {
  H: [0, -452],
  head: 'M0,-122C62,-122 102,-82 102,-16C102,54 72,104 0,128C-72,104 -102,54 -102,-16C-102,-82 -62,-122 0,-122Z',
  ghBack: 'M-132,-128C-148,-50 -152,40 -160,120C-164,160 -168,190 -172,206L172,206C168,190 164,160 160,120C152,40 148,-50 132,-128Z',
  // face opening = one soft cloth curve over the forehead (small centre peak), rounded at the temples, inside the head line
  ghFront: 'M-99,-30C-100,-72 -78,-96 -40,-102Q-14,-105 0,-111Q14,-105 40,-102C78,-96 100,-72 99,-30C102,10 108,50 112,96C114,170 116,250 110,326L192,302C192,220 180,150 166,92C154,24 154,-58 140,-120C126,-174 68,-198 0,-198C-68,-198 -126,-174 -140,-120C-154,-58 -152,22 -160,96C-170,150 -194,178 -214,190C-178,204 -134,180 -114,124C-106,62 -102,10 -99,-30Z',
  torso: 'M-62,-318C-112,-306 -164,-292 -184,-252C-200,-216 -206,-120 -206,0L206,0C206,-120 200,-216 184,-252C164,-292 112,-306 62,-318Z',
  collar: 'M-46,-324Q0,-284 46,-324L49,-306Q0,-264 -49,-306Z',
};
const F_AZOOZ = {
  skin: SKIN.azooz, eye: { x: 42, y: -12, rx: 23, ry: 27 }, lash: 4.4,
  brow: { x: 44, y: -58, len: 58, w: 14.5, color: HAIR.black, taperIn: .92, taperOut: .5, archK: .5 },   // thick, flat, blunt
  mouth: { y: 80, w: 58 },
  nose: () => brush([5, -20], [10, 4], [15, 22], [15, 34], 3, { a: .1, b: .9, op: .8 }) + bq([15, 34], [6, 46], [-10, 38], 4.4, { a: .9, b: .2 }),
  under: () => '',
  over: X => {   // mustache sits over the upper lip
    const sip = X.mouth.shape === 'sip';
    const lift = X.mouth.open * 6 + (X.mouth.smile > 0 ? X.mouth.smile * 3 : 0);
    const y = 60 - lift;
    return `<path d="M${sip ? -30 : -34},${y + 2}Q-18,${y - 10} 0,${y - 4}Q18,${y - 10} ${sip ? 32 : 34},${y + 2}Q${sip ? 26 : 30},${y + 8} 18,${y + 6}Q0,${y + 2} -18,${y + 6}Q-30,${y + 8} ${sip ? -30 : -34},${y + 2}Z" fill="${HAIR.black}"/>`;
  },
};
function azoozBeard() {
  return brush([-98, -10], [-98, 48], [-66, 104], [0, 124], 16, { a: .3, b: 1, fill: HAIR.black }) +
    brush([98, -10], [98, 48], [66, 104], [0, 124], 16, { a: .3, b: 1, fill: HAIR.black }) +
    `<path d="M-30,98Q0,92 30,98L38,122Q0,140 -38,122Z" fill="${HAIR.black}"/>` +
    bl([-34, 64], [-31, 100], 7, { a: .5, b: 1, fill: HAIR.black }) + bl([34, 64], [31, 100], 7, { a: .5, b: 1, fill: HAIR.black });
}
function azoozArm(pose, S) {
  const T = CLOTH.thobe;
  if (pose === 'sip') {
    const cup = [62, -276];
    return limb([[150, -262], [214, -150], [104, -246]], 58, T) + cuff([104, -246], [214, -150]) +
      icedCoffee({ x: cup[0], y: cup[1], strawTip: [-60, -96], rot: -4 }) + handGrip(S, { x: cup[0] + 22, y: cup[1] + 14, sc: .95 });
  }
  const cup = [98, -196];  // 'hold' (default): cup at chest
  const hold = limb([[150, -262], [200, -114], [132, -166]], 58, T) + cuff([132, -166], [200, -114]) +
    icedCoffee({ x: cup[0], y: cup[1], rot: -3 }) + handGrip(S, { x: cup[0] + 20, y: cup[1] + 16, sc: .95 });
  if (pose === 'talk') {     // cup at chest + the other palm up: "I'm just saying…"
    return limb([[-150, -262], [-228, -124], [-196, -214]], 58, T) + cuff([-196, -214], [-228, -124]) +
      handOpen(S, { x: -194, y: -226, rot: -16, sc: .95, thumb: 1 }) + hold;
  }
  return hold;
}
/** EP01+: every point of the arm, cup and straw interpolated between 'hold' (k = 0) and 'sip' (k = 1). */
function azoozArmMix(k, S) {
  const T = CLOTH.thobe, L = (a, b) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  const el = L([200, -114], [214, -150]), wr = L([132, -166], [104, -246]);
  const cup = L([98, -196], [62, -276]), tip = L([26, -156], [-60, -96]);
  // invisible box (as in hamoudArm): with makeAzooz({ only: 'front', sipK }) this arm is alone in the wobble group, and
  // the filter region (geometric bbox + 8 %) would otherwise clip the stroked outline of the sleeve's elbow end
  return `<rect x="-60" y="-400" width="340" height="380" fill="none"/>` + limb([[150, -262], el, wr], 58, T) + cuff(wr, el) +
    icedCoffee({ x: cup[0], y: cup[1], strawTip: tip, rot: lerp(-3, -4, k) }) + handGrip(S, { x: cup[0] + lerp(20, 22, k), y: cup[1] + lerp(16, 14, k), sc: .95 });
}
function cuff(at, from) {   // dishdasha cuff band at the wrist end of a sleeve
  const dx = at[0] - from[0], dy = at[1] - from[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
  const a = [at[0] - ux * 22, at[1] - uy * 22];
  return union([{ d: `M${pt(a)}L${pt([at[0] - ux * 2, at[1] - uy * 2])}`, w: 62, fill: CLOTH.thobe.base }], LW.mid) +
    line(`M${pt([a[0] - uy * 30, a[1] + ux * 30])}L${pt([a[0] + uy * 30, a[1] - ux * 30])}`, 2.4, INK, ' opacity=".6"');
}
export function makeAzooz(o = {}) {
  const X = resolveX(REST.azooz, o.expr), S = SKIN.azooz, T = CLOTH.thobe, G = CLOTH.ghutra, hx = AZ.H[0], hy = r1(AZ.H[1] + (o.headDy || 0));   // headDy (EP01+): nod the head down (+) / up (−)
  const tilt = r1(X.tilt + (o.tilt || 0));
  let b = '';
  b += `<g transform="translate(${hx},${hy}) rotate(${tilt})">` + part(AZ.ghBack, G.shade, `<path d="M-100,-60 L100,-60 L120,206 L-120,206Z" fill="${G.deep}"/>`) + `</g>`;
  b += part(AZ.torso, T.base, crescent(AZ.torso, -36, -16, T.shade) + `<path d="M-60,-318 Q0,-250 60,-318 L60,-280 Q0,-232 -60,-280Z" fill="${T.shade}" opacity=".8"/>`);
  b += brush([-160, -236], [-170, -170], [-176, -80], [-174, 0], 3.6, { a: .1, b: .6 }) + brush([160, -236], [170, -170], [176, -80], [174, 0], 3.6, { a: .1, b: .6 });
  b += bq([-110, -200], [-80, -140], [-92, -60], 2.6, { op: .45 }) + bq([-60, -150], [-40, -90], [-54, -20], 2.4, { op: .35 }) + bq([96, -150], [76, -80], [90, -10], 2.4, { op: .35 });
  b += neck(S, -36, 36, -360, -300);
  b += part(AZ.collar, T.base, `<path d="${AZ.collar}" transform="translate(-6,-6)" fill="${T.shade}"/>`, { sw: LW.mid + .4 });
  b += `<circle cx="0" cy="-287" r="4.5" fill="#E8E4DA" stroke="${INK}" stroke-width="2"/>`;
  b += bl([-8, -280], [-8, -176], 2.6, { a: .2, b: .4 }) + bl([8, -280], [8, -176], 2.6, { a: .2, b: .4 }) + bq([-8, -176], [0, -168], [8, -176], 2.6);
  const head = headSVG(F_AZOOZ, X, {
    d: AZ.head,
    cast: `<path d="${AZ.ghFront}" transform="translate(2,16)" fill="${S.shade}"/>`,
    inner: azoozBeard(),
    front: part(AZ.ghFront, G.base, crescent(AZ.ghFront, -26, -14, G.shade) +
      `<path d="M-150,-150 Q0,-128 150,-150 L150,-112 Q0,-92 -150,-112Z" fill="${G.shade}"/>` +
      bq([110, -40], [118, 80], [124, 300], 14, { fill: G.shade, a: .2, b: .8 }) + bq([-112, -30], [-118, 60], [-128, 150], 12, { fill: G.shade, a: .2, b: .6 }), { sw: LW.out }) +
      bq([0, -112], [-3, -128], [0, -142], 3, { a: .9, b: .1 }) + bq([-30, -104], [-40, -120], [-50, -138], 2.4, { a: .7, b: .1, op: .6 }) + bq([30, -104], [40, -120], [50, -138], 2.4, { a: .7, b: .1, op: .6 }) +
      bq([132, -60], [146, 60], [156, 230], 3, { a: .1, b: .4, op: .6 }) + bq([126, 120], [138, 220], [140, 300], 2.6, { a: .1, b: .4, op: .5 }) +
      bq([-130, -50], [-140, 40], [-150, 120], 3, { a: .1, b: .4, op: .6 }) + bq([-150, 150], [-170, 175], [-196, 186], 2.6, { a: .1, b: .2, op: .6 }) +
      // agal: two black cords
      line('M-136,-150 Q0,-126 136,-150', 14, CLOTH.agal) + line('M-138,-134 Q0,-110 138,-134', 14, CLOTH.agal) +
      line('M-120,-153 Q0,-131 120,-153', 2.4, '#5A524C') + line('M-122,-137 Q0,-115 122,-137', 2.4, '#5A524C'),
  });
  b += `<g transform="translate(${hx},${hy}) rotate(${tilt})">${head}</g>`;
  // sipK (0 = 'hold' … 1 = 'sip', EP01+): the cup travels between the two poses instead of snapping
  const f = o.pose === 'none' ? '' : typeof o.sipK === 'number' ? azoozArmMix(clamp(o.sipK), S) : azoozArm(o.pose || 'hold', S);
  return wrap(pick(o, b, f), o);
}

// ================================================================ الدكتور — the professor
// Joking or threatening? Bald dome, grey beard + moustache, browline glasses (with glint), brown blazer over a pale shirt and tie, red pen.
// (Bareheaded on purpose: with a shirt and tie the bald look is the natural campus look, not an informal dishdasha one.)
const PR = {
  H: [0, -420],
  head: 'M0,-130C74,-130 120,-86 120,-12C120,58 92,110 0,128C-92,110 -120,58 -120,-12C-120,-86 -74,-130 0,-130Z',
  beard: 'M-121,-16C-121,62 -86,138 0,152C86,138 121,62 121,-16L106,-16C104,24 92,52 72,62C52,70 30,60 0,60C-30,60 -52,70 -72,62C-92,52 -104,24 -106,-16Z',
  stache: 'M-54,68C-40,50 -12,52 0,60C12,52 40,50 54,68C58,80 48,86 36,82C24,76 10,76 0,80C-10,76 -24,76 -36,82C-48,86 -58,80 -54,68Z',
  tuft: 'M-112,-80C-132,-76 -140,-48 -132,-30C-142,-16 -136,8 -120,16C-118,-16 -116,-50 -112,-80Z',
  torso: 'M-64,-304C-126,-300 -196,-294 -216,-262C-230,-232 -228,-120 -226,0L226,0C228,-120 230,-232 216,-262C196,-294 126,-300 64,-304Z',
  vee: 'M-62,-306Q0,-292 62,-306L16,-64L-16,-64Z',
  lapelL: 'M-62,-306L-100,-270L-90,-238L-106,-226L-34,-92L-16,-64Z',
  collarBand: 'M-50,-318Q0,-290 50,-318L52,-300Q0,-270 -52,-300Z',
  collarL: 'M-52,-314Q-30,-292 -3,-284L-12,-252Q-20,-240 -40,-236Q-50,-270 -52,-314Z',
  knot: 'M-15,-284L15,-284L11,-256Q0,-252 -11,-256Z',
  tie: 'M-11,-258L11,-258L23,-112L0,-82L-23,-112Z',
};
const F_PROF = {
  skin: SKIN.prof, eye: { x: 46, y: -8, rx: 21, ry: 23 }, lash: 4,
  brow: { x: 47, y: -54, len: 60, w: 17, color: HAIR.grey, bushy: true, taperIn: .85, taperOut: .35 },
  mouth: { y: 100, w: 62 },
  nose: () => brush([-2, -16], [4, 2], [10, 12], [16, 20], 3, { a: .1, b: .9, op: .75 }) +
    `<path d="M14,16 C36,26 30,50 8,50 C-8,50 -16,42 -14,32 C-8,24 4,18 14,16Z" fill="${SKIN.prof.base}"/>` +
    `<ellipse cx="20" cy="36" rx="9" ry="8" fill="${SKIN.prof.shade}" opacity=".55"/>` +
    brush([14, 16], [36, 26], [30, 50], [8, 50], 4.8, { a: .6, b: .5 }) + bq([-14, 46], [-26, 40], [-16, 28], 3.8, { a: .3, b: .3 }),
  under: () => line('M-40,-94 Q0,-102 40,-94', 2.6, SKIN.prof.deep, ' opacity=".55"') + line('M-30,-80 Q0,-86 30,-80', 2.4, SKIN.prof.deep, ' opacity=".45"'),
  over: () => part(PR.stache, HAIR.grey, `<path d="${PR.stache}" transform="translate(4,6)" fill="${HAIR.greyShade}"/>`, { sw: LW.mid }) +
    bq([-30, 62], [-24, 68], [-20, 74], 2, { op: .5 }) + bq([30, 62], [24, 68], [20, 74], 2, { op: .5 }) + bq([-8, 64], [-4, 70], [-2, 76], 2, { op: .5 }),
  top: null,
  late: true,
};
function profGlasses(X) {
  const g = X.fx.glint || 0, sides = g === 3 ? [0, 1] : g === 2 ? [1] : g === 1 ? [0] : [];
  let s = '';
  for (const i of [0, 1]) {
    const sx = i ? 1 : -1, cx = sx * 46, cy = -8, w = 80, h = 58;
    const d = `M${cx - w / 2 + 16},${cy - h / 2}L${cx + w / 2 - 16},${cy - h / 2}Q${cx + w / 2},${cy - h / 2} ${cx + w / 2},${cy - h / 2 + 14}L${cx + w / 2 - 2},${cy + h / 2 - 16}Q${cx + w / 2 - 4},${cy + h / 2} ${cx + w / 2 - 20},${cy + h / 2}L${cx - w / 2 + 20},${cy + h / 2}Q${cx - w / 2 + 4},${cy + h / 2} ${cx - w / 2 + 2},${cy + h / 2 - 16}L${cx - w / 2},${cy - h / 2 + 14}Q${cx - w / 2},${cy - h / 2} ${cx - w / 2 + 16},${cy - h / 2}Z`;
    const glare = sides.includes(i);
    s += `<path d="${d}" fill="${glare ? '#FFFFFF' : '#FFFFFF'}" opacity="${glare ? .94 : .14}"/>`;
    if (glare) s += `<path d="${d}" fill="#DDF3FF" opacity=".35"/>` + bl([cx - 22, cy + 18], [cx + 6, cy - 22], 9, { fill: '#fff', a: .6, b: .6 }) + bl([cx - 2, cy + 24], [cx + 22, cy - 10], 5, { fill: '#fff', a: .6, b: .6 });
    else s += bl([cx + 10, cy - 20], [cx + 26, cy - 4], 4, { fill: '#fff', op: .8 }) + bl([cx + 20, cy - 22], [cx + 30, cy - 12], 2.4, { fill: '#fff', op: .7 });
    s += line(d, 3.4, '#3B2A20');
    s += line(`M${cx - w / 2 + 2},${cy - h / 2 + 12}Q${cx - w / 2 + 2},${cy - h / 2} ${cx - w / 2 + 16},${cy - h / 2}L${cx + w / 2 - 16},${cy - h / 2}Q${cx + w / 2},${cy - h / 2} ${cx + w / 2},${cy - h / 2 + 12}`, 9, '#2E211A');
    s += line(`M${cx + sx * w / 2},${cy - h / 2 + 10}L${sx * 120},${cy - 8}`, 4.5, '#2E211A');
  }
  s += line('M-7,-22 Q0,-30 7,-22', 5, '#2E211A');
  return s;
}
export function makeProf(o = {}) {
  const X = resolveX(REST.prof, o.expr), S = SKIN.prof, B = CLOTH.blazer, SH = CLOTH.shirt, TI = CLOTH.tie, [hx, hy] = PR.H;
  let b = '';
  b += part(PR.torso, B.base, crescent(PR.torso, -40, -16, B.shade) + `<path d="M-226,-262 Q-180,-290 -110,-296" stroke="${B.hi}" stroke-width="12" fill="none" opacity=".55" stroke-linecap="round"/>`);
  // shirt in the blazer's V, plain tie (knot under the collar, blade tucked behind the lapels)
  b += part(PR.vee, SH.base, `<path d="M-62,-306 Q0,-262 62,-306 L62,-286 Q0,-244 -62,-286Z" fill="${SH.shade}"/>`, { sw: LW.mid });
  b += part(PR.tie, TI.base, `<path d="${PR.tie}" transform="translate(8,4)" fill="${TI.shade}"/>` + bl([-5, -248], [-12, -128], 3, { fill: TI.hi, op: .7 }), { sw: LW.mid });
  b += neck(S, -44, 44, -330, -290);
  b += part(PR.collarBand, SH.base, `<path d="${PR.collarBand}" transform="translate(-6,-6)" fill="${SH.shade}"/>`, { sw: LW.mid + .4 });
  b += part(PR.knot, TI.base, `<path d="${PR.knot}" transform="translate(6,3)" fill="${TI.shade}"/>`, { sw: LW.mid });
  b += part(PR.collarL, SH.base, `<path d="${PR.collarL}" transform="translate(5,6)" fill="${SH.shade}"/>`, { sw: LW.mid }) +
    part(mirrorX(PR.collarL), SH.base, `<path d="${mirrorX(PR.collarL)}" transform="translate(7,6)" fill="${SH.shade}"/>`, { sw: LW.mid });
  const lapR = PR.lapelL.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, a, c) => `${-parseFloat(a)},${c}`);
  b += part(PR.lapelL, B.base, `<path d="${PR.lapelL}" transform="translate(-8,-6)" fill="${B.hi}" opacity=".5"/>`, { sw: LW.mid + .6 });
  b += part(lapR, B.base, `<path d="${lapR}" transform="translate(10,6)" fill="${B.shade}"/>`, { sw: LW.mid + .6 });
  b += brush([-176, -244], [-186, -170], [-190, -80], [-188, 0], 4, { a: .1, b: .6 }) + brush([176, -244], [186, -170], [190, -80], [188, 0], 4, { a: .1, b: .6 });
  b += `<circle cx="0" cy="-44" r="7" fill="#3E2C21" stroke="${INK}" stroke-width="2.4"/>`;
  b += bq([-12, -50], [-50, -90], [-90, -110], 2.4, { op: .45 }) + bq([12, -50], [50, -88], [92, -104], 2.4, { op: .45 });
  // breast pocket + red pen (pen: false hides the pen, e.g. where a tile edge would cut it)
  if (o.pen !== false) b += `<g transform="translate(126,-196) rotate(-4)"><rect x="-6" y="-40" width="12" height="48" rx="5" fill="#B8382C" stroke="${INK}" stroke-width="2.6"/><rect x="2" y="-36" width="4" height="30" rx="2" fill="#D9D5CF" stroke="${INK}" stroke-width="1.6"/></g>`;
  b += line('M92,-190 L158,-196', 4, INK) + line('M94,-186 L156,-192', 2, B.shade);
  const head = headSVG(F_PROF, X, {
    d: PR.head,
    behind: '',
    ears: ear(-118, 2, -1, S, { rx: 20, ry: 30 }) + ear(118, 2, 1, S, { rx: 20, ry: 30 }),
    cast: `<ellipse cx="-44" cy="-98" rx="30" ry="13" transform="rotate(-24 -44 -98)" fill="#fff" opacity=".35"/><ellipse cx="-20" cy="-112" rx="8" ry="4" transform="rotate(-24 -20 -112)" fill="#fff" opacity=".4"/>`,
    front: part(PR.beard, HAIR.grey, crescent(PR.beard, -14, -12, HAIR.greyShade) +
      [[-90, 30], [-70, 80], [-40, 110], [0, 124], [40, 110], [70, 80], [90, 30], [-20, 96], [24, 98]].map(([x, y]) => bl([x, y], [x + 3, y + 10], 2.2, { fill: HAIR.greyShade, op: .9 })).join(''), { sw: LW.mid + .8 }) +
      part(PR.tuft, HAIR.grey, `<path d="${PR.tuft}" transform="translate(6,4)" fill="${HAIR.greyShade}"/>`, { sw: LW.mid }) +
      part(PR.tuft.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, a, c) => `${-parseFloat(a)},${c}`), HAIR.grey, '', { sw: LW.mid }) +
      bq([-62, -6], [-74, 4], [-84, 2], 2.2, { op: .5 }) + bq([62, -6], [74, 4], [84, 2], 2.2, { op: .5 }),
  });
  b += `<g transform="translate(${hx},${hy}) rotate(${r1(X.tilt + (o.tilt || 0))})">${head}${profGlasses(X)}</g>`;
  return wrap(pick(o, b, ''), o);
}

// ================================================================ بدر — Badr
// Asks the question nobody wants asked: mustard sweater over a collared shirt, BOTH backpack straps (+ chest strap), tall quiff.
const BD = {
  H: [0, -456],
  head: 'M0,-122C62,-122 100,-80 100,-14C100,56 70,106 0,122C-70,106 -100,56 -100,-14C-100,-80 -62,-122 0,-122Z',
  hair: 'M-100,-14C-106,-66 -98,-108 -68,-128C-58,-170 -14,-208 36,-208C76,-208 108,-188 116,-160C102,-166 90,-162 84,-156C98,-136 104,-100 100,-14L92,-14C92,-52 88,-72 76,-86C50,-82 20,-90 -6,-86C-34,-82 -60,-86 -80,-80C-90,-66 -92,-44 -92,-14Z',
  torso: 'M-58,-332C-104,-324 -150,-308 -166,-272C-180,-238 -184,-120 -182,0L182,0C184,-120 180,-238 166,-272C150,-308 104,-324 58,-332Z',
  band: 'M-58,-334Q0,-298 58,-334L62,-322Q0,-280 -62,-322Z',
  strapL: 'M-98,-322C-110,-262 -118,-160 -122,0L-90,0C-86,-160 -78,-262 -66,-326Z',
};
const F_BADR = {
  skin: SKIN.badr, eye: { x: 42, y: -6, rx: 26, ry: 31 }, lash: 4.2,
  brow: { x: 43, y: -56, len: 46, w: 8.5, color: HAIR.brown, taperIn: .7, taperOut: .3 },
  mouth: { y: 70, w: 56 },
  nose: () => bq([-9, 34], [3, 44], [12, 31], 4.2, { a: .3, b: .3 }) + bq([4, 4], [9, 16], [8, 24], 2.4, { a: .1, b: .5, op: .6 }),
};
function badrArms(pose, S) {
  const W = CLOTH.sweater;
  const ribs = (at, from) => { const dx = at[0] - from[0], dy = at[1] - from[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, a = [at[0] - ux * 18, at[1] - uy * 18]; return union([{ d: `M${pt(a)}L${pt(at)}`, w: 52, fill: W.shade }], LW.mid) + [-14, 0, 14].map(k => line(`M${pt([a[0] - uy * k, a[1] + ux * k])}L${pt([at[0] - uy * k, at[1] + ux * k])}`, 1.8, INK, ' opacity=".5"')).join(''); };
  let s = '';
  // screen-right arm always holds the strap
  s += limb([[146, -268], [178, -108], [112, -162]], 52, W) + ribs([112, -162], [178, -108]) + handGrip(S, { x: 98, y: -176, sc: .82, mirror: 1, len: [38, 40, 37, 30] });
  if (pose === 'handUp') {
    s += limb([[-146, -268], [-200, -420], [-176, -560]], 52, W) + ribs([-176, -560], [-200, -420]) + handOpen(S, { x: -176, y: -568, rot: -4, sc: 1.05, thumb: 1 });
  } else {
    s += limb([[-146, -268], [-178, -108], [-112, -162]], 52, W) + ribs([-112, -162], [-178, -108]) + handGrip(S, { x: -98, y: -176, sc: .82, mirror: -1, len: [38, 40, 37, 30] });
  }
  return s;
}
export function makeBadr(o = {}) {
  const X = resolveX(REST.badr, o.expr), S = SKIN.badr, W = CLOTH.sweater, P = CLOTH.strap, [hx, hy] = BD.H;
  let b = '';
  b += part(BD.torso, W.base, crescent(BD.torso, -34, -16, W.shade) + `<path d="M-166,-272 Q-130,-312 -80,-322" stroke="${W.hi}" stroke-width="10" fill="none" opacity=".6" stroke-linecap="round"/>` +
    [[-60, -230], [-30, -170], [40, -220], [70, -150], [-10, -110], [30, -60], [-70, -80]].map(([x, y]) => bq([x, y], [x + 4, y + 6], [x + 8, y], 2, { fill: W.shade, op: .9 })).join(''));
  b += line('M-170,-30 L170,-30', 2.4, W.shade) + line('M-170,-18 L170,-18', 2.4, W.shade);
  b += neck(S, -32, 32, -380, -322);
  b += part(BD.band, W.shade, '', { sw: LW.mid });
  for (let k = -4; k <= 4; k++) { const x = k * 12, y = -316 + (k * k) * -1.1 + 14; b += line(`M${x},${y - 8}L${x * 1.04},${y + 2}`, 1.8, INK, ' opacity=".45"'); }
  b += part('M-38,-322L-4,-306L-28,-288Z', '#FBFBF7', '', { sw: LW.in + .4 }) + part('M38,-322L4,-306L28,-288Z', '#FBFBF7', '', { sw: LW.in + .4 });
  b += part(BD.strapL, P.base, `<path d="${BD.strapL}" transform="translate(8,0)" fill="${P.shade}"/>`, { sw: LW.mid + .6 }) + part(mirrorX(BD.strapL), P.base, `<path d="${mirrorX(BD.strapL)}" transform="translate(8,0)" fill="${P.shade}"/>`, { sw: LW.mid + .6 });
  b += part('M-104,-186L104,-186L104,-170L-104,-170Z', P.base, '', { sw: LW.in + .6 }) + part('M-16,-192L16,-192L16,-164L-16,-164Z', '#3C3F42', `<rect x="-16" y="-178" width="32" height="14" fill="#2A2C2E"/>`, { sw: LW.in + .6 });
  b += part('M-112,-250L-82,-250L-82,-236L-112,-236Z', '#3C3F42', '', { sw: LW.in }) + part('M112,-250L82,-250L82,-236L112,-236Z', '#3C3F42', '', { sw: LW.in });
  const head = headSVG(F_BADR, X, {
    d: BD.head,
    ears: ear(-100, 4, -1, S, { rx: 21, ry: 30 }) + ear(100, 4, 1, S, { rx: 21, ry: 30 }),
    cast: `<path d="${BD.hair}" transform="translate(6,12)" fill="${S.shade}"/>`,
    front: part(BD.hair, HAIR.brown, bq([-60, -128], [-20, -184], [40, -196], 8, { fill: HAIR.brownHi }) + bq([-30, -110], [10, -160], [74, -176], 5, { fill: HAIR.brownHi }), { sw: LW.out }) +
      bq([-50, -120], [-6, -170], [60, -186], 2.6, { a: .1, b: .6, op: .8 }) + bq([-20, -100], [20, -140], [84, -156], 2.4, { a: .1, b: .6, op: .7 }) +
      bq([-96, -40], [-98, -60], [-92, -80], 2.4, { op: .5 }),
  });
  b += `<g transform="translate(${hx},${hy}) rotate(${r1(X.tilt + (o.tilt || 0))})">${head}</g>`;
  return wrap(pick(o, b, badrArms(o.pose || 'rest', S)), o);
}

/** The cast, with display names (Arabic) and one-line roles. */
export const CAST = {
  hamoud: { name: 'حمود', role: 'يسوّي كل شي… بروحه', make: makeHamoud },
  azooz: { name: 'عزوز', role: 'ما سوّى شي، بس عنده ملاحظات', make: makeAzooz },
  prof: { name: 'الدكتور', role: 'يمزح؟ ولا يهدد؟ محد يدري', make: makeProf },
  badr: { name: 'بدر', role: 'يذكّر الدكتور بالواجب', make: makeBadr },
};

// ================================================================ EP01+ additions (new exports only; nothing above changes output)
// laptop3D  — a laptop that turns on the table (box model, orthographic camera looking down `pitch`°), same palette and
//             stickers as laptopBack, with the screen side drawn too (pass `screen(sw, sh)` for the display content).
// hamoudArm — Hamoud's forearm (hoodie sleeve + cuff) ending in a gripping hand, for holding / turning props.
// makeAzooz({ sipK }) — 0…1 moves the cup between 'hold' and 'sip' (see azoozArmMix above).
// makeAzooz({ headDy }) — moves the head (and ghutra) down (+) / up (−) in his local units, e.g. a small nod. Default 0.
const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
/** Rounded rectangle in a 2-D plane (y up), as a point loop; rb / rt = bottom / top corner radius. */
function rrect2(x0, y0, x1, y1, rb, rt, steps = 5) {
  const out = [], arc = (cx, cy, r, a0) => { for (let k = 0; k <= steps; k++) { const t = (a0 + k * 90 / steps) * Math.PI / 180; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } };
  arc(x1 - rb, y0 + rb, rb, 270); arc(x1 - rt, y1 - rt, rt, 0); arc(x0 + rt, y1 - rt, rt, 90); arc(x0 + rb, y0 + rb, rb, 180);
  return out;
}
/** The laptopBack sticker set, in lid coordinates (origin = bottom centre of the lid, y up is negative). */
function lidStickers(w, h, stickers) {
  if (!stickers) return '';
  const L = stickers === true ? {} : stickers;
  const at = (k, def) => (L[k] === null ? null : (L[k] || def));
  const place = (v, rot) => `transform="translate(${r1(w * v[0])},${r1(h * v[1])}) rotate(${rot}) scale(${v[2] ?? 1})"`;
  const p404 = at('s404', [-.18, -.52]), pPalm = at('palm', [.22, -.66]), pCup = at('cup', [.2, -.26]);
  let s = '';
  if (p404) s += `<g ${place(p404, -8)}><rect x="-44" y="-26" width="88" height="52" rx="12" fill="${BRAND.ink}" stroke="${INK}" stroke-width="3"/><text x="0" y="12" text-anchor="middle" direction="ltr" font-family="JetBrains Mono, monospace" font-weight="800" font-size="32" fill="${BRAND.lime}">404</text></g>`;
  if (pPalm) s += `<g ${place(pPalm, 10)}><circle r="26" fill="#F2E3C4" stroke="${INK}" stroke-width="3"/><path d="M0,16 Q2,0 -1,-8" stroke="#7A4E2E" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-1,-8 Q-14,-14 -18,-2 M-1,-8 Q12,-16 18,-4 M-1,-8 Q-6,-20 4,-20" stroke="#3E7A4A" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>`;
  if (pCup) s += `<g ${place(pCup, -6)}><rect x="-22" y="-18" width="44" height="36" rx="8" fill="#E9A23B" stroke="${INK}" stroke-width="3"/><path d="M-8,-8 L-6,10 L6,10 L8,-8Z" fill="#fff" stroke="${INK}" stroke-width="2"/></g>`;
  return s;
}
/** A laptop on the table that can turn about the vertical axis through the centre of its base.
 *  (x, y) = frame point on the table under the centre of the base. turn: 0 = lid back to the camera (matches laptopBack),
 *  180 = screen to the camera. w / h = lid size, d = base depth, open = lid angle (°), pitch = camera tilt down (°),
 *  pivot = z of the turning axis (0 = base centre, d/2 − 6 = the hinge: the lid stays put and the base swings round).
 *  lift = px the whole laptop is raised off the table (the contact shadow stays). glow = screen light (halo + lid rim).
 *  screen(sw, sh) → SVG markup for the display in display px (origin top-left), shown when the screen faces the camera.
 *  Returns { svg, hands: { l, r } } — hands = frame points at the middle of the base's left / right silhouette sides
 *  (where two hands would hold it while it turns). */
export function laptop3D({ x = 0, y = 0, w = 430, h = 290, d = 270, tb = 14, tl = 9, open = 105, pitch = 20, turn = 0, pivot = 0, lift = 0, sc = 1,
  glow = 1, stickers = true, screen = null, wobble = true } = {}) {
  const a = pitch * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const ph = turn * Math.PI / 180, cp = Math.cos(ph), sp = Math.sin(ph);
  const R = p => [p[0] * cp + p[2] * sp, p[1], -p[0] * sp + p[2] * cp];                 // directions
  const Rp = p => { const q = R([p[0], p[1], p[2] - pivot]); q[2] += pivot; return q; };    // points (axis at z = pivot)
  const Pl = (p, lf) => { const q = Rp(p); return [x + q[0] * sc, y - lf + (-q[1] * ca + q[2] * sa) * sc]; };
  const P = p => Pl(p, lift);
  const Pv = v => { const q = R(v); return [q[0] * sc, (-q[1] * ca + q[2] * sa) * sc]; };
  const VIEW = [0, sa, ca];
  const facing = n => V3.dot(R(n), VIEW);
  const near = p => { const q = Rp(p); return q[2] * ca + q[1] * sa; };
  const oa = open * Math.PI / 180, U = [0, Math.sin(oa), -Math.cos(oa)], NB = [0, -U[2], U[1]];
  const bw = w / 2 + 6, bd = d / 2, H = [0, tb, bd - 6];
  const lidPt = (X, v, off = 0) => V3.add(V3.add(V3.add(H, [X, 0, 0]), V3.mul(U, v)), V3.mul(NB, off));
  const path = pts => 'M' + pts.map(pt).join('L') + 'Z';
  const mat = (o, ex, ey) => `matrix(${[ex[0], ex[1], ey[0], ey[1], o[0], o[1]].map(v => +v.toFixed(4)).join(',')})`;
  const C = { deck: '#B9BEC3', side: '#7E848A', rim: '#8B9197', back: '#A9AEB3', backShade: '#8E949A', backHi: '#BFC4C8', bezel: '#24282C' };
  const sw = LW.out;
  const fB = facing(NB), fS = -fB;                       // lid back / screen facing (−1…1)

  // ---- base (box): visible faces, ink pass then fill pass; keyboard + trackpad mapped onto the deck when it shows
  const bc = [[-bw, -bd], [bw, -bd], [bw, bd], [-bw, bd]];
  const baseFaces = [];
  baseFaces.push({ pts: bc.map(([X, Z]) => P([X, tb, Z])), fill: C.deck, top: true });
  for (const [n, q] of [[[0, 0, -1], [[-bw, -bd], [bw, -bd]]], [[0, 0, 1], [[bw, bd], [-bw, bd]]], [[-1, 0, 0], [[-bw, bd], [-bw, -bd]]], [[1, 0, 0], [[bw, -bd], [bw, bd]]]]) {
    if (facing(n) <= .01) continue;
    baseFaces.push({ pts: [P([q[0][0], 0, q[0][1]]), P([q[1][0], 0, q[1][1]]), P([q[1][0], tb, q[1][1]]), P([q[0][0], tb, q[0][1]])], fill: C.side });
  }
  let base = baseFaces.map(f => `<path d="${path(f.pts)}" fill="${INK}" stroke="${INK}" stroke-width="${2 * sw}" stroke-linejoin="round"/>`).join('') +
    baseFaces.map(f => `<path d="${path(f.pts)}" fill="${f.fill}"/>`).join('');
  {   // deck content (seen by the user: x → −X, y → −Z, origin at the user's top-left = (+bw, hinge side))
    const id = uid('d'), o = P([bw, tb, bd]), ex = Pv([-1, 0, 0]), ey = Pv([0, 0, -1]);
    const W2 = 2 * bw, D2 = 2 * bd;
    let k = `<rect x="${r1(W2 * .09)}" y="${r1(D2 * .08)}" width="${r1(W2 * .82)}" height="${r1(D2 * .44)}" rx="8" fill="#3F444A"/>`;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) {
      const kx = W2 * .1 + c * W2 * .8 / 12, ky = D2 * .095 + r * D2 * .1;
      k += `<rect x="${r1(kx + 2)}" y="${r1(ky + 2)}" width="${r1(W2 * .8 / 12 - 4)}" height="${r1(D2 * .1 - 5)}" rx="3" fill="#5B6168"/>`;
    }
    k += `<rect x="${r1(W2 * .33)}" y="${r1(D2 * .6)}" width="${r1(W2 * .34)}" height="${r1(D2 * .3)}" rx="10" fill="#A9AEB4" stroke="${INK}" stroke-width="2.4" opacity=".95"/>`;
    base += `<clipPath id="${id}"><path d="${path(baseFaces[0].pts)}"/></clipPath><g clip-path="url(#${id})"><g transform="${mat(o, ex, ey)}">${k}</g></g>`;
    base += `<path d="${path(baseFaces[0].pts)}" fill="none" stroke="${INK}" stroke-width="${LW.mid}" stroke-linejoin="round"/>`;
  }

  // ---- lid (slab): the face away from the camera + the rim, ink pass then fill pass; then the face toward the camera
  const loop = rrect2(-w / 2, 0, w / 2, h, 4, 14);
  const ring = off => loop.map(([X, v]) => P(lidPt(X, v, off)));
  const fr = ring(0), bk = ring(tl);
  const vis = fB > 0 ? bk : fr, hid = fB > 0 ? fr : bk;
  const rim = [];
  for (let i = 0; i < loop.length; i++) {
    const j = (i + 1) % loop.length, dx = loop[j][0] - loop[i][0], dv = loop[j][1] - loop[i][1], l = Math.hypot(dx, dv) || 1;
    const n = V3.add([dv / l, 0, 0], V3.mul(U, -dx / l));   // outward in-plane normal of this edge
    if (facing(n) > -.02) rim.push([fr[i], fr[j], bk[j], bk[i]]);
  }
  let lid = `<path d="${path(hid)}" fill="${INK}" stroke="${INK}" stroke-width="${2 * sw}" stroke-linejoin="round"/>` +
    rim.map(q => `<path d="${path(q)}" fill="${INK}" stroke="${INK}" stroke-width="${2 * sw}" stroke-linejoin="round"/>`).join('') +
    `<path d="${path(hid)}" fill="${C.rim}"/>` + rim.map(q => `<path d="${path(q)}" fill="${C.rim}" stroke="${C.rim}" stroke-width="1.2" stroke-linejoin="round"/>`).join('');
  const lidD = (x0, y0, x1, y1) => path(rrect2(x0, y0, x1, y1, 4, 14).map(([X, v]) => [X, -v]));   // lid outline in 2-D face coords (y down)
  const grazing = 1 - Math.min(1, Math.abs(fB) / .9);
  if (fB > 0) {        // back of the lid toward the camera: shell, cel shade, stickers (laptopBack's look)
    const id = uid('b'), o = P(lidPt(0, 0, tl)), ex = Pv([1, 0, 0]), ey = Pv(V3.mul(U, -1)), dd = lidD(-w / 2, 0, w / 2, h);
    let s = `<clipPath id="${id}"><path d="${dd}"/></clipPath><path d="${dd}" fill="${C.back}"/><g clip-path="url(#${id})">` +
      `<path d="${dd}" transform="translate(${r1(w * .07)},${r1(h * .06)})" fill="${C.backShade}"/><rect x="${-w / 2}" y="${-h}" width="${w * .5}" height="${h}" fill="${C.backHi}" opacity=".55"/>` +
      `<path d="M${-w / 2 + 8},${-h + 3} L${w / 2 - 8},${-h + 3}" stroke="#E8F7FF" stroke-width="3" opacity="${r1(.8 * glow)}"/>` +
      lidStickers(w, h, stickers) +
      (grazing > .01 ? `<rect x="${-w}" y="${-2 * h}" width="${2 * w}" height="${3 * h}" fill="#2A2F35" opacity="${(.35 * grazing).toFixed(3)}"/>` : '') + `</g>`;
    lid += `<g transform="${mat(o, ex, ey)}">${s}</g>`;
  } else {             // screen toward the camera: bezel + display (content seen from the front: x → −X)
    const id = uid('s'), o = P(lidPt(w / 2, h, 0)), ex = Pv([-1, 0, 0]), ey = Pv(V3.mul(U, -1));
    const dd = path(rrect2(0, 0, w, h, 14, 4).map(([X, v]) => [X, v]));   // y down in this frame: top corners are the round ones
    const sw2 = w - 32, sh2 = h - 42;
    let s = `<clipPath id="${id}"><path d="${dd}"/></clipPath><path d="${dd}" fill="${C.bezel}"/><g clip-path="url(#${id})">` +
      `<circle cx="${w / 2}" cy="9" r="3" fill="#596068"/>` +
      `<g transform="translate(16,18)"><rect width="${sw2}" height="${sh2}" rx="3" fill="#F7F3EA"/>${screen ? screen(sw2, sh2) : ''}</g>` +
      `<path d="M-20,${h * .9} L${w * .42},-20 L${w * .52},-20 L-20,${h * 1.04}Z" fill="#fff" opacity=".07"/>` +
      (grazing > .01 ? `<rect x="-20" y="-20" width="${w + 40}" height="${h + 40}" fill="#14181C" opacity="${(.4 * grazing).toFixed(3)}"/>` : '') + `</g>`;
    lid += `<g transform="${mat(o, ex, ey)}">${s}</g>`;
  }
  lid += `<path d="${path(vis)}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linejoin="round"/>`;

  // ---- light + contact shadow
  let pre = '';
  const sh = bc.map(([X, Z]) => Pl([X * 1.02, 0, Z * 1.02], 0)).map(([px, py]) => [px + 6 * sc, py + 7 * sc]);
  pre += `<path d="${path(sh)}" fill="#3A1E0E" opacity=".26" stroke="#3A1E0E" stroke-width="${r1(14 * sc)}" stroke-opacity=".26" stroke-linejoin="round"/>`;
  if (glow && fB > 0) { const c = P(lidPt(0, h, 0)); pre += `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${r1(w * .75 * sc * (.4 + .6 * Math.abs(cp)))}" ry="${r1(h * .55 * sc)}" fill="url(#cw-halo)" opacity="${r1(glow * Math.min(1, fB * 1.4))}"/>`; }
  if (glow && fS > 0) { const c = P(lidPt(0, h * .55, 0)); pre += `<ellipse cx="${r1(c[0])}" cy="${r1(c[1])}" rx="${r1(w * .8 * sc * (.4 + .6 * Math.abs(cp)))}" ry="${r1(h * .75 * sc)}" fill="url(#cw-halo)" opacity="${r1(.6 * glow * Math.min(1, fS * 1.4))}"/>`; }

  const lidFirst = near(H) < near([0, tb / 2, 0]);
  const body = lidFirst ? lid + base : base + lid;
  const xs = bc.map(([X, Z]) => P([X, tb / 2, Z])[0]), hy = P([0, tb / 2, 0])[1];
  return { svg: pre + (wobble ? `<g filter="url(#cw-wob)">${body}</g>` : body), hands: { l: [Math.min(...xs), hy], r: [Math.max(...xs), hy] }, front: fS > 0 };
}
/** Hamoud's forearm (slate hoodie sleeve + cuff band) and a gripping hand, in HIS local units: pass the same
 *  { x, y, scale } as makeHamoud. elbow → wrist; `hand` = grip point; mirror 1 = the hand on screen-right (fingers reach −x).
 *  layer: 'sleeve' | 'hand' | 'all' — sleeve and hand can sit on different sides of a prop. hsc = hand scale. */
export function hamoudArm(o = {}) {
  const { elbow = [250, -30], hand = [190, -70], mirror = 1, rot = 0, hsc = 1, layer = 'all' } = o;
  const S = SKIN.hamoud, C = CLOTH.hoodie;
  const wr = [hand[0] + mirror * 44 * hsc, hand[1] + 20 * hsc];
  let s = '';
  if (layer !== 'hand') {
    const dx = wr[0] - elbow[0], dy = wr[1] - elbow[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    s += limb([elbow, wr], 56, C);
    s += union([{ d: `M${pt([wr[0] - ux * 22, wr[1] - uy * 22])}L${pt([wr[0] - ux * 3, wr[1] - uy * 3])}`, w: 60, fill: C.shade }], LW.mid);
  }
  if (layer !== 'sleeve') s += handGrip(S, { x: hand[0], y: hand[1], rot, sc: hsc, mirror });
  // invisible box so the wobble filter region (object bbox + 8 %) never clips the thick sleeve ends
  const xs = [elbow[0], wr[0], hand[0]], ys = [elbow[1], wr[1], hand[1]], m = 80;
  s = `<rect x="${r1(Math.min(...xs) - m)}" y="${r1(Math.min(...ys) - m)}" width="${r1(Math.max(...xs) - Math.min(...xs) + 2 * m)}" height="${r1(Math.max(...ys) - Math.min(...ys) + 2 * m)}" fill="none"/>` + s;
  return wrap(s, o);
}
