// POV EP2 «طشّ للطلاب» — "POV: you're a slide, and the student just started at 3 a.m."
// Every visual is a pure function of t (seconds). Timing and copy come from ./cues.json (written by build_cues.py),
// the same file audio.py reads. Kit: /18-pov-series/common/ (eyes, captions, dots-wipe); end card: ./endcard-ep2.js.
import { boot, clamp, lerp, E, spring, rng, grain, css } from '/_system/motion/kit.js';
import { makeEyes, exprAt, blinkShape, pose, blendPose, makeCaption, povFonts, makeDotsWipe } from '/18-pov-series/common/index.js';
import { makeEndcard, EC } from './endcard-ep2.js';
import { wordmarkSVG } from '/_system/brand/logo.mjs';

const CUES = await (await fetch(new URL('./cues.json', import.meta.url))).json();
const { T, copy: K } = CUES;
const Q = new URLSearchParams(location.search);
const POSTER = Q.has('poster');

await povFonts();
await Promise.all([
  document.fonts.load('900 104px "Alexandria"', K.wordart), document.fonts.load('600 60px "Alexandria"', K.bullets[3]),
  document.fonts.load('800 96px "Alexandria"', K.title), document.fonts.load('400 46px "IBM Plex Sans Arabic"', K.bullets[0]),
  document.fonts.load('800 50px "Archivo"', K.watermark),
]);

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const seg = (t, a, b) => clamp((t - a) / (b - a));
const decay = (t, t0, tau = 0.09, f = 3.4) => { const d = t - t0; return d < 0 ? 0 : Math.exp(-d / tau) * Math.cos(2 * Math.PI * f * d); };
const bump = k => Math.sin(Math.PI * clamp(k));
const f2 = v => v.toFixed(2);
const SX = 70, SY = 662, SW = 940, SH = 529;       // the slide in RIG coordinates (the editor's own 1080-wide design space)
// 7 Dec (owner note: the slide was too small and the lower ~40 % of the frame was dead black): the whole editor (bezel, app,
// slide, cursor, dust) lives in #rig and is scaled ×1.1 about the frame's centre line, so the slide is 1034 px wide (1070 px
// at the end of the before's camera creep). The editor block (top bar → thumbnail strip, rig y 500…1330) is centred between
// the hook caption (bottom 450) and the bottom UI zone (1540): page y 550…1463. Below it the editor runs on (status row, then
// a speaker-notes sheet) past the bottom of the frame.
const RIG = { s: 1.1, tx: 540 - 540 * 1.1, ty: 0 };
const rigPt = (x, y) => ({ x: RIG.tx + RIG.s * x, y: RIG.ty + RIG.s * y });   // rig → page (before the camera)
const C = { ink: '#0B0B0B', paper: '#F5F5E9', lime: '#C6FF00', smoke: '#8E9088', char: '#1A1A18', line: '#2C2C29' };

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

// ============================================================ the room, the laptop, the editor (static)
$('clockText').textContent = K.clock;
$('counter').textContent = K.counter;
$('notesText').textContent = K.notes;
$('rig').style.transform = `translate(${f2(RIG.tx)}px, ${f2(RIG.ty)}px) scale(${RIG.s})`;
// (the laptop keyboard deck under the screen is gone: the editor now fills the frame down to its bottom edge)
const TBX = 918;        // the right-most toolbar icon (app x); 40 px further in than before, since the frame crops the app's sides
(function toolbar() {   // generic icons only (no product's icon set), right → left like an Arabic UI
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
  m += `<g id="tbMagic">${ic.magic(TBX - 6 * 74 - 22)}</g>`;   // "transitions" (the cursor clicks it before GAG 3)
  m += `<rect x="64" y="12" width="96" height="42" rx="21" fill="#262624"/><path d="M102 22 L102 44 L120 33 Z" fill="${C.paper}"/>`;
  s.innerHTML = m;
})();
const TB_MAGIC = { x: 36 + TBX - 6 * 74 - 22, y: 500 + 66 + 33 };   // rig position of the "transitions" icon
const thumbs = (function () {
  const s = $('thumbs'); let m = '<g transform="translate(-40 0)">';   // 40 px in from the cropped right edge (the live thumbnail stays whole)
  for (let i = 0; i < 6; i++) {
    const x = 830 - i * 166;
    m += `<rect x="${x}" y="12" width="150" height="84" rx="5" fill="#FBFBF8" opacity="${i === 0 ? 1 : 0.9}"/>`;
  }
  m += `<rect x="826" y="8" width="158" height="92" rx="8" fill="none" stroke="${C.paper}" stroke-width="3.5"/>`;
  // the live thumbnail of the messy slide: neutral grey lines + ONE accent (the WordArt bar), so the stack can never read as a
  // striped flag at thumbnail size (owner note: no rainbow anywhere)
  m += `<g id="thB"><rect class="tb0" x="866" y="20" width="70" height="12" rx="3" fill="#FF8A00"/>
    <rect class="tb1" x="880" y="40" width="70" height="7" rx="2" fill="#8E9088"/><rect class="tb2" x="885" y="52" width="55" height="9" rx="2" fill="#6F716A"/>
    <rect class="tb3" x="870" y="66" width="80" height="6" rx="2" fill="#8E9088"/><rect class="tb4" x="858" y="78" width="88" height="8" rx="2" fill="#6F716A"/>
    <rect class="tb5" x="838" y="44" width="28" height="28" fill="#A9AAA3"/></g>
    <g id="thA" style="display:none"><rect x="830" y="12" width="150" height="84" rx="5" fill="${C.paper}"/><circle cx="860" cy="47" r="19" fill="${C.lime}"/>
    <rect x="907" y="22" width="54" height="9" rx="2" fill="${C.ink}"/><rect x="893" y="36" width="68" height="9" rx="2" fill="${C.ink}"/>
    <rect x="921" y="52" width="40" height="5" rx="2" fill="#3E3E3A"/>
    <rect x="846" y="75" width="36" height="18" rx="4" fill="none" stroke="${C.ink}" stroke-width="2"/><rect x="885.5" y="75" width="36" height="18" rx="4" fill="none" stroke="${C.ink}" stroke-width="2"/>
    <rect x="925" y="75" width="36" height="18" rx="4" fill="none" stroke="${C.ink}" stroke-width="2"/></g></g>`;
  s.innerHTML = m;
  return { B: s.querySelector('#thB'), A: s.querySelector('#thA'), parts: [...s.querySelectorAll('#thB rect')] };
})();

