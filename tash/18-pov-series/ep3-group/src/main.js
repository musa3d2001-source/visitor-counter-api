// POV EP03 «ارحم ملف القروب.» — "POV: you're the group-project file… and the whole group has you open at once"
// A fork of ep2's rig (../../ep2-students/src): the same generic slide editor and the same slide character, now the group's
// shared file. Every visual is a pure function of t (seconds). Timing and copy come from ./cues.json (written by
// build_cues.py), the same file ../audio.py reads. Kit: /18-pov-series/common/ (eyes, captions, dots wipe); end card:
// ./endcard-ep3.js (a copy of ep2's, no episode label).
import { boot, clamp, lerp, E, spring, rng, grain, css } from '/_system/motion/kit.js';
import { makeEyes, exprAt, blinkShape, pose, blendPose, makeCaption, povFonts, makeDotsWipe } from '/18-pov-series/common/index.js';
import { makeEndcard, EC, CONTACT } from './endcard-ep3.js';
import { wordmarkSVG } from '/_system/brand/logo.mjs';

const CUES = await (await fetch(new URL('./cues.json', import.meta.url))).json();
const { T, copy: K } = CUES;
const Q = new URLSearchParams(location.search);
const POSTER = Q.has('poster');

await povFonts();
await Promise.all([
  document.fonts.load('900 122px "Alexandria"', K.slide_title), document.fonts.load('800 92px "Alexandria"', K.slide_title),
  document.fonts.load('700 80px "IBM Plex Sans Arabic"', K.slide_title), document.fonts.load('700 30px "IBM Plex Sans Arabic"', K.chips.join(' ')),
  document.fonts.load('600 34px "IBM Plex Sans Arabic"', K.win_title[2]), document.fonts.load('500 50px "IBM Plex Sans Arabic"', K.notif), document.fonts.load('700 50px "IBM Plex Sans Arabic"', K.notif),
  document.fonts.load('700 40px "Alexandria"', K.cards.join(' ')), document.fonts.load('600 22px "IBM Plex Sans Arabic"', K.view_only),
]);

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const seg = (t, a, b) => clamp((t - a) / (b - a));
const decay = (t, t0, tau = 0.09, f = 3.4) => { const d = t - t0; return d < 0 ? 0 : Math.exp(-d / tau) * Math.cos(2 * Math.PI * f * d); };
const bump = k => Math.sin(Math.PI * clamp(k));
const f2 = v => v.toFixed(2);
const SX = 70, SY = 662, SW = 940, SH = 529;       // the slide in RIG coordinates (ep2's editor design space)
const RIG = { s: 1.1, tx: 540 - 540 * 1.1, ty: 0 }; // ep2: the whole editor is scaled ×1.1 about the frame's centre line
const rigPt = (x, y) => ({ x: RIG.tx + RIG.s * x, y: RIG.ty + RIG.s * y });
const C = { ink: '#0B0B0B', paper: '#F5F5E9', lime: '#C6FF00', smoke: '#8E9088', char: '#1A1A18', line: '#2C2C29' };
const CUT = CUES.wipe.cut;

