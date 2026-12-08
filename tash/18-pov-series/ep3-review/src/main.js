// EP03 v2 «التقييم السرّي» — a girl who did the whole group project fills the "confidential" peer evaluation on her phone:
// she types the truth about each teammate, deletes it, types something sweet, sends… and the screen pulls back: she has been
// sharing her screen in the group's video call the whole time. The teammates aren't upset; they just correct the details.
// Every visual is a pure function of t. Timing + copy: ./cues.json (written by build_cues.py; ../audio.py reads the same file).
// Layout keeps key text inside Instagram's safe band (y 220–1540, x < 940).
import { boot, clamp, lerp, E, css } from '/_system/motion/kit.js';
import { makeCaption, povFonts } from '/18-pov-series/common/index.js';
import { wordmarkSVG } from '/_system/brand/logo.mjs';

const CUES = await (await fetch(new URL('./cues.json', import.meta.url))).json();
const { T, copy: K } = CUES;
const $ = id => document.getElementById(id);
const seg = (t, a, b) => clamp((t - a) / (b - a));
const f2 = v => v.toFixed(2);
const GS = new Intl.Segmenter('ar', { granularity: 'grapheme' });
const graphemes = s => [...GS.segment(s)].map(x => x.segment);
const AR = s => s.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

await povFonts();
const allText = [K.portal, K.title, K.secret_note, K.field_label, K.course, K.deadline, K.next, ...K.names, ...K.honest, ...K.sweet, K.send, K.sent,
  K.call_title, K.banner, K.my_tile, ...K.say, K.hook, ...K.kb_rows, K.kb_space, '٠١٢٣٤٥٦٧٨٩:'].join(' ');
await Promise.all([
  document.fonts.load('800 76px "Alexandria"', allText), document.fonts.load('800 54px "Alexandria"', allText),
  document.fonts.load('700 68px "IBM Plex Sans Arabic"', allText), document.fonts.load('500 36px "IBM Plex Sans Arabic"', allText),
  document.fonts.load('600 32px "IBM Plex Sans Arabic"', allText), document.fonts.load('700 54px "IBM Plex Sans Arabic"', allText),
  document.fonts.load('500 46px "IBM Plex Sans Arabic"', allText),
]);

// ============================================================ phone: status bar + portal (static)
$('sbTime').textContent = K.clock;
$('sbIcons').innerHTML = `<g fill="#141B3D">
  <path d="M10 26 a22 22 0 0 1 34 0 l-4 4 a16 16 0 0 0 -26 0 z" opacity="0.9"/><path d="M18 33 a11 11 0 0 1 18 0 l-9 7 z"/>
  <rect x="64" y="12" width="64" height="28" rx="8" fill="none" stroke="#141B3D" stroke-width="4"/><rect x="70" y="18" width="40" height="16" rx="4"/>
  <rect x="131" y="21" width="5" height="10" rx="2"/></g>`;
$('portalName').textContent = K.portal;
$('course').textContent = K.course;
$('deadline').textContent = K.deadline;
$('title').textContent = K.title;
$('pill').innerHTML = `<svg width="30" height="34" viewBox="0 0 30 34"><rect x="3" y="14" width="24" height="18" rx="4" fill="#fff"/><path d="M8 15 V10 a7 7 0 0 1 14 0 V15" fill="none" stroke="#fff" stroke-width="4"/></svg><span></span>`;
$('pill').querySelector('span').textContent = K.secret_pill;
$('note').textContent = K.secret_note;
$('sendText').textContent = K.send;
$('sendIcon').innerHTML = `<svg width="52" height="52" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" fill="#fff"/><path d="M14 27 L22 35 L38 18" fill="none" stroke="#1F9D63" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const AV = ['#E2558F', '#13A89E'];          // avatar colours: دانة, شهد
const SPK = ['#FF8FBA', '#5FE0D3'];         // the same hues, lightened for the dark call (caption names + speaking rings)
const ARROW = `<svg width="30" height="26" viewBox="0 0 30 26"><path d="M28 13 H5 M13 4 L4 13 L13 22" fill="none" stroke="#2F5BEA" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const cards = K.names.map((nm, i) => {
  const c = document.createElement('div'); c.className = 'card';
  c.innerHTML = `<div class="av"></div><div class="nm"></div>${i === 0 ? `<div class="nx"><span></span>${ARROW}</div>` : ''}<div class="pg"></div><div class="lb"></div><div class="box"><div class="tx"><span class="t"></span><span class="caret"></span></div></div>`;
  c.querySelector('.av').textContent = K.initials[i]; c.querySelector('.av').style.background = AV[i];
  c.querySelector('.nm').textContent = nm; c.querySelector('.pg').textContent = K.progress[i];
  c.querySelector('.lb').textContent = K.field_label;
  if (i === 0) c.querySelector('.nx span').textContent = K.next;
  $('cards').appendChild(c);
  return { el: c, tx: c.querySelector('.t'), caret: c.querySelector('.caret') };
});