// ============================================================ the slide: layers, eyes, content
const inner = $('slideInner'), outer = $('slideOuter'), paper = $('paper'), before = $('before'), after = $('after');
const contact = el('div', null, { style: { position: 'absolute', left: '-50px', top: (SH - 34) + 'px', width: (SW + 100) + 'px', height: '84px', opacity: '0',
  background: 'radial-gradient(ellipse 50% 50% at 50% 46%, rgba(0,0,0,.78) 0%, rgba(0,0,0,.5) 42%, rgba(0,0,0,0) 74%)' } });
$('slideWrap').insertBefore(contact, outer);
const eyes = makeEyes({ size: 150 });
inner.appendChild(eyes.el);
const beforeOver = el('div', inner, { style: { position: 'absolute', left: '0', top: '0', width: SW + 'px', height: SH + 'px' } });
const afterOver = el('div', inner, { style: { position: 'absolute', left: '0', top: '0', width: SW + 'px', height: SH + 'px' } });

// ---- GAG 1: WordArt «مُقدّمة» (drops WA_DROP slide px: in the ×1.1 rig a 330 px drop started it under the hook caption)
const WA_DROP = 235;
const waBox = el('div', before, { style: { position: 'absolute', left: '470px', top: '86px', width: '0', height: '0' } });
const waBack = el('div', waBox, { class: 'wa wa-back', lang: 'ar', dir: 'rtl' }, K.wordart);
const waFront = el('div', waBox, { class: 'wa wa-front', lang: 'ar', dir: 'rtl' }, K.wordart);
{ // extrusion + outline as stacked text-shadows on the BACK layer (no text-stroke: it would show glyph overlaps)
  const sh = [];
  for (let a = 0; a < 16; a++) sh.push(`${f2(3.4 * Math.cos(a * Math.PI / 8))}px ${f2(3.4 * Math.sin(a * Math.PI / 8))}px 0 #0B1A8C`);
  for (let k = 1; k <= 13; k++) sh.push(`${f2(k * 0.95)}px ${f2(k * 1.05)}px 0 ${k < 13 ? '#1530C8' : '#081257'}`);
  sh.push('18px 24px 10px rgba(0,0,0,.28)');
  waBack.style.textShadow = sh.join(',');
}
const waW = waFront.offsetWidth, waH = waFront.offsetHeight;
for (const e of [waBack, waFront]) css(e, { left: (-waW / 2) + 'px', top: (-waH / 2) + 'px' });

// ---- GAG 2: bullets, sweat, clip-art. In the ×1.1 rig the bullets' right edges sit ~30 slide px further in than before, so even
// on the squash/bounce impact frames they stay at page x ≤ ~935 (out of the action rail); «الأهمية (مرة ثانية)» moves least
// (it must keep clear of the face's right eye)
const BUL = [
  { cls: 'b1', right: 802, top: 168, rot: 0.8 }, { cls: 'b2', right: 801, top: 226, rot: -2.6 },
  { cls: 'b3', right: 807, top: 322, rot: 0.0 }, { cls: 'b4', right: 777, top: 486, rot: 2.4 },
];
const bullets = BUL.map((b, i) => {
  const d = el('div', before, { class: 'bul ' + b.cls, lang: 'ar', dir: 'rtl' });
  const txt = K.bullets[i];
  el('span', d, { class: 'bdot' }, txt.slice(0, 1)); d.appendChild(document.createTextNode(txt.slice(1)));
  if (d.textContent !== txt) console.error('bullet text changed', d.textContent, txt);
  css(d, { right: (SW - b.right) + 'px', top: b.top + 'px', transformOrigin: '50% 100%' });
  return d;
});
const sweat = svgIn(beforeOver, `<svg width="60" height="80" viewBox="-30 -50 60 80" style="position:absolute;left:0;top:0;overflow:visible">
  <path d="M0,-2.15 C0.32,-1.45 1,-0.8 1,0 A1,1 0 0 1 -1,0 C-1,-0.8 -0.32,-1.45 0,-2.15 Z" transform="scale(15)" fill="#BFE3F0" stroke="#0B0B0B" stroke-width="0.17" stroke-linejoin="round"/>
  <ellipse cx="-4" cy="-6" rx="3" ry="5" fill="#FFFFFF" opacity=".85"/></svg>`);
const clip = el('div', beforeOver, { class: 'clip' });
{ // a blocky low-res clip-art globe, drawn pixel by pixel (16 × 16), shown pixelated
  const cv = el('canvas', clip, { width: 16, height: 16 }); const g = cv.getContext('2d');
  g.fillStyle = '#F2F2EE'; g.fillRect(0, 0, 16, 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy);
    if (r > 7.4) continue;
    const land = Math.sin(x * 0.95 + 0.6) + Math.cos(y * 1.15 + x * 0.35) > 0.55 || (x > 9 && y > 9 && y < 13);
    g.fillStyle = r > 6.5 ? '#123A86' : land ? (y < 6 ? '#58C553' : '#2F9E3F') : (y < 7 ? '#3D8BF0' : '#2668D8');
    g.fillRect(x, y, 1, 1);
  }
  g.fillStyle = '#FFFFFF'; g.fillRect(4, 3, 2, 1); g.fillRect(3, 4, 1, 2);
  const img = el('img', null, { class: 'px', alt: '' }); img.src = cv.toDataURL('image/png');
  clip.replaceChild(img, cv); await img.decode();
  el('div', clip, { class: 'wm' }, K.watermark);
}

// ---- THE AFTER: a TASH slide (paper, ink type, one lime accent: the sun the face lives in)
const SUN = { x: 188, y: 218, r: 122 }, FACE_S = 0.66, RIGHT = 800;   // RIGHT: the after's text/card edge (slide x; was 822 before the ×1.1 rig; page ≤ ~916 before the push)
const CARD = { w: 226, h: 126, top: 388, gap: 22 };
const guides = svgIn(after, `<svg width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" style="position:absolute;left:0;top:0;overflow:visible"></svg>`);
const GUIDES = [['v', RIGHT - 3 * CARD.w - 2 * CARD.gap], ['v', SUN.x + SUN.r], ['v', RIGHT], ['h', SUN.y - SUN.r], ['h', CARD.top], ['h', CARD.top + CARD.h]].map(([o, p], i) => {
  const l = el('svg:line', guides, { stroke: C.smoke, 'stroke-width': 2, 'stroke-dasharray': '10 8', opacity: 0.7 });
  return { o, p, l, from: (i % 2 ? 1 : -1) * (34 + 9 * i) };
});
const sunSvg = svgIn(after, `<svg width="${SW}" height="${SH}" viewBox="0 0 ${SW} ${SH}" style="position:absolute;left:0;top:0;overflow:visible">
  <g class="rays"></g><circle class="disc" cx="${SUN.x}" cy="${SUN.y}" r="0" fill="${C.lime}"/></svg>`);