function el(tag, parent, attrs = {}, text = null) {
  const e = tag.startsWith('svg:') ? document.createElementNS(NS, tag.slice(4)) : document.createElement(tag);
  for (const k in attrs) {
    if (k === 'style') css(e, attrs.style);
    else if (k === 'class') e.setAttribute('class', attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
function svgIn(parent, markup) { parent.insertAdjacentHTML('beforeend', markup); return parent.lastElementChild; }
const CHECK = [];   // every rendered Arabic string, checked letter for letter against cues.json (window.EP3.check)
function same(name, got, want) { CHECK.push({ name, ok: got === want }); if (got !== want) console.error('text mismatch:', name); }

// ============================================================ the editor (static): ep2's rig
$('clockText').textContent = K.clock; same('clock', $('clockText').textContent, K.clock);
$('counter').textContent = K.counter; same('counter', $('counter').textContent, K.counter);
$('rig').style.transform = `translate(${f2(RIG.tx)}px, ${f2(RIG.ty)}px) scale(${RIG.s})`;
const TBX = 918;
(function toolbar() {   // generic icons only, right → left like an Arabic UI (ep2's set)
  const s = $('toolbar'), st = `fill="none" stroke="${C.smoke}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"`, y = 33;
  const ic = {
    text: x => `<path d="M${x - 13} ${y - 12} H${x + 13} M${x} ${y - 12} V${y + 13}" ${st}/>`,
    image: x => `<rect x="${x - 15}" y="${y - 12}" width="30" height="24" rx="4" ${st}/><path d="M${x - 11} ${y + 8} L${x - 3} ${y - 1} L${x + 3} ${y + 5} L${x + 7} ${y + 1} L${x + 12} ${y + 8}" ${st}/><circle cx="${x + 6}" cy="${y - 5}" r="2.6" fill="${C.smoke}"/>`,
    shapes: x => `<circle cx="${x - 5}" cy="${y - 4}" r="9" ${st}/><rect x="${x - 1}" y="${y - 1}" width="15" height="14" rx="2" ${st}/>`,
    table: x => `<rect x="${x - 15}" y="${y - 12}" width="30" height="24" rx="3" ${st}/><path d="M${x - 15} ${y - 3} H${x + 15} M${x - 15} ${y + 5} H${x + 15} M${x - 3} ${y - 12} V${y + 12}" ${st}/>`,
    list: x => `<circle cx="${x + 12}" cy="${y - 9}" r="2.6" fill="${C.smoke}"/><circle cx="${x + 12}" cy="${y}" r="2.6" fill="${C.smoke}"/><circle cx="${x + 12}" cy="${y + 9}" r="2.6" fill="${C.smoke}"/><path d="M${x + 4} ${y - 9} H${x - 15} M${x + 4} ${y} H${x - 11} M${x + 4} ${y + 9} H${x - 15}" ${st}/>`,
    align: x => `<path d="M${x + 14} ${y - 10} H${x - 14} M${x + 14} ${y - 3} H${x - 4} M${x + 14} ${y + 4} H${x - 14} M${x + 14} ${y + 11} H${x - 2}" ${st}/>`,
    magic: x => `<path d="M${x - 12} ${y + 12} L${x + 6} ${y - 6}" ${st}/><path d="M${x + 9} ${y - 15} L${x + 11} ${y - 10} L${x + 16} ${y - 8} L${x + 11} ${y - 6} L${x + 9} ${y - 1} L${x + 7} ${y - 6} L${x + 2} ${y - 8} L${x + 7} ${y - 10} Z" fill="${C.smoke}"/>`,
  };
  let m = ''; const order = ['text', 'image', 'shapes', 'table', 'list', 'align'];
  order.forEach((k, i) => { m += ic[k](TBX - i * 74); });
  m += `<path d="M${TBX - 6 * 74 + 26} 16 V50" stroke="${C.line}" stroke-width="3"/>`;
  m += ic.magic(TBX - 6 * 74 - 22);
  // the present ▶ pill («اللي بيقدّم بس» clicks it)
  m += `<rect id="tbPlay" x="64" y="12" width="96" height="42" rx="21" fill="#262624"/><path id="tbPlayTri" d="M102 22 L102 44 L120 33 Z" fill="${C.paper}"/>`;
  s.innerHTML = m;
})();
const TB_PLAY = { x: 36 + 112, y: 500 + 66 + 33 };   // rig position of the ▶ pill's centre

// ---- the thumbnail strip: before = every member's own style (greys only, no colour bands); after = 5+ matching slides
const thumbs = (function () {
  const s = $('thumbs'); let m = '<g transform="translate(-40 0)">';
  const X = i => 830 - i * 166;
  for (let i = 0; i < 6; i++) {
    const x = X(i), y = 12;
    m += `<g class="thB" data-i="${i}">`;
    if (i === 0) {   // the live thumbnail: the slide itself (title bar + the two eyes)
      m += `<rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="#FBFBF8"/>
        <rect class="tbTitle" x="${x + 40}" y="${y + 9}" width="70" height="11" rx="3" fill="#8E9088"/>
        <circle cx="${x + 62}" cy="${y + 50}" r="9" fill="#FBFBF8" stroke="#0B0B0B" stroke-width="2.5"/><circle cx="${x + 88}" cy="${y + 50}" r="9" fill="#FBFBF8" stroke="#0B0B0B" stroke-width="2.5"/>
        <circle cx="${x + 63}" cy="${y + 51}" r="3.6" fill="#0B0B0B"/><circle cx="${x + 89}" cy="${y + 51}" r="3.6" fill="#0B0B0B"/>`;
    } else if (i === 1) {   // someone's dark theme
      m += `<rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="#3A3A37"/><rect x="${x + 20}" y="${y + 18}" width="96" height="12" rx="3" fill="#BDBDB5"/>
        <rect x="${x + 20}" y="${y + 40}" width="60" height="6" rx="2" fill="#8E9088"/><rect x="${x + 20}" y="${y + 52}" width="74" height="6" rx="2" fill="#8E9088"/>`;
    } else if (i === 2) {   // a big picture, tiny text
      m += `<rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="#FBFBF8"/><rect x="${x + 10}" y="${y + 12}" width="62" height="60" rx="2" fill="#A9AAA3"/>
        <rect x="${x + 84}" y="${y + 20}" width="52" height="5" rx="2" fill="#8E9088"/><rect x="${x + 84}" y="${y + 31}" width="40" height="5" rx="2" fill="#8E9088"/><rect x="${x + 84}" y="${y + 42}" width="48" height="5" rx="2" fill="#8E9088"/>`;
    } else if (i === 3) {   // a tilted heading and a circle
      m += `<rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="#E6E6E0"/><rect x="${x + 22}" y="${y + 26}" width="106" height="16" rx="3" fill="#6F716A" transform="rotate(-9 ${x + 75} ${y + 34})"/>
        <circle cx="${x + 75}" cy="${y + 62}" r="13" fill="none" stroke="#8E9088" stroke-width="3"/>`;
    } else if (i === 4) {   // two columns of tiny lines
      m += `<rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="#FBFBF8"/>` + [0, 1, 2, 3, 4].map(k => `<rect x="${x + 14}" y="${y + 14 + k * 12}" width="54" height="5" rx="2" fill="#A9AAA3"/><rect x="${x + 82}" y="${y + 14 + k * 12}" width="54" height="5" rx="2" fill="#A9AAA3"/>`).join('');
    } else {                // one huge dark word-block
      m += `<rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="#CFCFC8"/><rect x="${x + 16}" y="${y + 30}" width="118" height="24" rx="4" fill="#2E2E2B"/>`;
    }
    m += `</g><g class="thA" data-i="${i}" style="display:none">
      <rect x="${x}" y="${y}" width="150" height="84" rx="5" fill="${C.paper}"/><circle cx="${x + 34}" cy="${y + 34}" r="17" fill="${C.lime}"/>
      <rect x="${x + 136 - [54, 62, 46, 58, 50, 60][i]}" y="${y + 18}" width="${[54, 62, 46, 58, 50, 60][i]}" height="9" rx="2" fill="${C.ink}"/>
      <rect x="${x + 136 - [40, 30, 44, 36, 42, 34][i]}" y="${y + 33}" width="${[40, 30, 44, 36, 42, 34][i]}" height="9" rx="2" fill="${C.ink}"/>
      ${[0, 1, 2].map(k => `<rect x="${x + 16 + k * 41}" y="${y + 60}" width="36" height="16" rx="4" fill="none" stroke="${C.ink}" stroke-width="2"/>`).join('')}</g>`;
  }
  m += `<rect x="826" y="8" width="158" height="92" rx="8" fill="none" stroke="${C.paper}" stroke-width="3.5"/></g>`;
  s.innerHTML = m;
  return { B: [...s.querySelectorAll('.thB')], A: [...s.querySelectorAll('.thA')], title: s.querySelector('.tbTitle') };
})();

// ---- the file name (window title chip): its centre is fixed; it resizes per name
const win = $('winTitle'), winText = $('winText');
const WIN = (() => {   // measured with a free-standing span in the chip's own font
  const m = el('span', document.body, { style: { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap', font: '600 34px "IBM Plex Sans Arabic", sans-serif', letterSpacing: '0' }, lang: 'ar', dir: 'rtl' });
  const out = K.win_title.map(txt => { m.textContent = txt; return { txt, w: Math.ceil(m.offsetWidth) + 48 }; });
  m.remove(); return out;
})();
const clockR = $('clock').offsetLeft + $('clock').offsetWidth;                  // app x of the clock chip's right edge
const WIN_CX = Math.max(504, Math.ceil(clockR + 20 + Math.max(...WIN.map(w => w.w)) / 2));   // app x of the chip centre
if (WIN_CX + Math.max(...WIN.map(w => w.w)) / 2 > 1008 - 60 - 34 - 16) console.warn('window title chip reaches the menu icon');
function winAt(t) {   // [index, pop k]
  const sw = [[T.rename[0], 1], [T.rename[1], 2], [T.win_final, 3]];
  let idx = 0, t0 = -1; for (const [ts, i] of sw) if (t >= ts) { idx = i; t0 = ts; }
  return { idx, k: t0 < 0 ? 1 : seg(t, t0, t0 + 0.22) };   // review round 2: a 0.22 s pulse (was 0.16)
}

// ============================================================ the slide: layers, eyes, content
const inner = $('slideInner'), outer = $('slideOuter'), paper = $('paper'), before = $('before'), after = $('after');
const contact = el('div', null, { style: { position: 'absolute', left: '-50px', top: (SH - 34) + 'px', width: (SW + 100) + 'px', height: '84px', opacity: '0',
  background: 'radial-gradient(ellipse 50% 50% at 50% 46%, rgba(0,0,0,.78) 0%, rgba(0,0,0,.5) 42%, rgba(0,0,0,0) 74%)' } });
$('slideWrap').insertBefore(contact, outer);
const EYE = 190, FACE0 = { x: 470, y: 368 };       // eye height 190 slide px = ~209 px on the page (the brief: "about 220").
// y 368 (was 352, review fix): 16 px lower, so the brows have room under the big WordArt title
const eyes = makeEyes({ size: EYE });
inner.appendChild(eyes.el);
const beforeOver = el('div', inner, { style: { position: 'absolute', left: '0', top: '0', width: SW + 'px', height: SH + 'px' } });
const afterOver = el('div', inner, { style: { position: 'absolute', left: '0', top: '0', width: SW + 'px', height: SH + 'px' } });

// ---- the slide title «إدارة الوقت»: plain placeholder + three loud versions (u1, u2, u3)
const TTL = { x: 470, y: 102 };
const ttlBox = el('div', before, { style: { position: 'absolute', left: TTL.x + 'px', top: TTL.y + 'px', width: '0', height: '0' } });
function ring(r, color, n = 16) { const a = []; for (let i = 0; i < n; i++) a.push(`${f2(r * Math.cos(i * 2 * Math.PI / n))}px ${f2(r * Math.sin(i * 2 * Math.PI / n))}px 0 ${color}`); return a; }
const VERS = {};
{
  const mk = (name, layers, base) => {
    const w = el('div', ttlBox, { style: { position: 'absolute', left: '0', top: '0', width: '0', height: '0' } });
    const ls = layers.map(([cls, size, shadow]) => { const d = el('div', w, { class: 'ttl ' + cls, lang: 'ar', dir: 'rtl' }, K.slide_title); if (size) d.style.fontSize = size + 'px'; if (shadow) d.style.textShadow = shadow; return d; });
    const bw = ls[0].offsetWidth, bh = ls[0].offsetHeight;
    for (const d of ls) css(d, { left: (-bw / 2) + 'px', top: (-bh / 2) + 'px' });
    ls.forEach((d, i) => same(`title ${name} layer ${i}`, d.textContent, K.slide_title));
    const sel = el('div', w, { class: 'sel', style: { left: f2(-bw / 2 - 14) + 'px', top: f2(-bh / 2 + bh * 0.08) + 'px', width: (bw + 28) + 'px', height: f2(bh * 0.86) + 'px', display: 'none' } });
    for (const [x, y] of [[0, 0], [50, 0], [100, 0], [0, 50], [100, 50], [0, 100], [50, 100], [100, 100]]) el('i', sel, { style: { left: `calc(${x}% - 7px)`, top: `calc(${y}% - 7px)` } });
    w.style.display = 'none';
    VERS[name] = { w, base, bw, bh, sel };
  };
  mk('plain', [['ttl-plain', 0, '']], { rot: 0, skew: 0 });
  const blueRing = r => [...ring(r, '#1736E6'), '10px 14px 8px rgba(0,0,0,.18)'].join(',');
  mk('u1', [['ttl-u back', 96, blueRing(4.5)], ['ttl-u front', 96, '']], { rot: -4, skew: 0 });
  mk('u2', [['ttl-u back', 100, blueRing(5.5)], ['ttl-u front', 100, '']], { rot: 3, skew: -14 });
  const ext = [...ring(3.4, '#0B1A8C')]; for (let k = 1; k <= 13; k++) ext.push(`${f2(k * 0.95)}px ${f2(k * 1.05)}px 0 ${k < 13 ? '#1530C8' : '#081257'}`);
  ext.push('18px 24px 10px rgba(0,0,0,.28)');
  mk('u3', [['ttl-u back', 112, ext.join(',')], ['ttl-u front', 112, '']], { rot: -6, skew: 0 });   // ep2's WordArt recipe, bigger (112: review fix, was 122)
}
// ---- REVIEW FIX (8 Dec): the brows never touch the slide title. Each version's ink-bottom profile is measured once (canvas,
// same font, + the loud versions' outline ring and extrusion); every frame it is mapped through the version's current
// transform, and each brow is pushed down just enough that its ink top stays BROW_CLEAR slide px under the title ink above it.
const BROW_CLEAR = 22;   // slide px = 24 px or more on the page (rig ×1.1, camera ≥ 1); measured ≥ 22 px with the slide stretch
const INK = {};
for (const name in VERS) {
  const V = VERS[name], layers = [...V.w.querySelectorAll('.ttl')], front = layers[layers.length - 1], cs = getComputedStyle(front);
  V.w.style.display = '';
  const sp = document.createElement('span'); sp.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  front.appendChild(sp); const base = sp.offsetTop; sp.remove();
  V.w.style.display = 'none';
  const pad = 60, W = Math.ceil(V.bw + 2 * pad), H = Math.ceil(V.bh + 2 * pad);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cx.direction = 'rtl'; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
  cx.fillStyle = '#000'; cx.fillText(K.slide_title, W / 2, pad + base);
  const tw = cx.measureText(K.slide_title).width;
  if (Math.abs(tw - V.bw) > 6) console.warn(`title ink profile ${name}: canvas width ${tw.toFixed(1)} vs box ${V.bw}`);
  const d = cx.getImageData(0, 0, W, H).data, bot = new Float32Array(W).fill(NaN);
  for (let x = 0; x < W; x++) for (let y = H - 1; y >= 0; y--) if (d[(y * W + x) * 4 + 3] > 40) { bot[x] = y; break; }
  const ext = name === 'u3' ? 13 : 0, ringR = { plain: 0, u1: 4.5, u2: 5.5, u3: 3.4 }[name];
  const pts = [];
  for (let x = 0; x < W; x += 2) {
    let b = bot[x];
    for (let k = 1; k <= ext; k++) { const xs = Math.round(x - k * 0.95); if (xs >= 0 && !isNaN(bot[xs])) b = isNaN(b) ? bot[xs] + 1.05 * k : Math.max(b, bot[xs] + 1.05 * k); }
    if (!isNaN(b)) pts.push([x - W / 2, b + ringR + 1 - pad - V.bh / 2]);
  }
  INK[name] = pts;
}
let TITLE_NOW = null;   // the visible version + its transform this frame (set by renderBefore)
function titleInkBottom(xa, xb) {   // lowest title ink (slide y) over slide x in [xa, xb]
  const tn = TITLE_NOW; if (!tn) return -1e9;
  const r = tn.rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), tk = Math.tan(tn.sk * Math.PI / 180);
  let m = -1e9;
  for (const [lx, ly] of INK[tn.v]) {
    let x = lx * tn.sx; const y = ly * tn.sy; x += y * tk;
    const X = x * c - y * s + tn.x + TTL.x, Y = x * s + y * c + tn.y + TTL.y;
    if (X >= xa && X <= xb && Y > m) m = Y;
  }
  return m;
}
// a brow's ink (top y, x span) in eye-pair px, with the kit's own brow maths (common/eyes.js drawEye)
const EB0 = EYE / 2, EA0 = EB0 * 0.8, EGAP = EYE * 0.1, EBT = EYE * 0.155;
function browSpan(Pe, side, squash, fs) {
  const inner = side === 'L' ? 1 : -1, sc = Pe.scale * fs, sx = Pe.sx * (1 + squash * 0.55), sy = Pe.sy * (1 - squash);
  const A = EA0 * sc * sx, B = EB0 * sc * sy, cx = -inner * (A + EGAP / 2);
  const th = Pe.browAngle, h = EA0 * 0.8 * Pe.browLen * sc * Math.min(1, sx);
  const bcx = cx + inner * Pe.browX * EA0, bcy = -B - EB0 * 0.44 * sc + Pe.browY * EB0;
  const vx = inner * h * Math.cos(th), vy = h * Math.sin(th), arch = Pe.browArch * h * 1.2;
  const pin = [bcx + vx, bcy + vy], pout = [bcx - vx, bcy - vy], ctl = [bcx + inner * Math.sin(th) * arch, bcy - Math.cos(th) * arch];
  const bt = EBT * Pe.browThick * sc;
  let top = 1e9, x0 = 1e9, x1 = -1e9;
  for (let k = 0; k <= 16; k++) {
    const u = k / 16, a = (1 - u) ** 2, b = 2 * u * (1 - u), c = u * u, w = bt * lerp(1, 0.6, u) * (0.9 + 0.2 * Math.sin(Math.PI * u)) / 2;
    const x = a * pin[0] + b * ctl[0] + c * pout[0], y = a * pin[1] + b * ctl[1] + c * pout[1];
    top = Math.min(top, y - w); x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w);
  }
  return { top, x0, x1 };
}
const TITLE_SW = [[T.ugly1, 'u1'], [T.back1, 'plain'], [T.ugly2, 'u2'], [T.back2, 'plain'], [T.ugly3, 'u3']];
const SELECT = [[T.c1_click, T.ugly1], [T.back1 - 0.1, T.back1], [T.ugly2 - 0.03, T.ugly2], [T.back2 - 0.1, T.back2], [T.ugly3 - 0.045, T.ugly3]];
function titleAt(t) {
  let v = 'plain', t0 = -9; for (const [ts, n] of TITLE_SW) if (t >= ts) { v = n; t0 = ts; }
  return { v, t0 };
}

/// ============================================================ cursors (the group): rig coordinates, on the editor only
const cursorClip = el('div', $('rig'), { style: { position: 'absolute', left: '36px', top: '500px', width: '1008px', height: '1560px', overflow: 'hidden', borderRadius: '24px 24px 0 0' } });
const curLayer = el('div', cursorClip, { style: { position: 'absolute', left: '-36px', top: '-500px', width: '1080px', height: '2060px' } });   // children use rig coordinates
const ARROW = 'M0 0 L0 50 L12 39 L21 60 L30 56 L21 36 L37 36 Z';
const CUR_S = 1.5;   // review fix: arrows 90 rig px tall (≈ 99 px on the page; were 60)
const CUR_LOOK = [
  { fill: C.ink, stroke: C.paper, sw: 3.4 },                      // 1 «أبو الخطوط»
  { fill: C.paper, stroke: C.ink, sw: 3.6 },                      // 2 «المنظّم»
  { fill: C.smoke, stroke: C.ink, sw: 3.4 },                      // 3 «اللي بيقدّم بس»
  { fill: 'rgba(26,26,24,0.32)', stroke: '#1A1A18', sw: 3.0 },   // 4 «واحد ما نعرفه»: a faint ghost arrow
];
const arrowSVG = (k, s = 1) => `<svg width="${f2(60 * s)}" height="${f2(80 * s)}" viewBox="-6 -6 60 80" style="left:${f2(-6 * s)}px;top:${f2(-6 * s)}px"><path d="${ARROW}" fill="${CUR_LOOK[k].fill}" stroke="${CUR_LOOK[k].stroke}" stroke-width="${CUR_LOOK[k].sw}" stroke-linejoin="round"/></svg>`;
const eyeIcon = (sz, col) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12 C5 6.5 19 6.5 22 12 C19 17.5 5 17.5 2 12 Z"/><circle cx="12" cy="12" r="3.2" fill="${col}"/></svg>`;
function makeTag(parent, size) {   // review fix: dark text #2C2C29 (was grey #5E605A on light grey), sizes 40 (before) / 32 (after)
  const t = el('div', parent, { class: 'tag', lang: 'ar', dir: 'rtl' });
  t.style.fontSize = size + 'px';
  const sp = el('span', t, {}, K.view_only); t.insertAdjacentHTML('beforeend', eyeIcon(Math.round(size * 1.05), '#2C2C29'));
  same('view-only tag', sp.textContent, K.view_only);
  return t;
}
// the drag-select box «المنظّم» pulls over the eyes in the first second (under the cursors)
const marq = el('div', curLayer, { style: { position: 'absolute', left: '0', top: '0', width: '0', height: '0', boxSizing: 'border-box',
  border: '3px dashed #6F716A', background: 'rgba(142,144,136,0.10)', display: 'none' } });
const CHIP_FS = [36, 36, 36, 42];   // review fix: «واحد ما نعرفه» 42 (was 36)
const CURS = [0, 1, 2, 3].map(k => {
  const root = el('div', curLayer, { class: 'cur' }); root.innerHTML = arrowSVG(k, CUR_S);
  const chip = el('div', root, { class: 'chip k' + (k + 1), lang: 'ar', dir: 'rtl' }, K.chips[k]);
  chip.style.fontSize = CHIP_FS[k] + 'px';
  same('chip ' + (k + 1), chip.textContent, K.chips[k]);
  return { k, root, chip, cw: chip.offsetWidth, ch: chip.offsetHeight };
});
// chip box relative to the arrow tip (review fix: no chip ever sits on the title ink):
//  1 «أبو الخطوط» above-left of the tip (it works the title's top-right handle, so the chip lands on the toolbar strip)
//  2 «المنظّم» under the arrow, to the left (left of the title, above nothing but slide)
//  3 «اللي بيقدّم بس» right of the arrow, on the toolbar strip beside ▶
//  4 «واحد ما نعرفه» left of the arrow, his tag left of the chip (the row lives on the thumbnail strip, under the slide)
const CHIP_AT = [
  c => ({ x: -c.cw - 2, y: -c.ch - 16, o: '100% 100%' }),
  c => ({ x: -c.cw + 26, y: 96, o: '100% 0' }),
  c => ({ x: 64, y: -22, o: '0 50%' }),
  c => ({ x: -c.cw - 12, y: 16, o: '100% 0' }),
];
CURS.forEach(c => { const a = CHIP_AT[c.k](c); c.at = a; css(c.chip, { left: a.x + 'px', top: a.y + 'px', transformOrigin: a.o }); });
curLayer.insertBefore(CURS[2].root, CURS[1].root);   // «اللي بيقدّم بس» runs up to ▶ past «المنظّم»: his arrow passes UNDER that chip, never over its letters
const tag4 = makeTag(curLayer, 40);   // the viewer's «عرض فقط» tag: lives on its own so it can float alone after he poofs
const TAG4 = { w: tag4.offsetWidth, h: tag4.offsetHeight };
const TAG_GAP = 18, TAG_POP = 0.06;   // rig px between the tag's right edge and the chip's live left edge (≈ 20 page px); the burst (s)
const TAG_FLOAT = { x: 515, y: 1182 };   // rig px: where the tag's centre floats to and bursts (face centre 540, 1030; eye bottoms ≈ 1125;
                                         // the screen-right eye's tear runs down at x ≈ 633–663)

// cursor paths: [t, x, y, ease] (rig coordinates of the arrow tip); 'h' = hold
const A = T.arrive;
const C4_AT = { x: 834, y: 1238 };   // the viewer: on the thumbnail strip under the slide's right half; [tag][chip][arrow] reads right → left
const HTR = { x: SX + TTL.x + VERS.plain.bw / 2 + 14, y: SY + TTL.y - VERS.plain.bh / 2 + VERS.plain.bh * 0.08 };   // the plain title's top-right handle
const GRAB = { x: 272, y: 826 };   // «المنظّم» grabs the loud title by its bottom-left corner (tip under «ت», the arrow hangs below the letters)
const POKE = { x: 382, y: 866 };   // the screen-left brow's outer end during the shock
const MARQ0 = { x: 352, y: 852 };   // the select box's first corner (above-left of the eyes, under the title)
const PATHS = [
  [[0, 1130, 520], [A[0] - 0.13, 1130, 520, 'h'], [A[0], 730, 846, 'outExpo'], [0.9, 742, 836, 'linear'],
    [T.c1_click - 0.01, HTR.x, HTR.y, 'outCubic'], [1.14, 800, 676, 'outCubic'], [T.ugly2 - 0.07, 800, 676, 'h'], [T.ugly2 - 0.03, HTR.x, HTR.y, 'outCubic'],
    [1.5, 818, 664, 'outCubic'], [T.ugly3 - 0.09, 818, 664, 'h'], [T.ugly3 - 0.05, HTR.x, HTR.y, 'outCubic'], [1.94, 872, 640, 'outCubic'], [T.poof1, 874, 642, 'linear']],
  [[0, -60, 520], [A[1] - 0.13, -60, 520, 'h'], [A[1], 360, 868, 'outExpo'], [T.marquee[0] - 0.02, MARQ0.x, MARQ0.y, 'outCubic'],
    [T.marquee[1], 734, 1166, 'inOutSine'], [1.12, GRAB.x, GRAB.y, 'outCubic'],
    [T.back1 - 0.1, GRAB.x, GRAB.y, 'h'], [T.back1, GRAB.x - 34, GRAB.y + 2, 'inOutQuad'], [T.back2 - 0.13, GRAB.x, GRAB.y, 'outCubic'], [T.back2 - 0.1, GRAB.x, GRAB.y, 'h'],
    [T.back2, GRAB.x - 34, GRAB.y + 2, 'inOutQuad'], [2.0, 296, 914, 'outCubic'], [4.2, 300, 918, 'linear'], [4.5, 314, 908, 'inOutSine'], [5.2, 330, 896, 'inOutSine'], [5.4, 334, 862, 'inOutSine'], [CUT, 334, 860, 'linear']],
  [[0, -60, 1500], [A[2] - 0.13, -60, 1500, 'h'], [A[2], 150, 1110, 'outExpo'], [0.7, 156, 1104, 'linear'], [T.poke - 0.005, POKE.x, POKE.y, 'outCubic'],
    [0.98, 166, 1096, 'outCubic'], [1.62, 158, 1104, 'linear'], [1.80, TB_PLAY.x + 16, TB_PLAY.y + 28, 'inOutCubic'], [1.94, TB_PLAY.x + 12, TB_PLAY.y + 22, 'linear'],
    [T.c3_click - 0.03, TB_PLAY.x + 4, TB_PLAY.y + 2, 'outCubic'], [T.poof3, TB_PLAY.x + 6, TB_PLAY.y + 4, 'linear']],
  [[0, 1130, 1500], [A[3] - 0.13, 1130, 1500, 'h'], [A[3], C4_AT.x, C4_AT.y, 'outExpo'], [T.poof4, C4_AT.x, C4_AT.y, 'h']],
];
const EZ = { ...E, inOutQuad: x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2) };
function pathAt(P, t) {
  let i = 0; while (i < P.length - 1 && t >= P[i + 1][0]) i++;
  const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
  if (a === b || t <= a[0]) return { x: a[1], y: a[2] };
  const e = b[3] === 'h' ? 0 : (EZ[b[3]] || EZ.linear)(seg(t, a[0], b[0]));
  return { x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], e) };
}
const CLICKS = [[T.c1_click, T.ugly2 - 0.02, T.ugly3 - 0.04], [T.marquee[0]], [T.poke, T.c3_click], []];
const HOLDS = [[], [[T.marquee[0], T.marquee[1]], [T.back1 - 0.1, T.back1], [T.back2 - 0.1, T.back2]], [], []];   // C2 holds the button down while dragging
const CHIP_T = [T.c1_click, T.back1, T.c3_chip, T.c4_chip];
const POOF_T = [T.poof1, null, T.poof3, T.poof4];
const VIS0 = A.map(a => a - 0.13);
function cursorState(k, t) {
  const p = pathAt(PATHS[k], t);
  // idle life (review fix: the swarm is busy from the first second): hover jitters; C4 is dead still until 3.20, then slow tiny circles
  if (k === 0 && t > A[0] && t < 0.9) { const g = clamp((t - A[0]) / 0.06); p.x += g * (9 * Math.sin(t * 29) + 4 * Math.sin(t * 53 + 1)); p.y += g * (6 * Math.cos(t * 23) + 3 * Math.sin(t * 41)); }
  if (k === 0 && t > 1.94) { p.x += 5 * Math.sin(t * 11); p.y += 3 * Math.cos(t * 9); }
  if (k === 1 && t > A[1] && t < T.marquee[0] - 0.02) { p.x += 6 * Math.sin(t * 31 + 1); p.y += 5 * Math.cos(t * 27); }
  if (k === 2 && t > A[2] && t < 0.7) { p.x += 7 * Math.sin(t * 26 + 2); p.y += 6 * Math.cos(t * 21); }
  if (k === 2 && t > 0.98 && t < 1.84) { p.x += 4 * Math.sin(t * 9 + 2); p.y += 3 * Math.cos(t * 7); }
  if (k === 3 && t >= T.c4_chip) { const w = 2 * Math.PI * 0.85 * (t - T.c4_chip), r = 6 * clamp((t - T.c4_chip) / 0.3); p.x += r * Math.sin(w); p.y += r * (1 - Math.cos(w)) * 0.8; }
  let press = 0;
  for (const c of CLICKS[k]) { const d = t - c; if (d >= 0 && d < 0.1) press = Math.max(press, d < 0.035 ? 1 : 1 - (d - 0.035) / 0.065); }
  for (const [a, b] of HOLDS[k]) if (t >= a && t < b + 0.05) press = Math.max(press, t < b ? 1 : 1 - (t - b) / 0.05);
  let vis = t >= VIS0[k] && t < CUT;
  let s = 1;
  if (POOF_T[k] != null) { const d = t - POOF_T[k]; if (d >= 0.07) vis = false; else if (d >= 0) s = 1 - E.inQuad(d / 0.07); }
  const ck = clamp((t - CHIP_T[k]) / 0.18), chip = t >= CHIP_T[k] ? E.outBack(ck, 2.2) : 0;
  return { ...p, press, vis, s, chip };
}

// ---- poofs: a cartoon dust cloud (greys) + short ink speed lines, ~0.4 s
function makePuff(parent, r0 = 1) {
  const r = rng(Math.round(r0 * 1000));
  const g = svgIn(parent, `<svg width="10" height="10" viewBox="-5 -5 10 10" style="position:absolute;left:0;top:0;overflow:visible;display:none"></svg>`);
  const blobs = Array.from({ length: 7 }, (_, i) => ({ a: i * 2 * Math.PI / 7 + r() * 0.5, d: lerp(18, 34, r()), r: lerp(14, 22, r()) * r0,
    e: el('svg:circle', g, { fill: '#D2D3CB', stroke: '#6F716A', 'stroke-width': 2.4 }) }));
  const core = el('svg:circle', g, { fill: '#E4E4DE' });
  const lines = Array.from({ length: 6 }, (_, i) => ({ a: i * Math.PI / 3 + 0.3, e: el('svg:line', g, { stroke: C.ink, 'stroke-width': 4, 'stroke-linecap': 'round' }) }));
  return {
    el: g,
    at(t, t0, x, y, { lines: withLines = true, scale = 1, speed = 1 } = {}) {
      const d = (t - t0) * speed, on = d >= 0 && d < 0.42; g.style.display = on ? '' : 'none'; if (!on) return;
      css(g, { transform: `translate(${f2(x)}px, ${f2(y)}px) scale(${scale})` });
      const k = E.outCubic(clamp(d / 0.3)), fade = 1 - clamp((d - 0.16) / 0.26);
      blobs.forEach(b => { b.e.setAttribute('cx', f2(Math.cos(b.a) * b.d * (0.3 + 0.9 * k))); b.e.setAttribute('cy', f2(Math.sin(b.a) * b.d * (0.3 + 0.9 * k) - 6 * k));
        b.e.setAttribute('r', f2(b.r * (0.4 + 0.8 * k) * (1 - 0.35 * clamp((d - 0.2) / 0.22)))); b.e.setAttribute('opacity', fade.toFixed(3)); });
      core.setAttribute('r', f2(26 * r0 * (0.5 + 0.6 * k))); core.setAttribute('opacity', (fade * 0.95).toFixed(3));
      lines.forEach(l => { const r1 = 40 + 34 * k, r2 = r1 + 18 * (1 - k) + 6; const on2 = withLines && d < 0.22;
        l.e.setAttribute('x1', f2(Math.cos(l.a) * r1)); l.e.setAttribute('y1', f2(Math.sin(l.a) * r1)); l.e.setAttribute('x2', f2(Math.cos(l.a) * r2)); l.e.setAttribute('y2', f2(Math.sin(l.a) * r2));
        l.e.setAttribute('opacity', on2 ? (1 - clamp(d / 0.22)).toFixed(3) : '0'); });
    },
  };
}
const PUFFS = [makePuff(curLayer, 1), null, makePuff(curLayer, 1.0), makePuff(curLayer, 0.8)];
const tagPuff = makePuff(curLayer, 0.55);

// ---- dust on the faint (ep2's side puffs)
const dust = el('div', null, { style: { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' } });
$('rig').insertBefore(dust, cursorClip);
const PUFF = (() => { const r = rng(77); return Array.from({ length: 8 }, (_, i) => {
  const side = i % 2 ? 1 : -1, edge = side < 0 ? SX : SX + SW;
  const p = { x0: edge - side * lerp(6, 70, r()), vx: side * lerp(50, 120, r()), vy: -lerp(18, 56, r()), r: lerp(11, 22, r()), d: r() * 0.04 };
  p.e = el('div', dust, { style: { position: 'absolute', left: '0', top: '0', width: (2 * p.r) + 'px', height: (2 * p.r) + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 50% 55%, rgba(214,214,204,.9) 0%, rgba(214,214,204,.5) 45%, rgba(214,214,204,0) 72%)' } });
  return p; }); })();
function renderDust(t) {
  const on = t >= T.thud && t < T.thud + 0.4 && t < CUT;
  dust.style.display = on ? '' : 'none'; if (!on) return;
  PUFF.forEach(p => { const d = Math.max(0, t - T.thud - p.d), k = 1 - Math.exp(-d / 0.12), g = 0.5 + 0.7 * E.outCubic(clamp(d / 0.3));
    css(p.e, { transform: `translate(${f2(p.x0 + p.vx * k - p.r)}px, ${f2(SY + SH - 8 + p.vy * k - p.r)}px) scale(${g.toFixed(3)})`, opacity: (0.75 * clamp(d / 0.03) * (1 - clamp((d - 0.1) / 0.25))).toFixed(3) }); });
}

// ============================================================ THE AFTER: one clean TASH deck (paper, ink, one lime accent)
// REVIEW ROUND 2 (must): the raised screen-right brow lay across the 1 o'clock tick (9.40–10.53). The clock ring is now bigger and its
// ticks shorter and nearer the rim (r 142, was 132; ticks 9 px in from the rim, 16 / 10 long, were 12 in, 20 / 12), the face a touch
// smaller and lower in it (0.53, was 0.54; 6 px under the centre, was 4), and the raised brow lower (BROW_UP −0.12, was −0.25).
// Measured with EP3.clockBrowGap() on every frame f224–f318 (7.47–10.60; the ticks draw from f224): brows ≥ 12.5 and eyes ≥ 13 page px clear of any tick.
const SUN = { x: 198, y: 208, r: 142 }, FACE_S = 0.53, RIGHT = 770;   // the clock face (the one lime accent)
const FACE_DY = 6, TICK_IN = 9, TICK_LEN = [16, 10];
const CARD = { w: 214, h: 140, top: 364, gap: 20 };
const guides = svgIn(after, `<svg width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" style="position:absolute;left:0;top:0;overflow:visible"></svg>`);
const GUIDES = [['v', RIGHT - 3 * CARD.w - 2 * CARD.gap], ['v', SUN.x + SUN.r], ['v', RIGHT], ['h', SUN.y - SUN.r], ['h', CARD.top], ['h', CARD.top + CARD.h]].map(([o, p], i) => {
  const l = el('svg:line', guides, { stroke: C.smoke, 'stroke-width': 2, 'stroke-dasharray': '10 8', opacity: 0.7 });
  return { o, p, l, from: (i % 2 ? 1 : -1) * (34 + 9 * i) };
});
const clockSvg = svgIn(after, `<svg width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" style="position:absolute;left:0;top:0;overflow:visible">
  <circle class="disc" cx="${SUN.x}" cy="${SUN.y}" r="0" fill="${C.lime}"/><g class="hours"></g></svg>`);
const disc = clockSvg.querySelector('.disc'), hoursG = clockSvg.querySelector('.hours');
const HOURS = Array.from({ length: 12 }, (_, i) => el('svg:line', hoursG, { stroke: C.ink, 'stroke-width': i % 3 === 0 ? 7 : 5, 'stroke-linecap': 'round' }));
const titleWords = K.slide_title.split(' ').map((w, i) => {
  const d = el('div', after, { class: 'title-w', lang: 'ar', dir: 'rtl' }, w);
  css(d, { right: (SW - RIGHT) + 'px', top: (34 + i * 128) + 'px' });   // 128 px pitch: the hamza under «إ» must clear the alif of «الوقت»
  return d;
});
same('after title', titleWords.map(d => d.textContent).join(' '), K.slide_title);
const ICON = {   // line icons in a 56 × 56 box
  plan: '<path pathLength="1" d="M9 13 L13 17 L20 9 M27 13 H47 M9 29 L13 33 L20 25 M27 29 H47 M9 45 L13 49 L20 41 M27 45 H40"/>',
  focus: '<path pathLength="1" d="M28 6 A22 22 0 1 1 27.99 6 Z M28 16 A12 12 0 1 1 27.99 16 Z M28 25 A3 3 0 1 1 27.99 25 Z"/>',
  send: '<path pathLength="1" d="M50 8 L6 25 L22 31 L28 48 Z M22 31 L50 8"/>',
};
const cards = K.cards.map((txt, i) => {
  const d = el('div', after, { class: 'card' });
  css(d, { left: (RIGHT - CARD.w - i * (CARD.w + CARD.gap)) + 'px', top: CARD.top + 'px', width: CARD.w + 'px', height: CARD.h + 'px' });
  const lab = el('div', d, { class: 'lab', lang: 'ar', dir: 'rtl' }, txt);
  same('card ' + (i + 1), lab.textContent, txt);
  const s = svgIn(d, `<svg width="44" height="44" viewBox="0 0 56 56" fill="none" stroke="${C.ink}" stroke-width="4.1" stroke-linecap="round" stroke-linejoin="round">${[ICON.plan, ICON.focus, ICON.send][i]}</svg>`);
  return { d, lab, path: s.querySelector('path') };
});
// a label wider than its card shrinks (never letter-spacing)
cards.forEach(c => { let fs = 40; while (c.lab.scrollWidth > CARD.w - 26 && fs > 30) { fs -= 1; c.lab.style.fontSize = fs + 'px'; } });
const sparkle = svgIn(afterOver, `<svg width="80" height="80" viewBox="-40 -40 80 80" style="position:absolute;left:0;top:0;overflow:visible">
  <path d="M0 -30 C3 -8 8 -3 30 0 C8 3 3 8 0 30 C-3 8 -8 3 -30 0 C-8 -3 -3 -8 0 -30 Z" fill="${C.ink}"/></svg>`);

// ============================================================ page-space layers: notification, captions, crew row, end card, grain, wipe (LAST)
const stage = $('stage');
const hook = POSTER ? makeCaption(K.hook, { y: 268, size: 74, maxWidth: 960 }) : makeCaption(K.hook, { y: 280 });
const capViewer = makeCaption(K.cap_viewer, { y: 280 });
const capTash = makeCaption(K.cap_tash, { y: 280 });
/// the notification card (review fix): replaces the hook at 2.25, in the hook's own slot, its text at caption size (50 px)
const notif = el('div', stage, { id: 'notif' });
el('div', notif, { class: 'nbox' });
svgIn(notif, `<svg class="ico" width="72" height="72" viewBox="0 0 68 68"><circle cx="34" cy="34" r="34" fill="${C.ink}"/>
  <circle cx="34" cy="26" r="8" fill="${C.paper}"/><path d="M20 50 C20 40 48 40 48 50 Z" fill="${C.paper}"/>
  <circle cx="17" cy="31" r="6" fill="${C.smoke}"/><path d="M7 49 C7 41 26 40 27 46" fill="${C.smoke}"/>
  <circle cx="51" cy="31" r="6" fill="${C.smoke}"/><path d="M61 49 C61 41 42 40 41 46" fill="${C.smoke}"/></svg>`);
const notifTxt = el('div', notif, { class: 'txt', lang: 'ar', dir: 'rtl' });
{ const i = K.notif.indexOf(':') + 1; el('b', notifTxt, {}, K.notif.slice(0, i)); notifTxt.appendChild(document.createTextNode(K.notif.slice(i))); }
same('notification', notifTxt.textContent, K.notif);
notif.style.display = 'block';
const NOTIF_W = Math.ceil(notifTxt.scrollWidth) + 124 + 40;
notif.style.display = 'none';
const NOTIF_H = 128, NOTIF_TOP = Math.round((280 + hook.bottom) / 2 - NOTIF_H / 2);   // centred in the hook's slot
css(notif, { width: NOTIF_W + 'px', left: ((1080 - NOTIF_W) / 2).toFixed(1) + 'px', top: NOTIF_TOP + 'px' });
if (NOTIF_W > 936) console.warn(`notification ${NOTIF_W} px wide`);
stage.append(hook.el, capViewer.el, capTash.el);
same('hook', hook.lines.join('\n'), K.hook); same('caption 2', capViewer.lines.join('\n'), K.cap_viewer); same('caption 3', capTash.lines.join(' '), K.cap_tash);

// the crew (the after, review fix): two rows of two chips at 38 px, 20 px apart, inside x 122..898; the viewer's «عرض فقط» tag
// (32 px) sits BESIDE his chip; each small arrow is tucked behind its own chip (only its tip shows above the chip's top edge)
const CREW_X0 = 122, CREW_X1 = 898, CREW_CX = (CREW_X0 + CREW_X1) / 2, CREW_GAP = 20, CREW_ROWGAP = 16, CREW_TOP = 1342;
const CREW_ROWS = [[0, 1], [2, 3]];   // right → left inside each row
const crew = el('div', stage, { id: 'crew' }); crew.style.display = 'block';
const CREW = (() => {
  const items = [0, 1, 2, 3].map(k => {
    const it = el('div', crew, { class: 'item' }); it.innerHTML = arrowSVG(k, 0.62);
    const chip = el('div', it, { class: 'chip k' + (k + 1), lang: 'ar', dir: 'rtl' }, K.chips[k]);
    chip.style.fontSize = '38px';
    same('crew chip ' + (k + 1), chip.textContent, K.chips[k]);
    return { k, it, chip };
  });
  const tag = makeTag(crew, 32);
  items.forEach(o => { o.w = o.chip.offsetWidth; o.h = o.chip.offsetHeight; });
  const tw = tag.offsetWidth, th = tag.offsetHeight;
  let y = CREW_TOP, maxW = 0;
  for (const row of CREW_ROWS) {
    const hasTag = row.includes(3);
    const total = row.reduce((a, k) => a + items[k].w, 0) + CREW_GAP * (row.length - 1) + (hasTag ? 18 + tw : 0);
    maxW = Math.max(maxW, total);
    let x = CREW_CX + total / 2;
    const rh = Math.max(...row.map(k => items[k].h));
    for (const k of row) {
      const o = items[k], left = x - o.w; x = left - CREW_GAP;
      o.x = left; o.y = y + (rh - o.h) / 2;
      css(o.it, { left: f2(o.x) + 'px', top: f2(o.y) + 'px', width: o.w + 'px', height: o.h + 'px' });
      css(o.chip, { left: '0', top: '0' });
      css(o.it.querySelector('svg'), { left: f2(o.w - 34) + 'px', top: '-15px' });   // tip pokes out above the chip's top-right; the body is behind the chip
      if (k === 3) { tag.x = left - 18 - tw; tag.y = o.y + (o.h - th) / 2; }
    }
    y += rh + CREW_ROWGAP;
  }
  css(tag, { left: f2(tag.x) + 'px', top: f2(tag.y) + 'px' });
  if (maxW > CREW_X1 - CREW_X0) console.warn(`crew row ${maxW} px wide`);
  return { items, tag, total: maxW, tagBox: { x: tag.x, y: tag.y, w: tw, h: th }, bottom: y - CREW_ROWGAP };
})();
crew.style.display = 'none';
if (CREW.bottom > 1480) console.warn(`crew rows bottom ${CREW.bottom}`);

// poster mode (?poster&t=3.95): a larger hook box (same copy) and a small «طشّ» chip on the empty notes sheet
// (review fix: chip bottom at y 1632, inside the 3:4 profile-grid crop y 240..1680; was 1700)
if (POSTER) {
  const pill = el('div', stage, { style: { position: 'absolute', left: '430px', top: '1528px', width: '220px', height: '104px', borderRadius: '52px', background: '#262624',
    boxShadow: 'inset 0 0 0 2px #2C2C29' } });
  const w = el('div', pill, { style: { position: 'absolute', left: '35px', top: '18px', width: '150px' } }); w.innerHTML = wordmarkSVG({ width: 150 });
}
// the end card: ep2's stack, NO episode label; one-line hero ≤ 900 px (largest size that fits, ≤ 124)
const heroSize = (() => {
  const m = el('span', document.body, { style: { position: 'absolute', visibility: 'hidden', whiteSpace: 'nowrap', fontFamily: '"Alexandria", sans-serif', fontWeight: '800', letterSpacing: '0' } }, K.end_hero);
  let s = 124; for (; s > 96; s -= 2) { m.style.fontSize = s + 'px'; if (m.offsetWidth <= 880) break; }   // ≤ 880 at layout = ≤ 900 px even at the end of the card's slow 2 % push
  m.remove(); return s;
})();
const end = makeEndcard({ hero: K.end_hero, heroLimeWord: K.end_hero_lime, service: K.end_service, cta: K.end_cta, sub: K.end_sub,
  heroSize, cy: 836, duration: T.end_dur });   // 836: the hero's entrance stays above the rail line (y 900)
if (end.layout.hero.lines !== 1 || end.layout.hero.w > 900) console.warn(`end card hero: ${end.layout.hero.lines} lines, ${end.layout.hero.w} px`);
stage.appendChild(end.el);
const grainCv = el('canvas', stage, { id: 'grain', width: 1080, height: 1920 });
const WIPE_CY = Number(Q.get('wipecy') || 1300);   // on the fallen slide, just above the x_x face (under the punch-in)
const wipe = makeDotsWipe({ cy: WIPE_CY });
stage.appendChild(wipe.el);

// ============================================================ the character's acting
const MEHDOWN = (() => { const p = pose('meh'); for (const s_ of ['L', 'R']) Object.assign(p[s_], { browY: 0.24, browAngle: 0.3, browArch: -0.02, upper: 0.52 }); p.pop = 0.05; p.name = 'meh-down'; return p; })();
// review fix: a lower shock. Big eyes + pin pupils still read as shock, but the brows lift far less (shock: browY −0.52,
// scale 1.14), and BROW_CLEAR pushes them down further on any frame where they would still reach the title ink.
const SHOCK_LOW = (() => { const p = pose('shock'); for (const s_ of ['L', 'R']) Object.assign(p[s_], { scale: 1.1, browY: -0.16, browArch: 0.42, browAngle: -0.12 }); p.name = 'shock-low'; return p; })();
// review fix: on the lime clock face the raised brow stays inside the hour-tick ring (round 1: browY −0.25, was −0.34/−0.42; round 2: −0.12)
const BROW_UP = -0.12, BROW_ARCH = 0.35;   // the raised screen-right brow (COOLF, WINK, GLANCE); see SUN above for the clearance
const COOLF = (() => { const p = pose('cool', { flip: true }); p.R = { ...p.R, browY: BROW_UP, browArch: BROW_ARCH }; p.name = 'cool-f'; return p; })();
// REVIEW ROUND 2: the side-glance at «واحد ما نعرفه» (8.90–9.25) is a HARD side-eye: narrowed lids (the screen-left one tilted in),
// pupils pinned to the lower-right rim/lower lid toward his chip (look (0.35, 0.95) at full length), the screen-left brow knitted
// down and the screen-right brow up (the same raised brow the cool face and the wink keep, so the clock-tick clearance holds)
const GLANCE = (() => { const p = pose('meh');
  p.L = { ...p.L, upper: 0.42, upperCurve: 0.02, upperTilt: 0.14, lower: 0.18, lowerCurve: 0.04, pupil: 0.9, browY: 0.16, browAngle: 0.32, browArch: 0 };
  p.R = { ...p.R, upper: 0.36, upperCurve: 0.08, upperTilt: -0.04, lower: 0.18, lowerCurve: 0.04, pupil: 0.9, browY: BROW_UP, browAngle: -0.22, browArch: BROW_ARCH };
  p.pop = 0.06; p.name = 'glance'; return p; })();
const CALM = (() => { const p = pose('cool', { flip: true }); p.R = { ...p.R, browY: p.L.browY, browArch: p.L.browArch, browAngle: p.L.browAngle }; p.name = 'calm'; return p; })();
const WINK = (() => { const p = pose('cool', { flip: true });   // ep2's wink: screen-LEFT eye shuts with a cheek push, the other brow up
  p.L = { ...p.L, close: 1, lower: 0.14, lowerCurve: 0.3, browY: 0.16, browAngle: 0.18, browArch: 0.06 };
  p.R = { ...p.R, upper: 0.32, upperCurve: 0.12, upperTilt: -0.04, lower: 0.1, lowerCurve: 0.1, pupil: 1.0, browY: BROW_UP, browArch: BROW_ARCH, browAngle: -0.22 };
  p.name = 'wink'; return p; })();
function winkK(t) { if (t < T.wink) return 0; return E.outCubic(seg(t, T.wink, T.wink + 0.15)) * (1 - E.inOutSine(seg(t, T.wink_hold[1], T.wink_hold[1] + 0.16))); }
const KEYS = [
  { t: 0, expr: 'sleepy' },
  { t: T.open, expr: 'neutral', pop: 0.1, dur: 0.1 },
  ...T.arrive.map(a => ({ t: a, expr: 'neutral', pop: 0.09, dur: 0.06 })),   // review fix: every cursor landing squashes the eyes a little
  { t: T.shock, expr: SHOCK_LOW, dur: 0.06, pop: -0.2 },
  { t: T.ugly1, expr: 'pain', dur: 0.08 },
  { t: T.back1, expr: 'squint', dur: 0.1, pop: 0.06 },
  { t: T.ugly2, expr: 'pain', dur: 0.08 },
  { t: T.back2, expr: 'squint', dur: 0.1, pop: 0.06 },
  { t: T.ugly3, expr: 'pain', dur: 0.08, pop: 0.32 },
  { t: T.angry, expr: 'angry', dur: 0.1 },
  { t: T.notif[0] + 0.04, expr: 'neutral', dur: 0.1, pop: 0.05 },
  { t: T.poof1, expr: SHOCK_LOW, dur: 0.06, pop: -0.14 },
  { t: T.poof3, expr: SHOCK_LOW, dur: 0.06, pop: -0.1 },
  { t: T.cap_viewer[0] - 0.12, expr: 'meh', dur: 0.12 },
  { t: T.turn[0], expr: MEHDOWN, dur: 0.24 },
  { t: T.glare, expr: 'angry', dur: 0.08, pop: 0.18 },
  { t: T.sad, expr: 'sad', dur: 0.12 },
  { t: T.dizzy[0], expr: 'dizzy', dur: 0.08 },
  { t: T.faint, expr: 'faint', dur: 0.06 },
  { t: CUT, expr: 'sleepy', dur: 0.01, pop: 0 },
  { t: T.cool - 0.02, expr: CALM, dur: 0.1, pop: -0.12 },
  { t: T.glance[0], expr: GLANCE, dur: 0.07, pop: 0.06 },
  { t: T.glance[1], expr: COOLF, dur: 0.12, pop: 0.06 },
  { t: T.wink - 0.067, expr: COOLF, dur: 0.01, pop: -0.12 },   // the wink's own squash keys (ep2)
  { t: T.wink + 0.11, expr: COOLF, dur: 0.01, pop: 0.14 },
  { t: T.wink_hold[1] + 0.08, expr: COOLF, dur: 0.01, pop: 0.05 },
];
// REVIEW ROUND 2: the poked (screen-left) eye does a BLINK-STYLE close, not the squint wedge (the wedge blended back to an oval
// through straight-sided, flat-bottomed shapes). It shuts to ≈ 0.83 with the kit's own blink geometry (relaxed lid line, round
// bottom; pose.squeeze < 0.5 closes one eye the way state.blink closes both, without the «> <» chevron), the pupil still showing
// in the slit, then reopens with the kit blink's open curve over 3 frames.
function pokeK(t) {
  const d = t - T.poke; if (d < 0) return 0;
  if (d < 0.03) return E.inQuad(d / 0.03);          // the flinch: shut on the very next frame (a half-shut frame chops the eye flat)
  if (d < 0.13) return 1;
  return 1 - E.outQuad(clamp((d - 0.13) / 0.1));   // reopen: 3 frames, the kit blink's open curve
}
function blinkV(t) {
  let b = blinkShape(t - 3.5, { close: 0.12, hold: 0.14, open: 0.2 });   // the deadpan slow blink at the viewer
  b = Math.max(b, blinkShape(t - 8.22, {}));
  if (t >= CUT && t < T.cool + 0.06) b = Math.max(b, 1 - seg(t, T.cool - 0.03, T.cool + 0.06));   // shut while it stands up
  return b;
}
// review fix: on each shock the eyes flinch DOWN (away from the title) and come back
const DIPS = [[T.shock - 0.03, T.ugly1 - 0.02, 18], [T.poof1 - 0.03, T.cap_viewer[0] - 0.04, 16]];
function dipAt(t) { let d = 0; for (const [a, b, amp] of DIPS) d = Math.max(d, amp * E.outCubic(seg(t, a, a + 0.06)) * (1 - E.inOutSine(seg(t, b - 0.1, b + 0.02)))); return d; }
function faceAt(t) {
  if (t >= CUT) {
    const k = E.inOutCubic(seg(t, T.sun[0], T.sun[1])), ks = E.outCubic(seg(t, T.sun[0], T.sun[0] + 0.24));
    return { x: lerp(FACE0.x, SUN.x, k), y: lerp(FACE0.y, SUN.y + FACE_DY, k), s: lerp(1, FACE_S, ks), k };
  }
  let x = FACE0.x, y = FACE0.y + dipAt(t);
  y += 26 * decay(t, T.ugly3, 0.08, 3) * 0.6;   // the big title lands on its forehead
  return { x, y, s: 1 };
}
// looks: [t, x, y, dur, ease]
const LOOKS = [
  [0, 0, 0.25], [T.open, 0, 0.02, 0.09], [T.shock, 0, 0, 0.06],
  [T.darts[0], 0.4, 0.6], [T.poke - 0.1, -0.78, -0.5], [T.darts[2], 0.62, -0.5], [0.98, 0.45, -0.88],   // the select box, the poke, the jitterer, the title grab
  [T.back1, -0.6, -0.45], [T.ugly2, 0.3, -0.92], [T.back2, -0.6, -0.45], [T.ugly3, 0.04, -0.92], [T.angry, 0.55, -0.62],
  [T.c3_click, -0.7, -0.7], [T.notif[0] + 0.06, 0.0, -1.0], [T.poof1 + 0.02, 0.62, -0.78], [T.poof3 + 0.02, -0.66, -0.75],
  [T.cap_viewer[0] - 0.12, 0.0, 0.06, 0.12],
  [T.turn[0], 0.6, 0.8, T.turn[1] - T.turn[0], 'inOutSine'],   // review fix: down-right at «واحد ما نعرفه», pupils on the lower-right rim (was 0.8, 0.42)
  [T.poof4 + 0.02, -0.16, 0.99, T.tag_pop - T.poof4, 'inOutSine'],   // follows his tag as it floats up at them (to TAG_FLOAT, round 2)
  [T.sad, 0.0, 0.1, 0.14],
  [T.look_up[0], 0.0, -1.0, 0.12, 'outCubic'],   // review round 2: sad eyes glance UP at the file name as it renames (sad lookY +.15 → ≈ −0.85)
  [T.dizzy[0], 0, 0], [CUT, 0, 0],
  [7.45, 0.9, -0.3], [7.76, 0.45, 0.72], [8.02, 0.1, 1.0], [T.chips[0], 0.1, 1.0],
  [8.68, 0.0, 0.04, 0.14, 'inOutSine'],                                   // review round 2: back to camera once the crew has lined up …
  [T.glance[0], 0.346, 0.938, 0.07], [T.glance[1], 0.02, 0.0, 0.1],      // … so the hard side-eye at his chip is a real move
  [9.36, 0.02, -0.02],
];
function lookV(t) {
  let i = 0; while (i < LOOKS.length - 1 && t >= LOOKS[i + 1][0]) i++;
  const b = LOOKS[i]; if (i === 0) return { x: b[1], y: b[2] };
  const a = LOOKS[i - 1], d = b[3] ?? 0.09, ease = E[b[4] || 'outExpo'];
  const k = ease(clamp((t - b[0]) / d));
  return { x: lerp(a[1], b[1], k), y: lerp(a[2], b[2], k) };
}

// ============================================================ per-frame
const impacts = [[T.ugly3, 8], [T.thud, 10], [CUES.wipe.drop, 6]];
function slideTransforms(t) {
  let rz = 0, rx = 0, sq = 0, tx = 0;
  sq += 0.05 * decay(t, T.ugly1, 0.07, 4) + 0.05 * decay(t, T.ugly2, 0.07, 4) + 0.12 * decay(t, T.ugly3, 0.1, 3.0);
  sq -= 0.02 * decay(t, T.back1, 0.06, 4) + 0.02 * decay(t, T.back2, 0.06, 4);
  // the shock: a quick slide stretch with the eyes
  sq -= 0.05 * decay(t, T.shock, 0.07, 3.2);
  // the deadpan glare: a tiny lean toward the viewer
  // dizzy: a wobble
  rz += 3.4 * Math.sin(2 * Math.PI * 2.8 * (t - T.dizzy[0])) * bump(seg(t, T.dizzy[0], T.tip[0] + 0.02));
  if (t < CUT) {
    rx = 70 * E.inQuad(seg(t, ...T.tip));
    if (t > T.thud) rx -= 7 * bump(seg(t, T.thud, T.thud + 0.16)) + 2 * bump(seg(t, T.thud + 0.16, T.thud + 0.26));
  } else {
    const k = seg(t, T.stand[0], T.stand[0] + 0.62);   // springs upright (the one visible spring of the piece)
    rx = 70 * (1 - spring(k, { freq: 1.9, damp: 7 })); if (k >= 1) rx = 0;
  }
  return { tx, rz, rx, sq };
}

function renderBefore(t) {
  // the title: plain ↔ loud, the cursor's selection box, the drag
  const st = titleAt(t);
  for (const n in VERS) VERS[n].w.style.display = n === st.v ? '' : 'none';
  const V = VERS[st.v], k = seg(t, st.t0, st.t0 + 0.14);
  let s = 1, x = 0, y = 0, rot = V.base.rot, sk = V.base.skew;
  if (st.v === 'u1' || st.v === 'u2') { s = lerp(1.45, 1, E.outBack(k, 2.4)); rot += 6 * (1 - k); }
  if (st.v === 'plain' && st.t0 > 0) { x = -34 * (1 - E.outCubic(k)); s = lerp(0.92, 1, E.outBack(k, 1.8)); }
  // C2's drags: the loud title follows the drag left before it snaps back to plain
  for (const tb of [T.back1, T.back2]) if (t >= tb - 0.1 && t < tb) { x -= 34 * EZ.inOutQuad(seg(t, tb - 0.1, tb)); }
  if (st.v === 'u3') {
    const d = decay(t, T.ugly3, 0.06, 4.5);
    s = (1 + 0.12 * d); x += -8; y = -18;   // sits higher/left: the hamza under «إ» stays out of the action rail (x > 930, y > 900), and the brows have room
    const r3 = rot - 4 * decay(t, T.ugly3, 0.08, 3.2), sx3 = s * (1 + 0.14 * d), sy3 = s * (1 - 0.2 * d);
    css(V.w, { transform: `translate(${f2(x)}px, ${f2(y)}px) rotate(${f2(r3)}deg) scale(${sx3.toFixed(4)}, ${sy3.toFixed(4)})` });
    TITLE_NOW = { v: st.v, x, y, rot: r3, sk: 0, sx: sx3, sy: sy3 };
  } else {
    css(V.w, { transform: `translate(${f2(x)}px, ${f2(y)}px) rotate(${f2(rot)}deg) skewX(${f2(sk)}deg) scale(${s.toFixed(4)})` });
    TITLE_NOW = { v: st.v, x, y, rot, sk, sx: s, sy: s };
  }
  // selection box while a cursor holds the title
  for (const n in VERS) VERS[n].sel.style.display = 'none';
  for (const [a, b] of SELECT) if (t >= a && t < b) V.sel.style.display = '';
  // the live thumbnail follows the title state
  thumbs.title.setAttribute('fill', st.v === 'plain' ? '#8E9088' : '#FF8A00');
}

function renderCursors(t, showB) {
  CURS.forEach(c => {
    const s = cursorState(c.k, t);
    const on = !showB && s.vis;
    c.root.style.display = on ? '' : 'none';
    if (on) {
      css(c.root, { transform: `translate(${f2(s.x)}px, ${f2(s.y)}px) scale(${s.s.toFixed(3)})` });
      css(c.root.querySelector('svg'), { transform: `scale(${(1 - 0.16 * s.press).toFixed(3)})`, transformOrigin: `${f2(6 * CUR_S)}px ${f2(6 * CUR_S)}px` });
      c.chip.style.display = s.chip > 0 ? '' : 'none';
      if (s.chip > 0) css(c.chip, { transform: `scale(${s.chip.toFixed(4)})`, opacity: clamp((t - CHIP_T[c.k]) / 0.05).toFixed(3) });
    }
    const P = PUFFS[c.k]; if (P) { const pt = POOF_T[c.k], p0 = pathAt(PATHS[c.k], pt); P.at(showB ? -9 : t, pt, p0.x + c.at.x + c.cw / 2, p0.y + c.at.y + c.ch / 2, {}); }
  });
  // the drag-select box over the eyes (first second)
  { const on = !showB && t >= T.marquee[0] && t < T.marquee[1] + 0.06;
    marq.style.display = on ? '' : 'none';
    if (on) { const p = cursorState(1, Math.min(t, T.marquee[1])), x0 = Math.min(MARQ0.x, p.x), y0 = Math.min(MARQ0.y, p.y);
      css(marq, { left: f2(x0) + 'px', top: f2(y0) + 'px', width: f2(Math.abs(p.x - MARQ0.x)) + 'px', height: f2(Math.abs(p.y - MARQ0.y)) + 'px',
        opacity: (1 - seg(t, T.marquee[1], T.marquee[1] + 0.06)).toFixed(3) }); } }
  // the viewer's «عرض فقط» tag: pops with his chip; after he poofs it floats up toward the glaring eyes, grows to 1.5×, and pops at 4.50
  // REVIEW ROUND 2 (f99–f101 overlap): the chip pops about its RIGHT edge (next to his arrow), so its outBack overshoot grows to the
  // left, into the tag. The tag's right edge now rides the chip's LIVE left edge, TAG_GAP px clear, every frame, and the tag pops
  // about its own right edge (its overshoot grows away from the chip). Measured: ≥ 8 page px between them on every frame 3.20–4.20.
  // REVIEW ROUND 2 (the tear beat): it floats to TAG_FLOAT, under the eyes and left of the gap between them, so the tag, its burst
  // (scale 1.0, was 1.5) and the dust stay ≥ 60 page px off the tear that runs down from the screen-right eye's lower lid (4.55 →).
  { const c = CURS[3], p = cursorState(3, Math.min(t, T.poof4 - 1e-3)); const on = !showB && t >= T.c4_chip && t < T.tag_pop + TAG_POP;
    tag4.style.display = on ? '' : 'none';
    const fl = E.inOutSine(clamp((t - T.poof4) / (T.tag_pop - T.poof4)));
    const chipR = p.x + c.at.x + c.cw, chipL = chipR - c.cw * (t >= T.poof4 ? 1 : p.chip);   // the chip's live left edge (rig px)
    const restR = chipL - TAG_GAP, cy0 = p.y + c.at.y + c.ch / 2;                            // the tag's right edge / centre y at rest
    if (on) {
      const ck = E.outBack(clamp((t - T.c4_chip - 0.04) / 0.18), 2.2);
      let cx, cy, s;
      if (t < T.poof4) { s = ck; cx = restR - TAG4.w * s / 2; cy = cy0; }   // pops about its right edge
      else {
        s = 1 + 0.5 * fl;
        cx = lerp(restR - TAG4.w / 2, TAG_FLOAT.x, fl) + 4 * Math.sin(fl * 9) * (1 - fl); cy = lerp(cy0, TAG_FLOAT.y, fl);
        // the burst: swells to 1.77× on the next frame (4.533), gone on the one after (4.567) where only the burst shows
        if (t >= T.tag_pop) { const d = (t - T.tag_pop) / TAG_POP; s = 1.5 * (d < 0.55 ? 1 + 0.18 * E.outQuad(d / 0.55) : 1.18 * (1 - E.inQuad((d - 0.55) / 0.45))); }
      }
      css(tag4, { transform: `translate(${f2(cx - TAG4.w / 2)}px, ${f2(cy - TAG4.h / 2)}px) scale(${Math.max(0, s).toFixed(4)})`, opacity: clamp((t - T.c4_chip - 0.04) / 0.05).toFixed(3) });
    }
    tagPuff.at(showB ? -9 : t, T.tag_pop + 0.04, TAG_FLOAT.x, TAG_FLOAT.y, { lines: false, scale: 1.0, speed: 1.75 });   // first frame 4.567 (the tag is gone), fades from 4.63, gone by 4.78
  }
  // the ▶ pill lights while «اللي بيقدّم بس» presses it
  const lit = t >= T.c3_click && t < T.poof3;
  $('tbPlay').setAttribute('fill', lit ? C.paper : '#262624'); $('tbPlayTri').setAttribute('fill', lit ? C.ink : C.paper);
}

function renderAfter(t) {
  const gOut = seg(t, T.grid[1] - 0.3, T.grid[1]);
  GUIDES.forEach((g, i) => {
    const k = E.outBack(clamp((t - T.grid[0] - i * 0.025) / 0.26), 1.4), off = (1 - k) * g.from;
    const p = g.p + off, a = clamp((t - T.grid[0] - i * 0.025) / 0.06) * (1 - gOut);
    if (g.o === 'v') { g.l.setAttribute('x1', f2(p)); g.l.setAttribute('x2', f2(p)); g.l.setAttribute('y1', -14); g.l.setAttribute('y2', SH + 14); }
    else { g.l.setAttribute('y1', f2(p)); g.l.setAttribute('y2', f2(p)); g.l.setAttribute('x1', -14); g.l.setAttribute('x2', SW + 14); }
    g.l.setAttribute('opacity', (0.75 * a).toFixed(3));
  });
  // the clock face (the one lime accent): blooms behind the face and travels WITH it to its place; then the hour marks
  { const f = faceAt(t), sk = seg(t, T.sun[0], T.sun[0] + 0.24);
    disc.setAttribute('cx', f2(f.x)); disc.setAttribute('cy', f2(f.y - FACE_DY * (f.k ?? 1)));
    disc.setAttribute('r', f2(SUN.r * (sk <= 0 ? 0 : E.outBack(sk, 1.5)))); }
  HOURS.forEach((h, i) => {
    const k = E.outCubic(clamp((t - T.hours[0] - i * 0.025) / 0.2)), a = -Math.PI / 2 + i * Math.PI / 6;
    const r1 = SUN.r - TICK_IN, r0 = r1 - (i % 3 === 0 ? TICK_LEN[0] : TICK_LEN[1]) * k;
    h.setAttribute('x1', f2(SUN.x + r0 * Math.cos(a))); h.setAttribute('y1', f2(SUN.y + r0 * Math.sin(a)));
    h.setAttribute('x2', f2(SUN.x + r1 * Math.cos(a))); h.setAttribute('y2', f2(SUN.y + r1 * Math.sin(a)));
    h.setAttribute('opacity', k > 0.01 ? '1' : '0');
  });
  titleWords.forEach((w, i) => {
    // review fix: rise + fade, NO clip mask (a mask cut the tail of «و»: «الوقت» read «المقت» for two frames)
    const k = E.outCubic(seg(t, T.title[i], T.title[i] + 0.42)), dy = (1 - k) * 70;
    css(w, { transform: `translateY(${f2(dy)}px)`, opacity: clamp(k * 1.7).toFixed(3) });
  });
  cards.forEach((c, i) => {
    const k = E.outCubic(seg(t, T.cards[i], T.cards[i] + 0.36));
    css(c.d, { transform: `translateY(${f2((1 - k) * 70)}px)`, opacity: clamp(k * 2.5).toFixed(3) });
    const ik = E.inOutSine(seg(t, T.icons[0] + i * 0.08, T.icons[0] + i * 0.08 + 0.42));
    c.path.setAttribute('stroke-dasharray', '1 1'); c.path.setAttribute('stroke-dashoffset', (1 - ik).toFixed(4));
  });
  { const k = seg(t, T.ting - 0.03, T.ting + 0.34); const on = k > 0 && k < 1;
    sparkle.style.display = on ? '' : 'none';
    if (on) { const f = faceAt(t); const s = E.outBack(seg(k, 0, 0.4), 2.4) * (1 - E.inQuad(seg(k, 0.6, 1)));
      css(sparkle, { transform: `translate(${f2(f.x - 78 - 40)}px, ${f2(f.y - 50 - 40)}px) rotate(${f2(-40 * k)}deg) scale(${(0.5 * s).toFixed(3)})` }); } }
}

function renderThumbs(t, showB) {
  thumbs.B.forEach((g, i) => {
    // review fix: the live (rightmost) thumbnail IS the slide, so it turns clean at the drop with it (under the wipe);
    // only the other four flip at 8.00
    if (i === 0) {
      g.style.display = showB ? 'none' : ''; thumbs.A[0].style.display = showB ? '' : 'none';
      for (const e of [g, thumbs.A[0]]) e.removeAttribute('transform');
      return;
    }
    const ts = T.thumbs + (i - 1) * 0.04, flip = showB ? clamp((t - ts) / 0.12) : 0;
    const showA = showB && t >= ts + 0.06;
    g.style.display = showA ? 'none' : ''; thumbs.A[i].style.display = showA ? '' : 'none';
    const sy = flip > 0 && flip < 1 ? Math.abs(Math.cos(Math.PI * flip)) : 1;
    const tr = sy < 1 ? `translate(0 54) scale(1 ${sy.toFixed(3)}) translate(0 -54)` : '';
    for (const e of [g, thumbs.A[i]]) e.setAttribute('transform', tr);
  });
}
function renderWin(t) {
  const w = winAt(t), it = WIN[w.idx];
  if (winText.textContent !== it.txt) winText.textContent = it.txt;
  const s = w.k < 1 ? 1 + 0.12 * Math.sin(Math.PI * w.k) : 1;   // 1.12× on every rename click
  css(win, { left: f2(WIN_CX - it.w / 2) + 'px', width: it.w + 'px', transform: s === 1 ? 'none' : `scale(${s.toFixed(4)})`,
    boxShadow: w.k < 0.5 && w.idx > 0 ? `inset 0 0 0 3px ${C.paper}` : 'none' });
}
function renderCrew(t, showB) {
  const on = showB && t >= T.chips[0] && !POSTER;
  crew.style.display = on ? 'block' : 'none'; if (!on) return;
  const pop = (el_, d, ps = 1, w = 0) => {   // review fix: outBack 1.4 (was 2.4) and 20 px gaps, so popping neighbours never touch
    const k = clamp(d / 0.22), s = d < 0 ? 0 : E.outBack(k, 1.4);
    const bow = d > 0.22 && d < 0.5 ? 0.06 * Math.sin(Math.PI * (d - 0.22) / 0.28) : 0;   // a small polite bow
    const dx = -w * (ps - 1) / 2;   // a pulse (ps > 1) keeps the RIGHT edge still (the side that faces his chip)
    css(el_, { transform: `translate(${f2(dx)}px, ${f2(18 * (1 - E.outCubic(k)))}px) scale(${(s * ps).toFixed(4)}, ${(s * (1 - bow) * ps).toFixed(4)})`, opacity: clamp(d / 0.05).toFixed(3) });
  };
  CREW.items.forEach((o, i) => pop(o.it, t - T.chips[i]));
  // review round 2: the «عرض فقط» tag pulses 1.15× on the side-glance whip (8.90), so the eye goes to it
  pop(CREW.tag, t - T.chips[3] - 0.04, 1 + 0.15 * bump(seg(t, T.glance[0], T.glance[0] + 0.24)), CREW.tagBox.w);
}

let lastShowB = null, LAST_BROW = null;
const UI_FADE = [$('counter'), $('zoom'), $('clock')];   // the status row's counter + zoom slider, and the clock chip
const BEFORE_LIFT = 30;
const AFTER_LIFT = 200;   // the after has no captions: reframed higher behind the wipe's hidden cut (the two crew rows fit under it)
const CAM_O = rigPt(SX + SW / 2, SY + SH / 2);
$('cam').style.transformOrigin = `${f2(CAM_O.x)}px ${f2(CAM_O.y)}px`;
// the punch-in: 1.30× of the plain frame, the window-title chip's centre lands at page (540, 520); eyes stay in frame
const PUNCH_TOTAL = 1.3, CREEP_AT_PUNCH = 1 + 0.03 * clamp(T.punch[0] / 4.6);
const PUNCH = (() => {
  const P = rigPt(36 + WIN_CX, 500 + 32), tx = 540, ty = 520;
  return { s: PUNCH_TOTAL / CREEP_AT_PUNCH, dx: tx - CAM_O.x - PUNCH_TOTAL * (P.x - CAM_O.x), dy: ty - CAM_O.y - PUNCH_TOTAL * (P.y - CAM_O.y) };
})();
let lastT = 0;
function seek(t) {
  if (POSTER) t = Number(Q.get('t') || 3.95);
  lastT = t;
  const w = wipe.at(t, CUES.wipe.t0);
  const inEnd = end.at(t, T.end);
  const showB = w.showB;
  $('cam').style.display = inEnd ? 'none' : '';
  if (showB !== lastShowB) {
    before.style.display = beforeOver.style.display = showB ? 'none' : '';
    after.style.display = afterOver.style.display = showB ? '' : 'none';
    lastShowB = showB;
  }
  // camera
  const face = faceAt(t);
  let cs, shx = 0, shy = 0, uiFade = 1;
  for (const [ti, amp] of impacts) { const d = t - ti; if (d > 0 && d < 0.3) { const a = amp * Math.exp(-d / 0.055); shx += Math.sin(d * 90) * a; shy += Math.cos(d * 77) * a; } }
  if (!showB) {
    cs = 1 + 0.03 * seg(t, 0, 4.6);
    const k = E.outExpo(seg(t, ...T.punch));
    cs *= lerp(1, PUNCH.s, k); shx += PUNCH.dx * k; shy += PUNCH.dy * k;
    shy -= BEFORE_LIFT * (1 - k);   // the plain frame sits 30 px higher so the status row's «١ / ١٢» stays above y 1500
    uiFade = 1 - clamp(k / 0.9);    // review round 2: the punch crops the counter and the clock chip at the frame's left edge, so they fade
                                    // out as it lands (gone by 4.69) and come back with the after (the cut under the wipe, 6.86)
    if (t >= T.freeze[0] && t < T.freeze[1]) { cs *= 1.045; }   // the freeze punch on the record scratch: 3 frames, f168–f170 (5.600, 5.633, 5.667 < 5.6667)
  } else {
    cs = lerp(1.0, 1.03, E.inOutSine(seg(t, T.stand[0] + 0.2, T.push[0])));
    shy -= AFTER_LIFT;
    if (t > T.push[0]) {   // a real 7 % push about the face's on-screen point
      const pk = 1 + 0.07 * E.inOutSine(seg(t, ...T.push));
      const fp = rigPt(SX + face.x, SY + face.y);
      const Fx = CAM_O.x + (fp.x - CAM_O.x) * cs + shx, Fy = CAM_O.y + (fp.y - CAM_O.y) * cs + shy;
      shx = pk * shx + (1 - pk) * (Fx - CAM_O.x); shy = pk * shy + (1 - pk) * (Fy - CAM_O.y); cs *= pk;
    }
  }
  $('cam').style.transform = `translate(${f2(shx)}px, ${f2(shy)}px) scale(${cs.toFixed(5)})`;
  for (const e of UI_FADE) e.style.opacity = uiFade >= 1 ? '' : uiFade.toFixed(3);
  // the slide
  const S = slideTransforms(t);
  outer.style.transform = `translate(${f2(S.tx)}px, 0px) rotate(${f2(S.rz)}deg)`;
  contact.style.opacity = !showB ? (clamp((S.rx - 35) / 30) * (1 - seg(t, CUT - 0.01, CUT))).toFixed(3) : '0';
  inner.style.transform = `perspective(1000px) rotateX(${f2(S.rx)}deg) scale(${(1 + S.sq * 0.45).toFixed(4)}, ${(1 - S.sq).toFixed(4)})`;
  paper.style.background = showB ? C.paper : '#FBFBF8';
  if (!showB) renderBefore(t); else renderAfter(t);
  renderCursors(t, showB);
  renderThumbs(t, showB);
  renderWin(t);
  renderDust(t);
  renderCrew(t, showB);
  // the eyes
  const look = lookV(t);
  eyes.place(face.x, face.y);
  const tear = t < T.tear[0] || t >= T.dizzy[0] ? 0 : t < 4.72 ? 0.3 * seg(t, T.tear[0], 4.72) : 0.3 + 0.32 * E.inQuad(seg(t, 4.72, T.dizzy[0]));
  let P = exprAt(t, KEYS); const wk = winkK(t);
  if (wk > 0) { const sq = P.squash; P = blendPose(P, WINK, wk); P.squash = sq; }
  const pk = pokeK(t);   // the poked eye squints (screen-left only)
  if (pk > 0) P = { ...P, L: { ...P.L, squeeze: Math.max(P.L.squeeze, 0.49 * pk), lookY: P.L.lookY + 0.55 * pk, browY: P.L.browY + 0.12 * pk, browAngle: P.L.browAngle + 0.25 * pk } };
  // review fix: BROW_CLEAR, each brow pushed down just enough to stay under the title ink (the before only)
  const tiltK = 1 / Math.max(0.4, Math.cos(S.rx * Math.PI / 180));   // the falling slide tilts away: keep the on-screen gap, not just the slide-plane gap
  let brow = null;
  if (!showB) {
    brow = {};
    for (const side of ['L', 'R']) {
      const b = browSpan(P[side], side, P.squash || 0, face.s);
      const need = titleInkBottom(face.x + b.x0, face.x + b.x1) + BROW_CLEAR * tiltK - (face.y + b.top);
      brow[side.toLowerCase()] = need > 0 ? need / EB0 : 0;
    }
  }
  LAST_BROW = brow;
  eyes.set({ expr: P, blink: blinkV(t), look, spin: (t - T.dizzy[0]) * 640, tear, scale: face.s, brow });
  // the notification (page space, review fix): it takes the hook's slot at caption size, 2.25 → 3.20; cuts on the frame caption 2 shows
  { const on = !POSTER && t >= T.notif[0] && t < T.cap_viewer[0];
    notif.style.display = on ? 'block' : 'none';
    if (on) { const ki = E.outBack(seg(t, T.notif[0] - 1 / 30, T.notif[0] + 0.17), 1.6);
      css(notif, { transform: `translateY(${f2(lerp(-46, 0, ki))}px) scale(${lerp(0.9, 1, ki).toFixed(4)})` }); } }
  // captions (one at a time; the hook is on from frame 0 with no entrance). Caption 2 starts one frame early at opacity 0, so its first
  // visible frame is the frame the notification cuts (no empty caption frame between them).
  if (POSTER) { hook.at(0, 0, null, { instant: true }); capViewer.at(-1, 0, 0); capTash.at(-1, 0, 0); }
  else {
    hook.at(t, 0, T.hook_out, { instant: true, out: 'cut' });
    capViewer.at(t, T.cap_viewer[0] - 1 / 30, T.cap_viewer[1]);
    capTash.at(t, T.cap_tash[0], T.cap_tash[1]);
  }
  grain(grainCv, Math.round(t * 30), { amount: 22, scale: 2 });
}

// review round 2 (probe): on the lime clock face, the clearance in PAGE px between each brow's ink and every hour tick (round-capped
// stroke), from the drawn SVG geometry of the current frame. Negative = they overlap. Also returns the brow ink tops (slide px).
function clockBrowGap() {
  const f = faceAt(lastT), cam = /scale\(([\d.]+)\)/.exec($('cam').style.transform), k = RIG.s * (cam ? +cam[1] : 1);
  const grps = [...eyes.g.children].filter(n => n.tagName === 'g');
  const brows = grps.map(g => { const d = g.children[5].getAttribute('d') || ''; return [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [f.x + +m[1], f.y + +m[2]]); });
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
  const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // the eye itself: its white/outline path, padded by the lash stroke (the thickest line drawn on it; a shut eye is only that line)
  const eyesP = grps.map(g => { const d = g.children[0].getAttribute('d') || ''; return [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [f.x + +m[1], f.y + +m[2]]); });
  const lashR = grps.map(g => +(g.children[3].getAttribute('stroke-width') || 0) / 2);
  const out = { L: { min: 1e9, tick: -1 }, R: { min: 1e9, tick: -1 }, eyeL: { min: 1e9, tick: -1 }, eyeR: { min: 1e9, tick: -1 },
    topL: Math.min(...brows[0].map(p => p[1])), topR: Math.min(...brows[1].map(p => p[1])), k };
  HOURS.forEach((h, i) => {
    if (h.getAttribute('opacity') === '0') return;
    const a = [+h.getAttribute('x1'), +h.getAttribute('y1')], b = [+h.getAttribute('x2'), +h.getAttribute('y2')], r = +h.getAttribute('stroke-width') / 2;
    const test = (poly, pad, key) => {
      if (!poly.length) return;
      let m = 1e9;
      for (let j = 0; j < poly.length; j++) { const p = poly[j], q = poly[(j + 1) % poly.length]; m = Math.min(m, segD(p, a, b), segD(a, p, q), segD(b, p, q)); }
      if (poly.length > 2 && (inside(a, poly) || inside(b, poly))) m = -m;
      const g = (m - r - pad) * k;
      if (g < out[key].min) { out[key].min = +g.toFixed(2); out[key].tick = i; }
    };
    brows.forEach((poly, s) => test(poly, 0, s ? 'R' : 'L'));
    eyesP.forEach((poly, s) => test(poly, lashR[s], s ? 'eyeR' : 'eyeL'));
  });
  return out;
}
window.EP3 = { cues: CUES, check: CHECK, clockBrowGap,
  dbg: { tag4, chip4: CURS[3].chip, tagPuff: tagPuff.el, tear: [...eyes.g.children].filter(n => n.tagName === 'g').map(g => g.children[6]) }, captions: { hook: hook.lines, viewer: capViewer.lines, tash: capTash.lines, sizes: [hook.size, capViewer.size, capTash.size], bottoms: [hook.bottom, capViewer.bottom, capTash.bottom] },
  end: end.layout, heroSize, whatsappRow: !!CONTACT, wipe: wipe.cues(CUES.wipe.t0), win: { cx: WIN_CX, widths: WIN.map(w => w.w) }, punch: PUNCH,
  crew: { total: CREW.total, bottom: CREW.bottom, tag: CREW.tagBox, items: CREW.items.map(o => ({ x: o.x, y: o.y, w: o.w, h: o.h })) }, notifW: NOTIF_W, notifTop: NOTIF_TOP,
  brow: () => LAST_BROW, tag4: TAG4,
  chips: CURS.map(c => ({ w: c.cw, h: c.ch })), titles: Object.fromEntries(Object.entries(VERS).map(([n, v]) => [n, { w: v.bw, h: v.bh }])) };
boot({ duration: CUES.duration, seek });
