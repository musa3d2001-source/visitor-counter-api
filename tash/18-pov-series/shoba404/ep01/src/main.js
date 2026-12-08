// «شعبة 404» EP01 «الملاحظات البنّاءة» — حمود finished the project alone; عزوز has notes.
// Shot / reverse-shot singles in the campus café (style C «comic-warm»): A حمود turns the laptop round · B عزوز, two notes ·
// C حمود, slow push-in, dead stare, one twitch, silence · D عزوز, innocent question · hard cut to black.
// Every visual is a pure function of t: the whole SVG frame is rebuilt from t on each seek (no timers, nothing carried
// between seeks). The camera push is an SVG transform inside the one SVG, so Chromium re-rasterises the vectors (and the
// wobble filter) at the zoomed size: the close-up stays sharp. Grain + vignette sit outside the camera, in screen space.
// Timing, copy, mouth syllables and sound: ./cues.json (written by build_cues.py; ../audio.py reads the same file).
import { boot, clamp, lerp, E, css } from '/_system/motion/kit.js';
import { povFonts } from '/18-pov-series/common/index.js';
import { wordmarkSVG } from '/_system/brand/logo.mjs';
import { charDefs, makeHamoud, makeAzooz, hamoudArm, laptop3D, exprFor, mixExpr, BRAND, INK } from '/18-pov-series/shoba404/chars/comic-warm/chars.js';
import { sceneDefs, wall, archWindow, pendant, menuBoard, booth, table, shelf } from '/18-pov-series/shoba404/chars/comic-warm/scene.js';

const CUES = await (await fetch(new URL('./cues.json', import.meta.url))).json();
const { T } = CUES;
const LN = Object.fromEntries(CUES.lines.map(l => [l.id, l]));
const W = 1080, H = 1920;
const $ = id => document.getElementById(id);
const seg = (t, a, b) => clamp((t - a) / (b - a));
const r1 = v => Math.round(v * 10) / 10;
const shotAt = t => CUES.shots.find(s => t >= s.t[0] && t < s.t[1]) || CUES.shots[CUES.shots.length - 1];

// ================================================================ layout (frame px)
const AY = -36;                                              // حمود's side sits 36 px higher than v1: the turned laptop clears the subtitle box
const HAM = { x: 500, y: 1474 + AY, s: 1.75, slump: 112 };  // حمود: base point + scale; slumped = lower by `slump` (the frown stays above the lid)
const HTABLE = 1168 + AY;                                   // far edge of the table in his shot
const HLAP = { x: 500, y: 1252 + AY, w: 520, h: 340, d: 300 };   // the laptop on the table in front of him (turns about its hinge)
HLAP.pivot = HLAP.d / 2 - 6;
const HELBOW = [[300, 372], HTABLE + 40];                   // ± x offset (slumped → sitting up) / y of his elbows on the table
const FINGER = 57, KNUCKLE = 93;                            // px his gripping hand reaches inward (fingertips) / outward (back of the hand)
const AZ = { x: 462, y: 1560, s: 1.8 };                     // عزوز
// عزوز drinks with his RIGHT hand (الشرب باليمين): the whole figure is mirrored (makeAzooz flip), and azoozExpr keeps his
// eyeline and head roll in screen terms (toward حمود, screen-right) by negating them for the mirror.
const AFLIP = true;
const AZB = { dy: 24, k: .955 };                            // B: sat deeper into the booth (lower, a touch smaller) = leaning back
const ATABLE = 1334;
const ALAP = { x: 640, y: 1846, w: 620, h: 400, d: 360 };   // حمود's laptop in the foreground of عزوز's shot (back to camera)
const FACE_H = [HAM.x, HAM.y - 425 * HAM.s - 2 * HAM.s];    // حمود's eye line when sitting up (the push-in focus)
const FACE_A = [AZ.x, AZ.y - 452 * AZ.s];