const disc = sunSvg.querySelector('.disc'), raysG = sunSvg.querySelector('.rays');
const RAYS = Array.from({ length: 12 }, (_, i) => el('svg:line', raysG, { stroke: C.ink, 'stroke-width': 7, 'stroke-linecap': 'round' }));
const titleWords = K.title.split(' ').map((w, i) => {
  const d = el('div', after, { class: 'title-w', lang: 'ar', dir: 'rtl' }, w);
  css(d, { right: (SW - RIGHT) + 'px', top: (54 + i * 92) + 'px' });
  return d;
});
if (titleWords.map(d => d.textContent).join(' ') !== K.title) console.error('title split changed the text');
const subtitle = el('div', after, { class: 'subtitle', lang: 'ar', dir: 'rtl' }, K.subtitle);
css(subtitle, { right: (SW - RIGHT) + 'px', top: '248px' });
const ICON = {   // simple line icons in a 56 × 56 box
  bulb: '<path pathLength="1" d="M28 8 C17 8 11 16 11 24 C11 31 15 35 19 39 V45 H37 V39 C41 35 45 31 45 24 C45 16 39 8 28 8 Z M21 51 H35"/>',
  gear: '<path pathLength="1" d="M28 17 A11 11 0 1 1 27.99 17 Z M28 5 V11 M28 45 V51 M5 28 H11 M45 28 H51 M11.7 11.7 L16 16 M40 40 L44.3 44.3 M11.7 44.3 L16 40 M40 16 L44.3 11.7"/>',
  pin: '<path pathLength="1" d="M28 51 C20 41 12 33 12 23 A16 16 0 0 1 44 23 C44 33 36 41 28 51 Z M28 17 A6 6 0 1 1 27.99 17 Z"/>',
};
const cards = K.cards.map((txt, i) => {
  const d = el('div', after, { class: 'card' });
  css(d, { left: (RIGHT - CARD.w - i * (CARD.w + CARD.gap)) + 'px', top: CARD.top + 'px', width: CARD.w + 'px', height: CARD.h + 'px' });
  el('div', d, { class: 'lab', lang: 'ar', dir: 'rtl' }, txt);
  const s = svgIn(d, `<svg width="46" height="46" viewBox="0 0 56 56" fill="none" stroke="${C.ink}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${[ICON.bulb, ICON.gear, ICON.pin][i]}</svg>`);
  return { d, path: s.querySelector('path') };
});
const sparkle = svgIn(afterOver, `<svg width="80" height="80" viewBox="-40 -40 80 80" style="position:absolute;left:0;top:0;overflow:visible">
  <path d="M0 -30 C3 -8 8 -3 30 0 C8 3 3 8 0 30 C-3 8 -8 3 -30 0 C-8 -3 -3 -8 0 -30 Z" fill="${C.ink}"/></svg>`);

// ============================================================ cursor (lives on the laptop screen only)
const cursorClip = el('div', $('rig'), { style: { position: 'absolute', left: '36px', top: '500px', width: '1008px', height: '1560px', overflow: 'hidden', borderRadius: '24px 24px 0 0' } });
const cursor = $('cursor'); cursorClip.appendChild(cursor);
const XS = [400, 330, 252, 236];        // the face's x after each bullet shoves it (slide px; the last +8 so SAMPLE's ink stays at page x ≥ 72 in the ×1.1 rig)
const CLIP_AT = { x: XS[3] - 68, y: 316 };                         // the clip-art lands on the screen-left eye
const clipDrag = { x: SX + CLIP_AT.x, y: SY + CLIP_AT.y };          // page point of the clip-art centre at the drop
const CUR = [   // [t, x, y, ease] page coordinates of the cursor tip
  [0.00, 1070, 1080], [T.cursor_in, 1070, 1080, 'h'], [T.cursor_face, 552, 966, 'outCubic'],
  [0.86, 552, 966, 'h'], [0.98, 640, 1030, 'outExpo'], [T.cursor_back, 640, 1030, 'h'], [2.2, 790, 880, 'outCubic'],
  [2.47, 778, 942, 'outQuad'], [2.73, 792, 1010, 'outQuad'], [2.97, 760, 1112, 'outQuad'], [3.04, 740, 1100, 'h'],
  [3.14, 10, 1000, 'inQuad'], [T.clip_drag[0], 10, 1000, 'h'], [T.clip_drag[1], clipDrag.x + 52, clipDrag.y - 58, 'outCubic'],
  [3.56, clipDrag.x + 52, clipDrag.y - 58, 'h'], [3.92, TB_MAGIC.x + 6, TB_MAGIC.y + 4, 'inOutCubic'],
  [T.poke - 0.23, TB_MAGIC.x + 6, TB_MAGIC.y + 4, 'h'], [T.poke - 0.04, 610, 1146, 'outCubic'], [CUES.wipe.cut, 610, 1146, 'h'],
  [T.cursor2[0], 1070, 1060, 'h'], [T.cursor2[1], 452, 946, 'outCubic'], [T.end, 446, 952, 'linear'],
];
function cursorAt(t) {
  let i = 0; while (i < CUR.length - 1 && t >= CUR[i + 1][0]) i++;
  const a = CUR[i], b = CUR[Math.min(i + 1, CUR.length - 1)];
  if (a === b || t <= a[0]) return { x: a[1], y: a[2] };
  const e = b[3] === 'h' ? 0 : (E[b[3]] || E.linear)(seg(t, a[0], b[0]));
  return { x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], e) };
}
const CLICKS = [T.click1, ...T.bullets.flatMap(b => [b - 0.15, b - 0.04]), 4.1, T.poke];
function cursorState(t) {
  const p = cursorAt(t);
  if (t > T.cursor_face && t < 0.84) { const d = t - T.cursor_face; p.x += 10 * Math.sin(2 * Math.PI * 2.6 * d) * Math.min(1, d / 0.08); p.y += 7 * Math.sin(2 * Math.PI * 1.7 * d + 1); }   // hesitant hover
  if (t > 2.2 && t < 3.04) { p.x += 5 * Math.sin(t * 61); p.y += 4 * Math.cos(t * 47); }                                  // frantic
  if (t > T.cursor2[1]) { const d = t - T.cursor2[1]; p.y += 6 * Math.sin(2 * Math.PI * 0.9 * d); }                      // idle drift
  let press = 0; for (const c of CLICKS) { const d = t - c; if (d >= 0 && d < 0.1) press = Math.max(press, d < 0.035 ? 1 : 1 - (d - 0.035) / 0.065); }
  const vis = (t >= T.cursor_in && t < T.cap_tash[1]) || (t >= T.cursor2[0] && t < T.end);
  return { ...p, press, vis };
}