// keyboard (generic Arabic layout); keys flash on the key-click cues
const KEYS = [];
K.kb_rows.forEach((row, r) => {
  const d = document.createElement('div'); d.className = 'kr';
  row.split(' ').forEach(ch => { const k = document.createElement('div'); k.className = 'k'; k.textContent = ch; k.style.flex = '0 1 86px'; d.appendChild(k); KEYS.push(k); });
  if (r === 2) { const b = document.createElement('div'); b.className = 'k fn'; b.style.flex = '0 1 120px';
    b.innerHTML = `<svg width="46" height="34" viewBox="0 0 46 34" style="vertical-align:-6px"><path d="M14 3 H42 V31 H14 L3 17 Z" fill="none" stroke="#1B1D24" stroke-width="3.6" stroke-linejoin="round"/><path d="M22 11 L34 23 M34 11 L22 23" stroke="#1B1D24" stroke-width="3.6" stroke-linecap="round"/></svg>`;
    d.appendChild(b); KEYS.backspace = b; }
  $('kb').appendChild(d);
});
{ const d = document.createElement('div'); d.className = 'kr';
  const a = document.createElement('div'); a.className = 'k fn'; a.textContent = '١٢٣';
  const s = document.createElement('div'); s.className = 'k wide'; s.textContent = K.kb_space;
  const e = document.createElement('div'); e.className = 'k fn'; e.innerHTML = `<svg width="40" height="34" viewBox="0 0 40 34" style="vertical-align:-6px"><path d="M34 4 V18 H8 M15 10 L7 18 L15 26" fill="none" stroke="#1B1D24" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  d.appendChild(a); d.appendChild(s); d.appendChild(e); $('kb').appendChild(d); KEYS.space = s; }
const CLICKS = CUES.sfx.filter(c => c.sfx === 'click' && c.t < T.kb_down[0] && Math.abs(c.t - T.next_tap) > 0.01).map((c, i) => ({ t: c.t, k: (i * 7 + 3) % KEYS.length }));
const TICKS = CUES.sfx.filter(c => c.sfx === 'tick').map(c => c.t);

// the hook (the series caption style, black on the light portal)
const hook = makeCaption(K.hook, { y: 250, size: 62, maxWidth: 920, bg: '#0B0B0B', color: '#FFFFFF' });
$('captions').appendChild(hook.el);

// ============================================================ the call (static)
const PHONE_S = 0.40, PHONE_X = 540 - 1080 * PHONE_S / 2, PHONE_Y = 318, CROP = 240;   // shared screen: 432×672 at y 318–990
const myLabel = $('myLabel'); myLabel.textContent = K.my_tile;
css(myLabel, { right: f2(1080 - (PHONE_X + 1080 * PHONE_S) + 18) + 'px', top: f2(PHONE_Y + (1920 - CROP) * PHONE_S - 46 - 16) + 'px' });
$('callTitle').textContent = K.call_title;
$('bannerText').textContent = K.banner;
const MIC = `<svg width="32" height="42" viewBox="0 0 34 44"><rect x="10" y="3" width="14" height="24" rx="7" fill="#F5F5F7"/><path d="M4 21 a13 13 0 0 0 26 0 M17 34 V41 M10 41 H24" fill="none" stroke="#F5F5F7" stroke-width="3.6" stroke-linecap="round"/></svg>`;
const TILE_Y = 1014;
const tiles = K.names.map((nm, i) => {
  const d = document.createElement('div'); d.className = 'tile';
  d.innerHTML = `<div class="ring"></div><div class="av"></div><div class="nm"></div><div class="mic">${MIC}</div>`;
  d.querySelector('.av').textContent = K.initials[i]; d.querySelector('.av').style.background = AV[i];
  d.querySelector('.nm').textContent = nm;
  d.querySelector('.ring').style.borderColor = SPK[i];
  css(d, { left: (i === 0 ? 552 : 138) + 'px', top: TILE_Y + 'px' });   // RTL: the first teammate on the right
  $('tiles').appendChild(d);
  return { el: d, ring: d.querySelector('.ring') };
});
const SAY_Y = [1248, 1350];
const says = K.say.map((s, i) => {
  const d = document.createElement('div'); d.className = 'say';
  const b = document.createElement('b'); b.textContent = K.names[i] + ': '; b.style.color = SPK[i];
  d.appendChild(b); d.appendChild(document.createTextNode(s));
  d.style.top = SAY_Y[i] + 'px';
  $('says').appendChild(d);
  return d;
});
// the small TASH mark, top-left corner (ink on the light portal, paper on the dark call); it fades in as the hook leaves
$('cornerInk').innerHTML = wordmarkSVG({ width: 100, body: '#141B3D', dot: '#C6FF00' });
$('cornerPaper').innerHTML = wordmarkSVG({ width: 100, body: '#F5F5E9', dot: '#C6FF00' });

// ============================================================ helpers
// what the field shows on card i at time t: a typed / deleted prefix of the honest line, then the sweet line
const PLAN = [
  { honest: graphemes(K.honest[0]), sweet: graphemes(K.sweet[0]), type: T.type1, del: T.del1, type2: T.type2 },
  { honest: graphemes(K.honest[1]), sweet: graphemes(K.sweet[1]), type: T.type3, del: T.del3, type2: T.type4 },
];
function field(i, t) {
  const p = PLAN[i];
  if (t < p.type[0]) return { s: '', busy: false };
  if (t < p.type[1]) return { s: p.honest.slice(0, Math.max(1, Math.ceil(seg(t, ...p.type) * p.honest.length))).join(''), busy: true };
  if (t < p.del[0]) return { s: p.honest.join(''), busy: false };
  if (t < p.del[1]) return { s: p.honest.slice(0, Math.floor((1 - seg(t, ...p.del)) * p.honest.length)).join(''), busy: true };
  if (t < p.type2[0]) return { s: '', busy: false };
  if (t < p.type2[1]) return { s: p.sweet.slice(0, Math.max(1, Math.ceil(seg(t, ...p.type2) * p.sweet.length))).join(''), busy: true };
  return { s: p.sweet.join(''), busy: false };
}
const blinkOn = t => ((t % 1.0) + 1.0) % 1.0 < 0.56;
function touchAt(t, tap, x, y) {   // the screen-recording touch dot: grows into the tap, fades after it
  if (t < tap - 0.12 || t >= tap + 0.24) return false;
  const k = E.outCubic(seg(t, tap - 0.12, tap)), o = 1 - seg(t, tap + 0.06, tap + 0.24);
  css($('touch'), { display: 'block', left: f2(x - 75) + 'px', top: f2(y - 75) + 'px', transform: `scale(${(0.55 + 0.45 * k).toFixed(3)})`, opacity: o.toFixed(3) });
  return true;
}
let pillPlaced = false;

// ============================================================ seek
function seek(t) {
  if (!pillPlaced) { const tw = $('title').getBoundingClientRect().width; $('pill').style.right = f2(80 + tw + 26) + 'px'; pillPlaced = true; }

  // ---- portal lines that sit behind the hook appear when it leaves
  const pk = seg(t, T.hook[1], T.hook[1] + 0.2);
  $('course').style.opacity = pk.toFixed(3); $('deadline').style.opacity = pk.toFixed(3);

  // ---- cards: «التالي» tap, then card 1 out to the right and card 2 in from the left (RTL "next")
  const sw = E.inOutCubic(seg(t, ...T.swipe));
  let shake = 0;
  if (t >= T.shake[0] && t < T.shake[1]) { const k = seg(t, ...T.shake); shake = Math.sin(2 * Math.PI * 24 * (t - T.shake[0])) * 16 * (1 - k); }
  css(cards[0].el, { transform: `translateX(${f2(sw * 1120)}px)`, display: sw >= 1 ? 'none' : 'block' });
  css(cards[1].el, { transform: `translateX(${f2((sw - 1) * 1120 + shake)}px)`, display: sw <= 0 ? 'none' : 'block' });
  cards.forEach((c, i) => {
    const f = field(i, t);
    if (c.tx.textContent !== f.s) c.tx.textContent = f.s;
    const active = i === 0 ? t < T.swipe[1] : t >= T.swipe[0];
    const typing = f.busy || (i === 1 && t >= T.shake[0] && t < T.type4[1]);
    c.caret.style.opacity = active && t < T.kb_down[0] && (typing || blinkOn(t)) ? '1' : '0';
  });

  // ---- keyboard: key flashes on each click / backspace cue; slides away before the send tap
  const kbK = E.inOutCubic(seg(t, ...T.kb_down));
  css($('kb'), { transform: kbK > 0 ? `translateY(${f2(kbK * 650)}px)` : 'none', display: kbK >= 1 ? 'none' : 'block' });
  const hit = CLICKS.find(c => t >= c.t - 0.01 && t < c.t + 0.07);
  KEYS.forEach((k, i) => { const on = !!hit && hit.k === i; if (k.classList.contains('on') !== on) k.classList.toggle('on', on); });
  const bs = TICKS.some(x => t >= x - 0.01 && t < x + 0.05);
  if (KEYS.backspace.classList.contains('on') !== bs) KEYS.backspace.classList.toggle('on', bs);

  // ---- touches: «التالي» chip, then «إرسال»
  if (!touchAt(t, T.next_tap, 60 + 52 + 98, 680 + 58 + 33) && !touchAt(t, T.tap, 540, 1296 + 65)) $('touch').style.display = 'none';
  const sent = t >= T.sent;
  const press = t >= T.tap - 0.03 && t < T.sent ? 1 : 0;
  css($('sendBtn'), { background: sent ? '#1F9D63' : press ? '#2349C4' : '#2F5BEA', transform: press ? 'scale(0.97)' : 'none' });
  const want = sent ? K.sent : K.send;
  if ($('sendText').textContent !== want) $('sendText').textContent = want;
  $('sendIcon').style.display = sent ? 'block' : 'none';

  // ---- the reveal: the phone screen shrinks (cropped to its content) into the shared-screen tile of the group call
  const rk = E.inOutCubic(seg(t, ...T.reveal));
  const s = lerp(1, PHONE_S, rk);
  css($('phoneWrap'), { transform: rk > 0 ? `translate(${f2(lerp(0, PHONE_X, rk))}px, ${f2(lerp(0, PHONE_Y, rk))}px) scale(${s.toFixed(4)})` : 'none' });
  css($('phone'), { clipPath: rk > 0 ? `inset(0 0 ${f2(rk * CROP)}px 0 round ${f2(rk * 100)}px)` : 'none' });
  const ringK = seg(t, T.reveal[0] + 0.25, T.reveal[1]);
  css($('shareRing'), { height: f2(1920 - rk * CROP) + 'px', borderWidth: f2(ringK * 9 / s) + 'px', borderRadius: f2(rk * 100) + 'px' });
  const callO = seg(t, T.reveal[0], T.reveal[0] + 0.35);
  $('call').style.opacity = callO.toFixed(3);
  // call timer: ٤٧:١٢ at the reveal, ticking in real time (Arabic-Indic digits, like the rest of the phone)
  const sec = T.reveal[0] < t ? Math.floor(t - T.reveal[0]) : 0, tot = K.call_timer0[0] * 60 + K.call_timer0[1] + sec;
  const tm = AR(`${String(Math.floor(tot / 60)).padStart(2, '0')}:${String(tot % 60).padStart(2, '0')}`);
  if ($('callTimer').textContent !== tm) $('callTimer').textContent = tm;
  // banner slam (painted above the shrinking phone)
  const bn = $('banner');
  if (t >= T.banner) { const k = seg(t, T.banner, T.banner + 0.22); css(bn, { display: 'flex', opacity: Math.min(clamp(k * 4), callO).toFixed(3), transform: `translateX(-50%) scale(${lerp(1.5, 1, E.outBack(k, 1.4)).toFixed(4)})` }); }
  else bn.style.display = 'none';
  // tiles, «شاشتك» label, speaking rings
  tiles.forEach((tl, i) => {
    const k = E.outBack(seg(t, T.reveal[1] - 0.25 + i * 0.08, T.reveal[1] + 0.05 + i * 0.08), 1.3);
    css(tl.el, { opacity: clamp(k * 3).toFixed(3), transform: `scale(${lerp(0.85, 1, k).toFixed(4)})` });
    const t0 = i === 0 ? T.say1 : T.say2, t1 = i === 0 ? T.say2 - 0.05 : CUES.duration;
    const talk = t >= t0 && t < t1 ? (t - t0 < 1.4 ? 0.55 + 0.45 * Math.abs(Math.sin((t - t0) * 9.5)) : 1) : 0;
    tl.ring.style.opacity = talk.toFixed(3);
  });
  const lk = seg(t, T.reveal[1] - 0.1, T.reveal[1] + 0.15);
  css(myLabel, { display: lk > 0 ? 'block' : 'none', opacity: lk.toFixed(3) });
  // the corrections (live captions)
  says.forEach((d, i) => {
    const t0 = i === 0 ? T.say1 : T.say2;
    if (t < t0) { d.style.display = 'none'; return; }
    const k = seg(t, t0, t0 + 0.2);
    css(d, { display: 'block', opacity: clamp(k * 4).toFixed(3), transform: `translateX(-50%) scale(${lerp(0.7, 1, E.outBack(k, 1.8)).toFixed(4)})` });
  });

  // ---- corner mark
  $('corner').style.opacity = seg(t, ...T.mark_in).toFixed(3);
  $('cornerInk').style.opacity = (1 - callO).toFixed(3); $('cornerPaper').style.opacity = callO.toFixed(3);

  // ---- hook (instant from frame 0; pops out as «التالي» is tapped)
  hook.at(t, 0, T.hook[1], { instant: true, out: 'pop' });
}

window.EP3R = { cues: CUES, field, hook: { lines: hook.lines, size: hook.size, bottom: hook.bottom } };
boot({ duration: CUES.duration, seek });