// ================================================================ expressions
const B = (y, i, o, a) => ({ y, in: i, out: o, arch: a });
const HX = {
  slump: exprFor('hamoud', { lid: [.6, .64], slant: [.5, .5], low: [.08, .08], look: [0, .62], pupil: .85, brow: [B(8, -12, 6, 2), B(8, -12, 6, 2)], mouth: { open: 0, smile: -.38, width: .7 }, fx: { bags: 1, glow: 1 }, tilt: 6 }),
  up: exprFor('hamoud', { lid: [.46, .48], slant: [.42, .42], low: [.06, .06], look: [-.34, .02], pupil: .9, brow: [B(2, -10, 4, 3), B(2, -10, 4, 3)], mouth: { open: 0, smile: -.12, width: .8 }, fx: { bags: 1, glow: 1 }, tilt: 2 }),
  hope: exprFor('hamoud', { lid: [.42, .44], slant: [.4, .4], low: [.12, .12], look: [-.32, 0], pupil: .9, brow: [B(-5, -14, 2, 4), B(-5, -14, 2, 4)], mouth: { open: 0, smile: .34, width: .76 }, fx: { bags: 1, glow: 1 }, tilt: -2 }),
  dead: exprFor('hamoud', { lid: [.2, .2], slant: [0, 0], low: [.12, .12], look: [-.2, 0], pupil: .3, shine: 0, brow: [B(2, 0, 0, 0), B(2, 0, 0, 0)], mouth: { open: 0, smile: -.05, width: .6 }, fx: { bags: 1, glow: 0 }, tilt: 0 }),
};
const AX = {
  sip: exprFor('azooz', { lid: [.48, .48], low: [.2, .2], slant: [-.2, -.2], look: [.6, -.05], brow: [B(-14, 0, -10, 9), B(0, 5, 0, 2)], mouth: { shape: 'sip' }, fx: { glow: .45 }, tilt: -4 }),
  talk: exprFor('azooz', { lid: [.26, .26], low: [.1, .1], slant: [-.1, -.1], look: [.42, -.04], brow: [B(-12, 0, -8, 7), B(-2, 3, 0, 3)], mouth: { open: 0, smile: .3, width: .95, skew: .35 }, fx: { glow: .45 }, tilt: -2 }),
  // the critic: one eye narrows to a slit under the lowered brow (eye 0, kept open enough not to read as a wink), the other less
  critic: exprFor('azooz', { lid: [.47, .38], low: [.21, .14], slant: [-.14, .06], look: [.34, .3], brow: [B(8, 9, -4, 2), B(-8, 4, -8, 6)], mouth: { open: 0, smile: -.05, width: .7, skew: .5 }, fx: { glow: .45 }, tilt: 7 }),
  // completely innocent: round open eyes, lid lines level/outer ends down, inner brow ends up
  inno: exprFor('azooz', { lid: [.04, .04], low: [0, 0], slant: [.12, .12], look: [.4, -.08], pupil: 1.1, brow: [B(-18, -15, 2, 6), B(-18, -15, 2, 6)], mouth: { open: 0, smile: .42, width: .88, skew: .05 }, fx: { glow: .4 }, tilt: 6 }),
};
/** Blink: lids close over the first 40 %, stay shut 20 %, reopen over the last 40 % of [t0, t1]. */
function blink(t, [t0, t1]) {
  if (t < t0 || t >= t1) return 0;
  const u = (t - t0) / (t1 - t0);
  return u < .4 ? E.inOutSine(u / .4) : u < .6 ? 1 : 1 - E.inOutSine((u - .6) / .4);
}
/** Mouth while a line is spoken (deterministic syllables from cues.json); null outside the line's flap window. */
function flap(line, t) {
  if (t < line.flap[0] || t >= line.flap[1]) return null;
  const i = line.syls.findIndex(q => t >= q.t0 && t < q.t1);
  if (i < 0) return { open: 0, width: 1, smile: 0 };                  // the short closure between two words
  const s = line.syls[i], u = (t - s.t0) / (s.t1 - s.t0), n = line.syls.length, last = i === n - 1;
  // opens quickly, closes a touch later; the line's last syllable closes over its whole length (no fast snap shut)
  const env = last ? Math.sin(Math.PI * u) : Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.12)), .7);
  // non-labial syllables keep a small floor (the jaw doesn't shut between them) — except that it eases in on the first
  // syllable and out on the last, so the mouth opens from and closes to the resting mouth without a one-frame snap
  const floor = .22 * (i === 0 ? E.inOutSine(seg(u, 0, .3)) : 1) * (last ? 1 - E.inOutSine(seg(u, .45, .85)) : 1);
  return { open: s.open * (s.lab ? env : floor + .78 * env), width: s.width, smile: s.smile };
}
const SETTLE = .12;   // s the speaking mouth takes to settle into the resting mouth after a line
function speak(X, line, t, { bob = 0 } = {}) {
  let f = flap(line, t), k = 1;
  if (!f) {
    if (t < line.flap[1] || t >= line.flap[1] + SETTLE) return X;
    const s = line.syls[line.syls.length - 1];
    f = { open: 0, width: s.width, smile: s.smile }; k = 1 - E.inOutSine(seg(t, line.flap[1], line.flap[1] + SETTLE));
  }
  const M = X.mouth;
  X.mouth = { ...M, shape: 'std', open: f.open, width: lerp(M.width, lerp(M.width, f.width, .7), k), smile: lerp(M.smile, M.smile * .6 + f.smile, k),
    skew: lerp(M.skew, M.skew * .4, k), teeth: 1 };
  X.tilt += bob * f.open;
  X.brow = X.brow.map(b => ({ ...b, y: b.y - 3 * f.open }));
  return X;
}
const lids = (X, k) => { X.lid = X.lid.map(v => Math.max(v, k)); return X; };