const dust = el('div', $('cam'), { style: { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' } });
$('rig').insertBefore(dust, cursorClip);
const PUFF = (() => { const r = rng(77); return Array.from({ length: 8 }, (_, i) => {
  const side = i % 2 ? 1 : -1, edge = side < 0 ? SX : SX + SW;       // the slide's two side edges (where they meet the floor)
  const p = { x0: edge - side * lerp(6, 70, r()), vx: side * lerp(50, 120, r()), vy: -lerp(18, 56, r()), r: lerp(11, 22, r()), d: r() * 0.04 };
  p.e = el('div', dust, { style: { position: 'absolute', left: '0', top: '0', width: (2 * p.r) + 'px', height: (2 * p.r) + 'px', borderRadius: '50%', background: 'radial-gradient(circle at 50% 55%, rgba(214,214,204,.9) 0%, rgba(214,214,204,.5) 45%, rgba(214,214,204,0) 72%)' } });
  return p; }); })();
function renderDust(t) {
  const on = t >= T.thud && t < T.thud + 0.4 && t < CUES.wipe.cut;
  dust.style.display = on ? '' : 'none'; if (!on) return;
  PUFF.forEach(p => { const d = Math.max(0, t - T.thud - p.d), k = 1 - Math.exp(-d / 0.12), g = 0.5 + 0.7 * E.outCubic(clamp(d / 0.3));
    css(p.e, { transform: `translate(${f2(p.x0 + p.vx * k - p.r)}px, ${f2(SY + SH - 8 + p.vy * k - p.r)}px) scale(${g.toFixed(3)})`, opacity: (0.75 * clamp(d / 0.03) * (1 - clamp((d - 0.1) / 0.25))).toFixed(3) }); });
}

// ============================================================ captions, end card, grain, wipe (wipe LAST)
const stage = $('stage');
// poster mode (?poster&t=3.72): the cover frame uses a larger hook box (same copy) and a small wordmark
const hook = POSTER ? makeCaption(K.hook, { y: 268, size: 74, maxWidth: 960 }) : makeCaption(K.hook, { y: 252 });
const capTr = makeCaption(K.cap_transitions, { y: 252 });
const capTash = makeCaption(K.cap_tash, { y: 252 });
stage.append(hook.el, capTr.el, capTash.el);
if (POSTER) {   // the small wordmark sits in the empty speaker-notes field (its placeholder is hidden on the cover only)
  const w = el('div', stage, { style: { position: 'absolute', left: '465px', top: '1588px', width: '150px' } }); w.innerHTML = wordmarkSVG({ width: 150 });
  $('notesText').style.display = 'none';
}
// 7 Dec (owner note): the hero is now short («ارحم سلايدك.»), so it lands big on ONE line
const end = makeEndcard({ hero: K.end_hero, heroLimeWord: K.end_hero_lime, service: K.end_service, cta: K.end_cta, sub: K.end_sub,
  heroSize: 124, cy: 860, duration: T.end_dur });   // 124 px: one line ~830 px wide; cy 860 keeps «ارحم»'s ink above y 900 (rail)
if (end.layout.hero.lines !== 1 || end.layout.hero.w > 900) console.warn(`end card hero: ${end.layout.hero.lines} lines, ${end.layout.hero.w} px`);
stage.appendChild(end.el);
const grainCv = el('canvas', stage, { id: 'grain', width: 1080, height: 1920 });
const wipe = makeDotsWipe({ cy: 1146 });     // on the fallen slide's far edge, just above the x_x face (same spot as before the ×1.1 rig)
stage.appendChild(wipe.el);
window.EP2 = { cues: CUES, captions: { hook: hook.lines, transitions: capTr.lines, tash: capTash.lines, sizes: [hook.size, capTr.size, capTash.size], bottoms: [hook.bottom, capTr.bottom, capTash.bottom] },
  end: end.layout, wipe: wipe.cues(CUES.wipe.t0) };

// ============================================================ the character's acting
const WORRIED = (() => { const p = blendPose(pose('sad'), pose('shock'), 0.3); p.pop = 0.1; p.name = 'worried'; return p; })();
const SKEPTIC = (() => { const p = pose('neutral'); for (const s_ of ['L', 'R']) Object.assign(p[s_], { lower: 0.3, lowerCurve: -0.1, upper: 0.08, browY: 0.12, browAngle: 0.22, browArch: 0.02 }); p.pop = 0.08; p.name = 'skeptic'; return p; })();
const B = T.bullets;
const COOLF = pose('cool', { flip: true });                         // half-lids, screen-RIGHT brow up
const CALM = (() => { const p = pose('cool', { flip: true }); p.R = { ...p.R, browY: p.L.browY, browArch: p.L.browArch, browAngle: p.L.browAngle }; p.name = 'calm'; return p; })();
// THE WINK: the screen-LEFT eye (its brow is already low) shuts with a cheek push; the screen-right brow stays up and the
// open eye stays calm (lower lid ≤ 0.15, never slicing the pupil). Blended in by its own eased weight in seek().
const WINK = (() => { const p = pose('cool', { flip: true });
  p.L = { ...p.L, close: 1, lower: 0.14, lowerCurve: 0.3, browY: 0.16, browAngle: 0.18, browArch: 0.06 };
  p.R = { ...p.R, upper: 0.32, upperCurve: 0.12, upperTilt: -0.04, lower: 0.1, lowerCurve: 0.1, pupil: 1.0, browY: -0.42, browArch: 0.5, browAngle: -0.22 };
  p.name = 'wink'; return p; })();
function winkK(t) {   // 0 → 1 (shut) → 0: close 0.15 s outCubic from T.wink, open 0.16 s inOutSine from wink_hold[1]
  if (t < T.wink) return 0;
  return E.outCubic(seg(t, T.wink, T.wink + 0.15)) * (1 - E.inOutSine(seg(t, T.wink_hold[1], T.wink_hold[1] + 0.16)));
}
const KEYS = [
  { t: 0, expr: 'sleepy' },
  { t: T.notice, expr: WORRIED, dur: 0.1 },
  { t: T.slam, expr: 'shock', dur: 0.06 },
  { t: T.look_up, expr: SKEPTIC, dur: 0.16 },
  { t: T.deadpan, expr: 'meh', dur: 0.12 },
  { t: T.cursor_back, expr: WORRIED, dur: 0.1 },
  { t: B[0], expr: 'squint', pop: 0.16 }, { t: B[1], expr: 'squint', pop: 0.14 },
  { t: B[2], expr: 'pain', dur: 0.08 }, { t: B[3], expr: 'pain', pop: 0.3 },
  { t: 3.1, expr: 'shock', dur: 0.06 },
  { t: T.clip_drop, expr: 'sad', dur: 0.1, pop: 0.18 },
  { t: T.t_spin[0], expr: 'shock', dur: 0.06 },
  { t: T.dizzy[0], expr: 'dizzy', dur: 0.1 },
  ...T.bounce_lands.map((tl, i) => ({ t: tl, expr: 'dizzy', pop: [0.22, 0.15, 0.1][i] })),
  { t: T.faint, expr: 'faint', dur: 0.08 },
  // after (the slide is "the same" slide, refreshed)
  { t: CUES.wipe.cut, expr: 'sleepy', dur: 0.01, pop: 0 },
  { t: T.cool - 0.02, expr: CALM, dur: 0.1, pop: -0.12 },
  { t: T.proud, expr: COOLF, dur: 0.14, pop: 0.1 },
  // the wink itself is blended in seek() (winkK); these keys only add its squash/stretch: a 2-frame stretch of
  // anticipation, a squash as the lid lands, a small one as it opens
  { t: T.wink - 0.067, expr: COOLF, dur: 0.01, pop: -0.12 },
  { t: T.wink + 0.06, expr: COOLF, dur: 0.01, pop: 0.14 },
  { t: T.wink_hold[1] + 0.08, expr: COOLF, dur: 0.01, pop: 0.05 },
];
const BLINKS = [[2.0, { close: 0.09, hold: 0.08, open: 0.16 }], [T.cards[1] + 0.02, {}]];
function blinkV(t) {
  let b = 0;
  b = Math.max(b, blinkShape(t - 0.06, { close: 0.16, hold: 0.08, open: 0.16 }));     // the slow yawn-blink
  for (const [s, o] of BLINKS) b = Math.max(b, blinkShape(t - s, o));
  if (t >= CUES.wipe.cut && t < T.cool + 0.06) b = Math.max(b, 1 - seg(t, T.cool - 0.03, T.cool + 0.06));   // eyes shut while it stands up
  return b;
}
// face position inside the slide (x, y) and its scale
function faceAt(t) {
  if (t >= CUES.wipe.cut) {
    // position: inOutCubic over the whole move; scale: the SAME clock as the disc's bloom, so the face shrinks as fast as
    // the disc grows behind it (the eyes stay on the disc from its 2nd frame on)
    const k = E.inOutCubic(seg(t, T.sun[0], T.sun[1])), ks = E.outCubic(seg(t, T.sun[0], T.sun[0] + 0.24));
    return { x: lerp(470, SUN.x, k), y: lerp(286, SUN.y + 6, k), s: lerp(1, FACE_S, ks), k };
  }
  let x = 470, y = 286;
  y += 44 * E.outExpo(seg(t, T.slam, T.slam + 0.05)) - 6 * E.inOutSine(seg(t, T.slam + 0.05, T.slam + 0.4));   // pushed down by the slam
  B.forEach((b, i) => { const k = E.outBack(seg(t, b, b + 0.13), 2.2); x = lerp(x, XS[i], k); });      // shoved aside by the bullets
  return { x, y, s: 1 };
}
// the look: at the cursor, at the WordArt, at us
function lookTarget(t, cur, face) {
  const toCursor = () => {
    const ex = SX + face.x, ey = SY + face.y;
    let x = (cur.x - ex) / 420, y = (cur.y - ey) / 420; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y, cross: 2.1 * (1 - clamp(Math.hypot(cur.x - ex, cur.y - ey) / 200)) };
  };
  if (t < T.cursor_in + 0.25) return { x: 0.05, y: 0.1, cross: 0 };
  if (t < T.slam) return toCursor();
  if (t < T.look_up) return { x: 0, y: 0, cross: 0 };
  if (t < T.deadpan) return { x: 0.12, y: -0.95, cross: 0 };
  if (t < T.cursor_back + 0.05) return { x: 0, y: 0.02, cross: 0 };
  if (t < 3.1) return toCursor();
  if (t < T.clip_drop) return { x: -0.9, y: 0.05, cross: 0 };     // sees the clip-art coming
  if (t < T.t_spin[0]) return { x: -0.02, y: 0.02, cross: 0 };     // pleading, straight at us
  if (t < CUES.wipe.cut) return { x: 0, y: 0, cross: 0 };
  if (t < T.admire) return { x: -0.15, y: 0.05, cross: 0 };
  if (t < T.proud) return { x: 0.9, y: -0.4, cross: 0 };            // admires its own title
  if (t < T.cursor2[0] + 0.3) return { x: 0, y: 0, cross: 0 };
  if (t < T.wink_hold[1] + 0.12) { const c = toCursor(); return { x: c.x, y: Math.min(c.y, -0.06), cross: 0 }; }
  return { x: 0.02, y: -0.02, cross: 0 };
}
const LOOK_BREAKS = [T.cursor_in + 0.25, T.slam, T.look_up, T.deadpan, T.cursor_back + 0.05, 3.1, T.clip_drop, T.t_spin[0], CUES.wipe.cut, T.admire, T.proud, T.cursor2[0] + 0.3, T.wink_hold[1] + 0.12];
function lookAt2(t, cur, face) {   // saccade (0.09 s outExpo) from wherever the previous target was at each break
  const now = lookTarget(t, cur, face);
  let tb = null; for (const b of LOOK_BREAKS) if (t >= b) tb = b;
  if (tb == null || t - tb > 0.12) return now;
  const prev = lookTarget(tb - 1e-4, cursorState(tb - 1e-4), faceAt(tb - 1e-4)), k = E.outExpo(clamp((t - tb) / 0.09));
  return { x: lerp(prev.x, now.x, k), y: lerp(prev.y, now.y, k), cross: lerp(prev.cross, now.cross, k) };
}

// ============================================================ per-frame
const impacts = [[T.slam, 12], [T.thud, 10], [CUES.wipe.drop, 6]];
function slideTransforms(t) {
  let tx = 0, ty = 0, rz = 0, ry = 0, sc = 1, rx = 0, sq = 0;
  // the yawn (a slow stretch)
  sq -= 0.03 * bump(seg(t, 0.06, 0.46));
  // GAG 1: squashed by the WordArt
  sq += 0.12 * decay(t, T.slam, 0.1, 3.0);
  // GAG 2: each bullet; then the strain of the overflow (taller, wobbling) until the spin
  B.forEach((b, i) => { sq += (0.03 + 0.01 * i) * decay(t, b, 0.07, 4); });
  const strain = seg(t, B[3], B[3] + 0.12) * (1 - seg(t, T.t_spin[0], T.t_spin[0] + 0.15));
  sq -= strain * (0.045 + 0.012 * Math.sin(2 * Math.PI * 5.2 * (t - B[3])) * Math.exp(-(t - B[3]) / 0.5));
  sq += 0.05 * decay(t, T.clip_drop, 0.07, 4);
  // GAG 3: spin, flip, bounce
  { const k = seg(t, ...T.t_spin); rz += 360 * E.inOutCubic(k); sc *= 1 - 0.24 * bump(k); }
  { const k = seg(t, ...T.t_flip); ry += 360 * E.inOutCubic(k); sc *= 1 - 0.1 * bump(k); }
  { const [a] = T.t_bounce, [l1, l2, l3] = T.bounce_lands, up = 0.13;
    if (t >= a - 0.05 && t < a) ty += 16 * bump(seg(t, a - 0.05, a + 0.05));                 // anticipation dip
    else if (t >= a && t < a + up) ty -= 1350 * E.inCubic(seg(t, a, a + up));               // yanked up out of frame
    else if (t >= a + up && t < l1) ty -= 1350 * (1 - E.inQuad(seg(t, a + up, l1)));        // falls back
    else if (t >= l1 && t < l2) ty -= 150 * 4 * seg(t, l1, l2) * (1 - seg(t, l1, l2));
    else if (t >= l2 && t < l3) ty -= 44 * 4 * seg(t, l2, l3) * (1 - seg(t, l2, l3));
    T.bounce_lands.forEach((tl, i) => { sq += [0.16, 0.1, 0.06][i] * decay(t, tl, 0.06, 4.2); });
  }
  // faint: a woozy lean, then it tips over backwards about its bottom edge, thud, tiny rebound
  rz += 3.2 * Math.sin(2 * Math.PI * 1.9 * (t - T.faint)) * bump(seg(t, T.faint - 0.05, T.tip[0] + 0.02));
  if (t < CUES.wipe.cut) {
    rx = 70 * E.inQuad(seg(t, ...T.tip));
    if (t > T.thud) rx -= 7 * bump(seg(t, T.thud, T.thud + 0.16)) + 2 * bump(seg(t, T.thud + 0.16, T.thud + 0.26));
  } else {
    // THE AFTER: stands up, refreshed (the one visible spring of the piece)
    const k = seg(t, T.stand[0], T.stand[0] + 0.62);
    rx = t < T.stand[0] ? 70 : 70 * (1 - spring(k, { freq: 1.9, damp: 7 }));
    if (k >= 1) rx = 0;
  }
  return { tx, ty, rz, ry, sc, rx, sq };
}
function checkerPath(t) {
  const k = seg(t, ...T.t_checker);
  if (k <= 0 || k >= 1) return null;
  const cols = 8, rows = 5, w = SW / cols, h = SH / rows;
  let d = 'M-400,-400 H1340 V1000 H-400 Z';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = (i + j) % 2, s = p === 0 ? Math.pow(bump(seg(k, 0.0, 0.6)), 0.6) : Math.pow(bump(seg(k, 0.38, 1.0)), 0.6);
    if (s < 0.02) continue;
    const cx = (i + 0.5) * w, cy = (j + 0.5) * h, hw = w * s / 2 + 0.5, hh = h * s / 2 + 0.5;
    d += ` M${f2(cx - hw)},${f2(cy - hh)} H${f2(cx + hw)} V${f2(cy + hh)} H${f2(cx - hw)} Z`;
  }
  return `path(evenodd, "${d}")`;
}

function renderBefore(t) {
  // WordArt: falls (accelerating), slams, squashes, settles crooked
  const fall = seg(t, T.wa_fall, T.slam);
  const vis = t >= T.wa_fall;
  waBox.style.display = vis ? '' : 'none';
  if (vis) {
    const y = t < T.slam ? -WA_DROP * (1 - fall * fall) : 0;
    const d = decay(t, T.slam, 0.06, 4.5);
    const s = t < T.slam ? 1.25 - 0.25 * fall : 1;
    const rot = t < T.slam ? lerp(-16, -6, fall) : -6 - 4 * decay(t, T.slam, 0.08, 3.2);
    waBox.style.transform = `translate(0px, ${f2(y)}px) rotate(${f2(rot)}deg) scale(${(s * (1 + 0.14 * d)).toFixed(4)}, ${(s * (1 - 0.2 * d)).toFixed(4)})`;
  }
  // bullets pour in (fall + squash on landing), each a different ugly style
  bullets.forEach((e, i) => {
    const b = B[i], k = seg(t, b - 0.1, b);
    if (t < b - 0.1) { e.style.display = 'none'; return; }
    e.style.display = '';
    const y = -86 * (1 - k * k), d = decay(t, b, 0.05, 5);
    // the drop is masked at the bullet's own row line, so it never draws over the bullet above it
    css(e, { opacity: clamp(k * 3).toFixed(3), transform: `translateY(${f2(y)}px) rotate(${f2(BUL[i].rot + 3 * d)}deg) scale(${(1 + 0.1 * d).toFixed(4)}, ${(1 - 0.16 * d).toFixed(4)})`,
      clipPath: y < -0.5 ? `inset(${f2(-y + 8)}px -60px -60px -60px)` : 'none' });
  });
  // sweat bead on the strain
  { const k = seg(t, ...T.sweat); const on = t >= T.sweat[0] && t < T.t_spin[0];
    sweat.style.display = on ? '' : 'none';
    if (on) { const f = faceAt(t); const g = E.outBack(seg(t, T.sweat[0], T.sweat[0] + 0.14), 2.2), fall = E.inQuad(seg(t, T.sweat[0] + 0.25, T.sweat[1]));
      css(sweat, { transform: `translate(${f2(f.x + 120 + 6 * fall)}px, ${f2(f.y - 86 + 150 * fall)}px) scale(${(g * (1 + 0.2 * fall)).toFixed(3)}, ${(g * (1 + 0.35 * fall)).toFixed(3)})`, opacity: (1 - seg(k, 0.85, 1)).toFixed(3) }); } }
  // clip-art: dragged in off the canvas, dropped over the screen-left eye; flung off during the spin
  { const on = t >= T.clip_drag[0] && t < T.t_spin[1];
    clip.style.display = on ? '' : 'none';
    if (on) {
      const cur = cursorAt(Math.min(t, T.clip_drag[1]));
      let x = cur.x - 52 - SX, y = cur.y + 58 - SY, rot = -9 + 4 * seg(t, ...T.clip_drag), s = 1.04;
      if (t >= T.clip_drag[1]) { const k = seg(t, T.clip_drag[1], T.clip_drop); x = lerp(x, CLIP_AT.x, k); y = lerp(y, CLIP_AT.y, E.inQuad(k)); s = lerp(1.04, 1, k); }
      if (t >= T.clip_drop) { const d = decay(t, T.clip_drop, 0.05, 4.5); rot = -5; s = 1 - 0.08 * d; }
      const fly = seg(t, T.t_spin[0] + 0.15, T.t_spin[1]);   // flung off by the spin
      if (fly > 0) { x -= 1500 * E.inQuad(fly); y -= 520 * fly; rot -= 540 * fly; }
      css(clip, { transform: `translate(${f2(x - 98)}px, ${f2(y - 98)}px) rotate(${f2(rot)}deg) scale(${s.toFixed(4)})` });
    } }
  // the live thumbnail of slide 1 fills in with the mess
  const th = [T.slam, B[0], B[1], B[2], B[3], T.clip_drop];
  thumbs.parts.forEach((p, i) => { p.style.display = t >= th[i] && !(i === 5 && t >= T.t_spin[1]) ? '' : 'none'; });
}

function renderAfter(t) {
  // grid snaps in, holds while the layout lands on it, then fades
  const gIn = seg(t, T.grid[0], T.grid[0] + 0.28), gOut = seg(t, T.grid[1] - 0.3, T.grid[1]);
  GUIDES.forEach((g, i) => {
    const k = E.outBack(clamp((t - T.grid[0] - i * 0.025) / 0.26), 1.4), off = (1 - k) * g.from;
    const p = g.p + off, a = clamp((t - T.grid[0] - i * 0.025) / 0.06) * (1 - gOut);
    if (g.o === 'v') { g.l.setAttribute('x1', f2(p)); g.l.setAttribute('x2', f2(p)); g.l.setAttribute('y1', -14); g.l.setAttribute('y2', SH + 14); }
    else { g.l.setAttribute('y1', f2(p)); g.l.setAttribute('y2', f2(p)); g.l.setAttribute('x1', -14); g.l.setAttribute('x2', SW + 14); }
    g.l.setAttribute('opacity', (0.75 * a).toFixed(3));
  });
  void gIn;
  // the sun (the one lime accent): blooms behind the face and travels WITH it (one centre, one eased value) to its place
  { const f = faceAt(t), sk = seg(t, T.sun[0], T.sun[0] + 0.24);
    disc.setAttribute('cx', f2(f.x)); disc.setAttribute('cy', f2(f.y - 6 * (f.k ?? 1)));
    disc.setAttribute('r', f2(SUN.r * (sk <= 0 ? 0 : E.outBack(sk, 1.5)))); }
  RAYS.forEach((r, i) => {
    const k = E.outCubic(clamp((t - T.rays[0] - i * 0.022) / 0.22)), a = i * Math.PI / 6 + 0.12 * (t - T.rays[0]);
    const r0 = SUN.r + 12, r1 = r0 + 14 * k;
    r.setAttribute('x1', f2(SUN.x + r0 * Math.cos(a))); r.setAttribute('y1', f2(SUN.y + r0 * Math.sin(a)));
    r.setAttribute('x2', f2(SUN.x + r1 * Math.cos(a))); r.setAttribute('y2', f2(SUN.y + r1 * Math.sin(a)));
    const glint = t > T.ting - 0.03 && t < T.ting + 0.31, ga = Math.atan2(-64 - 6, -108);          // the glint's direction from the disc centre
    const near = glint && Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) < 0.3;
    r.setAttribute('opacity', k > 0.01 && !near ? '1' : '0');
  });
  // title: per word, right → left, rise behind a mask (crisp, no blur)
  titleWords.forEach((w, i) => {
    const k = E.outCubic(seg(t, T.title[i], T.title[i] + 0.42)), dy = (1 - k) * 112;
    css(w, { transform: `translateY(${f2(dy)}px)`, clipPath: `inset(-45% -8% ${f2(dy - 46)}px -8%)`, opacity: k > 0 ? '1' : '0' });
  });
  { const k = E.outCubic(seg(t, T.subtitle, T.subtitle + 0.4));
    css(subtitle, { transform: `translateX(${f2(-(1 - k) * 34)}px)`, clipPath: `inset(-30% 0 -30% ${f2((1 - k) * 100)}%)`, opacity: k > 0 ? '1' : '0' }); }
  cards.forEach((c, i) => {
    const k = E.outCubic(seg(t, T.cards[i], T.cards[i] + 0.36));
    css(c.d, { transform: `translateY(${f2((1 - k) * 70)}px)`, opacity: clamp(k * 2.5).toFixed(3) });
    const ik = E.inOutSine(seg(t, T.icons[0] + i * 0.08, T.icons[0] + i * 0.08 + 0.42));
    c.path.setAttribute('stroke-dasharray', '1 1'); c.path.setAttribute('stroke-dashoffset', (1 - ik).toFixed(4));
  });
  // the wink's glint: one ink star just past the outer end of the winking (screen-left) eye's brow, on the ting
  { const k = seg(t, T.ting - 0.03, T.ting + 0.34); const on = k > 0 && k < 1;
    sparkle.style.display = on ? '' : 'none';
    if (on) { const f = faceAt(t); const s = E.outBack(seg(k, 0, 0.4), 2.4) * (1 - E.inQuad(seg(k, 0.6, 1)));
      css(sparkle, { transform: `translate(${f2(f.x - 108 - 40)}px, ${f2(f.y - 64 - 40)}px) rotate(${f2(-40 * k)}deg) scale(${(0.56 * s).toFixed(3)})` }); } }
}

let lastShowB = null;
const AFTER_LIFT = 140;                 // the after has no captions: reframed higher behind the wipe's hidden cut (slide centre ≈ y 880)
const CAM_O = rigPt(SX + SW / 2, SY + SH / 2);   // = #cam transform-origin (the slide centre on the page: 540, 1019.15)
$('cam').style.transformOrigin = `${f2(CAM_O.x)}px ${f2(CAM_O.y)}px`;
// (the spin, flip and yank get shutter motion blur by sub-frame accumulation in src/shutter.mjs, after the render)
function outerTransform(S) { return `translate(${f2(S.tx)}px, ${f2(S.ty)}px) perspective(1800px) rotateY(${f2(S.ry)}deg) rotate(${f2(S.rz)}deg) scale(${S.sc.toFixed(4)})`; }
function seek(t) {
  if (POSTER) t = Number(Q.get('t') || 3.72);
  const w = wipe.at(t, CUES.wipe.t0);
  const inEnd = end.at(t, T.end);
  const showB = w.showB;
  $('cam').style.display = inEnd ? 'none' : '';
  if (showB !== lastShowB) {
    before.style.display = beforeOver.style.display = showB ? 'none' : '';
    after.style.display = afterOver.style.display = showB ? '' : 'none';
    thumbs.B.style.display = showB ? 'none' : ''; thumbs.A.style.display = showB ? '' : 'none';
    lastShowB = showB;
  }
  // camera: a slow creep, impact shakes (3 in the whole piece), then a real 7 % push on the winking face into the cut
  const face = faceAt(t);
  // (the after's creep starts at 1.0, not 1.035: in the ×1.1 rig that keeps the refreshed slide the same size as the before's
  // last frame, 1034 → 1070 px wide, instead of bleeding off both sides; the cut under the wipe's full cover hides the step)
  let cs = showB ? lerp(1.0, 1.035, E.inOutSine(seg(t, T.stand[0] + 0.2, T.push[0]))) : 1 + 0.035 * seg(t, 0, 7.0);
  let shx = 0, shy = 0;
  for (const [ti, amp] of impacts) { const d = t - ti; if (d > 0 && d < 0.3) { const a = amp * Math.exp(-d / 0.055); shx += Math.sin(d * 90) * a; shy += Math.cos(d * 77) * a; } }
  if (showB) shy -= AFTER_LIFT;          // the after is reframed higher behind the wipe's hidden cut (keeps its type off the action rail)
  if (showB && t > T.push[0]) {          // push about the face's on-screen point (it stays put, everything else grows away)
    const pk = 1 + 0.07 * E.inOutSine(seg(t, ...T.push));
    const fp = rigPt(SX + face.x, SY + face.y);
    const Fx = CAM_O.x + (fp.x - CAM_O.x) * cs + shx, Fy = CAM_O.y + (fp.y - CAM_O.y) * cs + shy;
    shx = pk * shx + (1 - pk) * (Fx - CAM_O.x); shy = pk * shy + (1 - pk) * (Fy - CAM_O.y); cs *= pk;
  }
  if (POSTER) { cs = 1.0; shy = 0; }     // the ×1.1 rig already frames the slide as the old poster camera did
  $('cam').style.transform = `translate(${f2(shx)}px, ${f2(shy)}px) scale(${cs.toFixed(5)})`;
  // the slide
  const S = slideTransforms(t);
  outer.style.transform = outerTransform(S);
  // contact shadow under the fainted slide (only while it lies flat)
  contact.style.opacity = !showB ? (clamp((S.rx - 35) / 30) * (1 - seg(t, CUES.wipe.cut - 0.01, CUES.wipe.cut))).toFixed(3) : '0';
  inner.style.transform = `perspective(1000px) rotateX(${f2(S.rx)}deg) scale(${(1 + S.sq * 0.45).toFixed(4)}, ${(1 - S.sq).toFixed(4)})`;
  const cp = checkerPath(t); inner.style.clipPath = cp || 'none';
  const backside = Math.cos(S.ry * Math.PI / 180) < 0;   // the flip's back face: a plain slide back, no mirrored type
  for (const e of [before, beforeOver, after, afterOver, eyes.el]) e.style.visibility = backside ? 'hidden' : '';
  if (backside) paper.style.background = '#DCDCD6'; else paper.style.background = showB ? C.paper : '#FBFBF8';
  if (!showB) renderBefore(t); else renderAfter(t);
  renderDust(t);
  // the eyes
  const cur = cursorState(t), look = lookAt2(t, cur, face);
  eyes.place(face.x, face.y);
  const tear = t < 3.62 ? 0 : t < 3.86 ? 0.3 * seg(t, 3.62, 3.86) : t < T.t_spin[0] ? 0.3 + 0.68 * E.inQuad(seg(t, 3.86, 4.2)) : 0;
  let P = exprAt(t, KEYS); const wk = winkK(t);
  if (wk > 0) { const sq = P.squash; P = blendPose(P, WINK, wk); P.squash = sq; }
  eyes.set({ expr: P, blink: blinkV(t), look, cross: look.cross, spin: (t - T.dizzy[0]) * 640, tear, scale: face.s,
    pupil: t >= T.clip_drop && t < T.t_spin[0] ? 1.12 : 1 });
  // the cursor
  cursor.style.display = cur.vis ? '' : 'none';
  if (cur.vis) cursor.style.transform = `translate(${f2(cur.x - 42)}px, ${f2(cur.y - 506)}px) scale(${(1 - 0.16 * cur.press).toFixed(3)})`;
  // toolbar "transitions" icon lights up when the cursor clicks it
  $('tbMagic').style.opacity = t >= 4.1 && t < T.faint ? '1' : '0.75';
  // captions (one at a time; the hook is on from frame 0 with no entrance)
  if (POSTER) { hook.at(0, 0, null, { instant: true }); capTr.at(-1, 0, 0); capTash.at(-1, 0, 0); }
  else {
    hook.at(t, 0, T.hook_out, { instant: true, out: 'cut' });
    capTr.at(t, T.cap_transitions[0], T.cap_transitions[1]);
    capTash.at(t, T.cap_tash[0], T.cap_tash[1], { out: 'cut' });
  }
  grain(grainCv, Math.round(t * 30), { amount: 22, scale: 2 });
}

boot({ duration: CUES.duration, seek });