function hamoudExpr(t, shot) {
  if (shot === 'A') {
    let X = mixExpr(HX.slump, HX.up, E.inOutSine(seg(t, ...T.sitUp)));
    X = mixExpr(X, HX.hope, E.outCubic(seg(t, ...T.hope)));
    X.fx.glow = 1 - .9 * E.inOutSine(seg(t, ...T.glowOff));          // the screen light leaves him as it turns away
    lids(X, blink(t, T.blinkA));
    return speak(X, LN.l1, t, { bob: 1.5 });
  }
  // C — dead stare; one eye (screen-right) twitches: three flutters, then the tension holds
  const X = mixExpr(HX.dead, HX.dead, 0);
  if (t >= T.twitch[0]) {
    const u = seg(t, ...T.twitch), hold = E.outCubic(u);
    const fl = t < T.twitch[1] ? Math.pow(Math.abs(Math.sin(u * Math.PI * 3)), .8) : 0;
    X.low[1] = .12 + .06 * hold + .1 * fl;                             // the lower lid jumps; the eye stays open
    X.lid[1] = .2 + .03 * hold + .06 * fl;
    X.brow[1] = { ...X.brow[1], y: 2 + 3 * hold + 4 * fl, in: 3 * hold + 2 * fl, out: -3 * hold - 2 * fl };
    X.fx.twitch = fl > .35 ? fl : 0; X.fx.twitchSide = 1;
    X.mouth.skew = .14 * hold;
  }
  return X;
}
function azoozExpr(t, shot) {
  let X;
  if (shot === 'B') {
    X = mixExpr(AX.sip, AX.talk, E.inOutCubic(seg(t, ...T.sipOut)));
    // the lips let go of the straw as the cup starts down: the O opens a touch, then closes into his resting mouth
    if (t >= T.sipOut[0]) {
      const r = E.inOutSine(seg(t, T.sipOut[0], T.sipOut[0] + .18));
      X.mouth = { ...X.mouth, shape: 'std', open: .3 * (1 - r), width: lerp(.5, X.mouth.width, r), smile: lerp(0, X.mouth.smile, r), skew: lerp(0, X.mouth.skew, r), teeth: r < 1 ? 0 : X.mouth.teeth };
    }
    X = mixExpr(X, AX.critic, E.inOutCubic(seg(t, ...T.critic)));
    // the half-second glance down at the screen: eyes drop all the way, lids lower, the head dips toward the laptop
    const g = E.inOutSine(Math.min(seg(t, T.glance[0], T.glance[0] + .08), 1 - seg(t, T.glance[1] - .08, T.glance[1])));
    if (g > 0) {
      X.look = [lerp(X.look[0], .34, g), lerp(X.look[1], .95, g)]; X.lid = X.lid.map(v => lerp(v, .6, g)); X.low = X.low.map(v => lerp(v, .06, g));
      X.tilt += 3.5 * g; X.headDy = 7 * g;
    }
    lids(X, blink(t, T.blinkB));
    X = speak(X, LN.l2, t, { bob: 1.2 });
    X = speak(X, LN.l3, t, { bob: 1.2 });
  } else {
    X = mixExpr(AX.inno, AX.inno, 0);
    const br = E.inOutSine(seg(t, ...T.brows));
    X.brow = X.brow.map(b => ({ ...b, y: b.y - 4 * br }));
    lids(X, blink(t, T.blinkD));
    X = speak(X, LN.l4, t, { bob: 1.4 });
  }
  if (AFLIP) { X.look = [-X.look[0], X.look[1]]; X.tilt = -X.tilt; }   // mirrored figure: same eyeline + head roll on screen
  return X;
}

// ================================================================ props (episode-local)
/** The project cover on the laptop screen: clean, in Arabic, the café palette (it is actually nicely matched). No brands. */
function cover(sw, sh, { dot = true } = {}) {
  const bars = [[.3, .82], [.24, .875], [.27, .93]].map(([w, y]) => `<rect x="${r1(sw * (.5 - w / 2))}" y="${r1(sh * y)}" width="${r1(sw * w)}" height="${r1(sh * .028)}" rx="${r1(sh * .014)}" fill="#A6ADAE"/>`).join('');
  return `<clipPath id="cvclip"><rect width="${sw}" height="${sh}" rx="3"/></clipPath><g clip-path="url(#cvclip)">` +
    `<rect width="${sw}" height="${sh}" fill="#F7F2E7"/>` +
    `<rect width="${sw}" height="${r1(sh * .19)}" fill="#2E5D5C"/><rect y="${r1(sh * .19)}" width="${sw}" height="${r1(sh * .025)}" fill="#E0A43A"/>` +
    `<circle cx="${r1(sw * .03)}" cy="${r1(sh * 1.02)}" r="${r1(sh * .25)}" fill="#C8774F"/><circle cx="${r1(sw * .2)}" cy="${r1(sh * 1.06)}" r="${r1(sh * .15)}" fill="#E0A43A"/>` +
    (dot ? `<circle cx="${r1(sw * .93)}" cy="${r1(sh * .095)}" r="${r1(sh * .045)}" fill="#F7F2E7" opacity=".9"/>` : '') +
    `<text x="${r1(sw / 2)}" y="${r1(sh * .5)}" direction="rtl" text-anchor="middle" font-family="Alexandria" font-weight="800" font-size="${r1(sw * .108)}" fill="#1F2B2D">المشروع النهائي</text>` +
    `<rect x="${r1(sw * .38)}" y="${r1(sh * .575)}" width="${r1(sw * .24)}" height="${r1(sh * .022)}" rx="${r1(sh * .011)}" fill="#C8774F"/>` +
    `<text x="${r1(sw / 2)}" y="${r1(sh * .74)}" direction="rtl" text-anchor="middle" font-family="IBM Plex Sans Arabic" font-weight="600" font-size="${r1(sw * .05)}" fill="#5C6466">إعداد</text>` +
    bars + `</g>`;
}
/** A small pile of printed pages on the table (seen from a little above). */
function papers({ x, y, w = 170, d = 120, n = 5 }) {
  const k = .34; let s = `<ellipse cx="${x + 6}" cy="${y + 8}" rx="${w * .58}" ry="${d * k * .75}" fill="#3A1E0E" opacity=".22"/>`;
  for (let i = 0; i < n; i++) {
    const dx = ((i * 37) % 13) - 6, rot = ((i * 53) % 9) - 4, yy = y - i * 5;
    s += `<g transform="translate(${x + dx},${yy}) rotate(${rot})"><path d="M${-w / 2},${-d * k / 2} L${w / 2},${-d * k / 2} L${w / 2 + 6},${d * k / 2} L${-w / 2 - 6},${d * k / 2}Z" fill="${i % 2 ? '#F4EFE4' : '#FBF8F1'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
      (i === n - 1 ? [-.25, -.05, .15].map(f => `<path d="M${-w * .32},${r1(d * k * f)} L${w * .3},${r1(d * k * f)}" stroke="#9C9A92" stroke-width="3" stroke-linecap="round" opacity=".7"/>`).join('') : '') + `</g>`;
  }
  return `<g filter="url(#cs-wob)">${s}</g>`;
}
/** An empty takeaway cup (paper, lid on, no logo). (x, y) = bottom centre. */
function paperCup({ x, y, sc = 1 }) {
  return `<g transform="translate(${x},${y}) scale(${sc})" filter="url(#cs-wob)"><ellipse cx="6" cy="2" rx="44" ry="10" fill="#3A1E0E" opacity=".22"/>` +
    `<path d="M-30,0 L-38,-118 L38,-118 L30,0 Q0,7 -30,0Z" fill="#F4EEE3" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` +
    `<path d="M10,-112 L4,-4 Q18,-3 30,0 L38,-118Z" fill="#DCD3C4"/>` +
    `<path d="M-35,-84 L35,-84 L32,-40 L-32,-40Z" fill="#C49A6C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M-42,-118 L42,-118 L40,-130 Q0,-138 -40,-130Z" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>` +
    `<path d="M-30,-130 Q0,-150 30,-130" fill="#FFFFFF" stroke="${INK}" stroke-width="3.5"/><ellipse cx="12" cy="-136" rx="6" ry="2.4" fill="${INK}" opacity=".7"/>` +
    `<path d="M-26,-112 L-22,-12" stroke="#fff" stroke-width="5" opacity=".7" stroke-linecap="round"/></g>`;
}

// ================================================================ static layers
const DEFS = charDefs() + sceneDefs();
const SET_H = wall(W, H) + archWindow({ x: 214, y: 250, w: 572, h: 960 }) + pendant({ x: 110, y: 176, w: 120 }) + pendant({ x: 892, y: 210, w: 106 }) + booth(W, 1000 + AY, HTABLE + 20);
// C: the lamps' light stays, their fittings go (at this framing only cut-off fragments of them would show in the corners)
const lampLight = o => pendant(o).split('<g filter="url(#cs-wob)">')[0];
const SET_HC = wall(W, H) + archWindow({ x: 214, y: 250, w: 572, h: 960 }) + lampLight({ x: 110, y: 176, w: 120 }) + lampLight({ x: 892, y: 210, w: 106 }) + booth(W, 1000 + AY, HTABLE + 20);
// the all-nighter's leftovers sit on HIS side of the table (far edge, beside the laptop), so in the reverse shots they are
// behind the foreground laptop, and his forearms (nearer the camera) correctly pass in front of them
const PROPS_H = papers({ x: 92, y: HTABLE + 26, w: 150, d: 110, n: 4 }) + paperCup({ x: 924, y: HTABLE + 30, sc: .82 });
const SET_A = wall(W, H) + shelf({ x: 20, y: 640, w: 220 }) + menuBoard({ x: 700, y: 352, w: 230, h: 192 }) + pendant({ x: 392, y: 150, w: 128 }) + booth(W, 1090, ATABLE + 20);
const OVER = `<rect width="${W}" height="${H}" fill="url(#cs-vig)"/><rect width="${W}" height="${H}" filter="url(#cs-grain)" opacity=".07" style="mix-blend-mode:multiply"/>`;
const camera = (focus, to, k) => `translate(${r1(to[0])},${r1(to[1])}) scale(${k.toFixed(4)}) translate(${r1(-focus[0])},${r1(-focus[1])})`;

// ================================================================ shots
/** Frame x-extent of the laptop lid's silhouette at turn tk (0…1 → 0…180°), from laptop3D's geometry: the lid stands on
 *  the turning axis (the hinge) and leans toward the camera by h·cos(75°) (+ its thickness) at the top. */
function lidSpan(tk) {
  const ph = Math.PI * tk, c = Math.cos(ph), s = Math.sin(ph), lean = HLAP.h * Math.cos(75 * Math.PI / 180) + 9;
  const xs = [-1, 1].flatMap(sx => [sx * HLAP.w / 2 * c, sx * HLAP.w / 2 * c + lean * s]);
  return [HLAP.x + Math.min(...xs) - 6, HLAP.x + Math.max(...xs) + 6];
}
function hamoudShot(t, id) {
  const A = id === 'A';
  const up = A ? E.inOutSine(seg(t, ...T.sitUp)) : 1;
  const Y = HAM.y + HAM.slump * (1 - up);
  const X = hamoudExpr(t, id);
  const tk = A ? E.inOutCubic(seg(t, ...T.turn)) : 1;
  const lap = laptop3D({ ...HLAP, turn: 180 * tk, lift: T.lift * Math.sin(Math.PI * tk), glow: 1, screen: id === 'C' ? (w, h) => cover(w, h, { dot: false }) : cover });
  // hands: on the keyboard (hidden behind the lid) → out to the sides of the base, still behind the lid → turning with it
  // → holding it. A hand comes in front of the lid only once it is clear of the lid's silhouette (or the screen faces us,
  // i.e. the base it holds is nearer than the lid), so it never pops through the lid.
  const hk = A ? E.inOutCubic(seg(t, ...T.handsOut)) : 1;
  const span = lidSpan(tk), ex = lerp(HELBOW[0][0], HELBOW[0][1], up);
  const L = (f) => [(f[0] - HAM.x) / HAM.s, (f[1] - Y) / HAM.s];   // frame → his local units
  const arms = [-1, 1].map(sx => {
    const grip = sx < 0 ? lap.hands.l : lap.hands.r;
    const typing = [HLAP.x + sx * 130, HLAP.y - 40];
    const g = [grip[0] + sx * 18, grip[1] - 4];
    const hand = [lerp(typing[0], g[0], hk), lerp(typing[1], g[1], hk)];
    const clear = sx > 0 ? hand[0] - FINGER > span[1] : hand[0] + FINGER < span[0];
    const o = { x: HAM.x, y: Y, scale: HAM.s, elbow: L([HAM.x + sx * ex, HELBOW[1]]), hand: L(hand), mirror: sx, hsc: .95 };
    return { sleeve: hamoudArm({ ...o, layer: 'sleeve' }), hand: hamoudArm({ ...o, layer: 'hand' }), front: lap.front || clear };
  });
  const bg = id === 'C' ? SET_HC : SET_H, mid = makeHamoud({ x: HAM.x, y: Y, scale: HAM.s, expr: X });
  const fg = table(W, H, HTABLE) + PROPS_H + arms.map(a => a.sleeve + (a.front ? '' : a.hand)).join('') + lap.svg + arms.map(a => (a.front ? a.hand : '')).join('');
  if (id !== 'C') return bg + mid + fg;
  // C — slow push-in to a close-up of his face. A 2.5-D dolly: the table + laptop (nearer) grow faster and drop out of
  // the frame, the wall behind grows slower. Each layer is re-drawn at its scale (sharp).
  // one curve over the whole shot: a short ease-in, then a constant slow push that is still moving at the cut to D
  const u = seg(t, ...T.push), a = T.pushIn / (T.push[1] - T.push[0]);
  const k = (u < a ? u * u / (2 * a) : u - a / 2) / (1 - a / 2);
  const z = lerp(T.pushK0, T.pushK, k);
  const kk = (z - 1) / (T.pushK - 1), to = [lerp(FACE_H[0], 490, kk), lerp(FACE_H[1], 820, kk)];
  const cam = (zz, dy = 0) => `<g transform="${camera(FACE_H, [to[0], to[1] + dy], zz)}">`;
  return cam(1 + (z - 1) * T.bgPar) + bg + '</g>' + cam(z) + mid + '</g>' + cam(1 + (z - 1) * T.fgPar, T.fgDrop) + fg + '</g>';
}
function azoozShot(t, id) {
  const X = azoozExpr(t, id), Bs = id === 'B';
  // the cup leaves the lips a beat after they let go of the straw (sipOut[0]), and is down by sipOut[1]
  const sipK = Bs ? 1 - E.inOutCubic(seg(t, T.sipOut[0] + .05, T.sipOut[1])) : 0;
  const breathe = 2.5 * Math.sin(2 * Math.PI * .3 * t);
  // B: lounging back, sunk into the booth, upright on screen (lean ≈ +1°); D: sits up, a hair forward, engaged
  const lean = (Bs ? 1 : 1.5) * (AFLIP ? -1 : 1);
  const o = { x: AZ.x, y: AZ.y + (Bs ? AZB.dy : 0) + breathe, scale: AZ.s * (Bs ? AZB.k : 1), lean, flip: AFLIP, expr: X, sipK, headDy: X.headDy || 0 };
  const lap = laptop3D({ ...ALAP, turn: 0, glow: 1 });
  let s = SET_A + makeAzooz({ ...o, only: 'back' }) + table(W, H, ATABLE) + makeAzooz({ ...o, only: 'front' }) + lap.svg;
  // D: a touch tighter; framed a little higher so the cup and his hand sit above the two-line subtitle box
  if (id === 'D') s = `<g transform="${camera(FACE_A, [FACE_A[0], FACE_A[1] - 26], T.tightD)}">${s}</g>`;
  return s;
}
function frameSVG(t) {
  const sh = shotAt(t);
  if (sh.set === 'black') return '';
  const body = sh.set === 'hamoud' ? hamoudShot(t, sh.id) : azoozShot(t, sh.id);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}${OVER}</svg>`;
}

// ================================================================ fonts, mark, subtitles
await povFonts();
const allText = CUES.lines.map(l => l.text + ' ' + l.tag).join(' ') + ' المشروع النهائي إعداد المنيو سبانش لاتيه آيس أمريكانو كرك 404';
await Promise.all(['700 66px "IBM Plex Sans Arabic"', '700 27px "IBM Plex Sans Arabic"', '600 25px "IBM Plex Sans Arabic"', '800 44px "Alexandria"', '800 32px "JetBrains Mono"']
  .map(f => document.fonts.load(f, allText)));
$('logo').innerHTML = wordmarkSVG({ width: 120, body: BRAND.paper, dot: BRAND.lime });
const SUBS = CUES.lines.map(ln => {
  const w = document.createElement('div'); w.className = 'subw';
  const box = document.createElement('div'); box.className = 'sub';
  const words = ln.text.split(' ');
  if (ln.br) box.append(words.slice(0, ln.br).join(' '), document.createElement('br'), words.slice(ln.br).join(' '));
  else box.textContent = ln.text;
  const tag = document.createElement('div'); tag.className = 'who ' + ln.who; tag.textContent = ln.tag;
  w.append(box, tag); $('subs').appendChild(w);
  return { ln, el: w };
});

// ================================================================ seek

function seek(t) {
  $('art').innerHTML = frameSVG(t);   // rebuilt from t every time
  const black = t >= T.black;
  $('black').style.display = black ? 'block' : 'none';
  $('logo').style.display = black ? 'none' : 'block';
  for (const { ln, el } of SUBS) {
    const on = !black && t >= ln.sub[0] && t < ln.sub[1];
    if (!on) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
    const k = ln.cont ? 1 : seg(t, ln.sub[0], ln.sub[0] + CUES.pop);   // a same-speaker follow-on line swaps in place
    css(el, { display: 'block', opacity: clamp(k * 1.6).toFixed(3), transform: `translateX(-50%) scale(${lerp(.9, 1, E.outBack(k, 1.6)).toFixed(4)})` });
  }
}

window.EP01 = { cues: CUES, frameSVG, shotAt };
boot({ width: W, height: H, fps: CUES.fps, duration: CUES.duration, seek });
