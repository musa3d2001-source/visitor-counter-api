// POV series — native-TikTok-style caption: black bold Arabic on a white rounded box, RTL, centred, max 2 lines.
// Each line gets its own box hugging the line width; the boxes merge with rounded convex/concave corners
// (the platform's "text with background" look). Lines are real DOM text (Chromium shapes the Arabic); the text is
// broken between WORDS only and rendered exactly as given (line 1 + ' ' + line 2 === text).
//
//   await povFonts();                                   // once, before making captions / end cards (measuring needs fonts)
//   const cap = makeCaption('POV: انت لابتوب طالب', { y: 300 });
//   root.appendChild(cap.el);
//   seek(t) => cap.at(t, 0, 2.1, { instant: true })      // the hook: fully on screen from frame 0, no animation
//              cap2.at(t, 2.1, 4.0)                       // pop-in with a tiny overshoot, quick pop-out at tOut
import { clamp, lerp, E, css } from '/_system/motion/kit.js';

const NS = 'http://www.w3.org/2000/svg';
export const FONT = {
  plex: '"IBM Plex Sans Arabic", "Alexandria", sans-serif',
  alexandria: '"Alexandria", "IBM Plex Sans Arabic", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
};

/** Load every face the kit uses (call once and await it before makeCaption / makeEndcard; pass it to boot's ready too). */
export async function povFonts() {
  const specs = ['700 60px "IBM Plex Sans Arabic"', '600 44px "IBM Plex Sans Arabic"', '500 40px "IBM Plex Sans Arabic"',
    '400 40px "IBM Plex Sans Arabic"', '800 90px "Alexandria"', '700 60px "Alexandria"', '600 24px "JetBrains Mono"', '500 36px "JetBrains Mono"'];
  await Promise.all(specs.map(f => document.fonts.load(f, 'طشّ ابتثجحخ abc ٠١٢٣ @.')));
  await document.fonts.ready;
}

/** Outline of a vertical stack of centred rows [{w, y0, y1}] with radius r: convex outer corners, concave inner steps. */
export function stackPath(rows, cx, r) {
  const f = v => (Math.round(v * 10) / 10).toString();
  const n = rows.length, Rx = i => cx + rows[i].w / 2, Lx = i => cx - rows[i].w / 2;
  const top = rows[0].y0, bot = rows[n - 1].y1;
  const r0 = Math.min(r, (rows[0].y1 - rows[0].y0) / 2), rn = Math.min(r, (rows[n - 1].y1 - rows[n - 1].y0) / 2);
  let d = `M${f(Lx(0) + r0)},${f(top)} L${f(Rx(0) - r0)},${f(top)} A${f(r0)},${f(r0)} 0 0 1 ${f(Rx(0))},${f(top + r0)}`;
  for (let i = 0; i < n - 1; i++) {           // right side, going down
    const yb = rows[i].y1, a = Rx(i), b = Rx(i + 1), dd = b - a;
    if (Math.abs(dd) < 1) continue;
    const rr = Math.min(r, Math.abs(dd) / 2);
    if (dd > 0) d += ` L${f(a)},${f(yb - rr)} A${f(rr)},${f(rr)} 0 0 0 ${f(a + rr)},${f(yb)} L${f(b - rr)},${f(yb)} A${f(rr)},${f(rr)} 0 0 1 ${f(b)},${f(yb + rr)}`;
    else d += ` L${f(a)},${f(yb - rr)} A${f(rr)},${f(rr)} 0 0 1 ${f(a - rr)},${f(yb)} L${f(b + rr)},${f(yb)} A${f(rr)},${f(rr)} 0 0 0 ${f(b)},${f(yb + rr)}`;
  }
  d += ` L${f(Rx(n - 1))},${f(bot - rn)} A${f(rn)},${f(rn)} 0 0 1 ${f(Rx(n - 1) - rn)},${f(bot)} L${f(Lx(n - 1) + rn)},${f(bot)} A${f(rn)},${f(rn)} 0 0 1 ${f(Lx(n - 1))},${f(bot - rn)}`;
  for (let i = n - 1; i > 0; i--) {           // left side, going up
    const yb = rows[i].y0, a = Lx(i), b = Lx(i - 1), dd = a - b;   // dd > 0: the row above is wider
    if (Math.abs(dd) < 1) continue;
    const rr = Math.min(r, Math.abs(dd) / 2);
    if (dd > 0) d += ` L${f(a)},${f(yb + rr)} A${f(rr)},${f(rr)} 0 0 0 ${f(a - rr)},${f(yb)} L${f(b + rr)},${f(yb)} A${f(rr)},${f(rr)} 0 0 1 ${f(b)},${f(yb - rr)}`;
    else d += ` L${f(a)},${f(yb + rr)} A${f(rr)},${f(rr)} 0 0 1 ${f(a + rr)},${f(yb)} L${f(b - rr)},${f(yb)} A${f(rr)},${f(rr)} 0 0 0 ${f(b)},${f(yb - rr)}`;
  }
  d += ` L${f(Lx(0))},${f(top + r0)} A${f(r0)},${f(r0)} 0 0 1 ${f(Lx(0) + r0)},${f(top)} Z`;
  return d;
}

/** Break text into ≤ maxLines lines (between words only; '\n' forces a break) at a font size; returns {lines, widths}. */
function measure(text, o, size) {
  const probe = document.createElement('div');
  css(probe, { position: 'absolute', left: '-4000px', top: '0', visibility: 'hidden', direction: 'rtl', textAlign: 'center',
    fontFamily: FONT[o.font] || o.font, fontWeight: String(o.weight), fontSize: size + 'px', lineHeight: (size * o.lineHeight) + 'px',
    width: (o.maxWidth - 2 * o.padX) + 'px', whiteSpace: 'normal', letterSpacing: '0', textWrap: o.balance ? 'balance' : 'wrap' });
  document.body.appendChild(probe);
  const paras = text.split('\n'), words = [];
  paras.forEach((p, pi) => {
    p.split(' ').forEach((w, wi, arr) => {
      const s = document.createElement('span'); s.textContent = w; probe.appendChild(s); words.push({ w, s, para: pi });
      if (wi < arr.length - 1) probe.appendChild(document.createTextNode(' '));
    });
    if (pi < paras.length - 1) probe.appendChild(document.createElement('br'));
  });
  const lines = [];
  let cur = null, lastTop = null, lastPara = -1;
  for (const it of words) {
    const top = Math.round(it.s.getBoundingClientRect().top);
    if (cur && (Math.abs(top - lastTop) < size * 0.5) && it.para === lastPara) cur.push(it.w);
    else { cur = [it.w]; lines.push(cur); }
    lastTop = top; lastPara = it.para;
  }
  const texts = lines.map(l => l.join(' '));
  probe.textContent = ''; css(probe, { width: 'auto', whiteSpace: 'nowrap' });
  const widths = texts.map(tx => { probe.textContent = tx; return probe.getBoundingClientRect().width; });
  probe.remove();
  return { lines: texts, widths };
}

/**
 * makeCaption(text, opts) → { el, at(t, tIn, tOut, {instant, out}), lines, size, w, h, top, bottom }
 * opts: x (centre, 540), y (TOP of the box, default 260 — keep ≥ 240), maxWidth (box, 880), size (62), minSize (48),
 *       maxLines (2), font ('plex' | 'alexandria' | CSS family), weight (700), bg ('#FFFFFF'), color ('#0B0B0B'),
 *       radius (22), padX (28), padY (16), lineHeight (1.34), balance (true), dy (px nudge of the text, default 0),
 *       popIn (0.2 s), popOut (0.1 s), from (start scale 0.62), overshoot (outBack s, 2.0), origin ('50% 50%')
 */
export function makeCaption(text, opts = {}) {
  const o = { x: 540, y: 260, maxWidth: 880, size: 62, minSize: 48, maxLines: 2, font: 'plex', weight: 700, bg: '#FFFFFF', color: '#0B0B0B',
    radius: 22, padX: 28, padY: 16, lineHeight: 1.34, balance: true, dy: 0, popIn: 0.2, popOut: 0.1, from: 0.62, overshoot: 2.0, origin: '50% 50%', ...opts };
  let size = o.size, m = measure(text, o, size);
  while (m.lines.length > o.maxLines && size > o.minSize) { size -= 2; m = measure(text, o, size); }
  if (m.lines.length > o.maxLines) console.warn(`caption: "${text}" needs ${m.lines.length} lines at ${size}px`);
  if (m.lines.join(' ') !== text.replace(/\n/g, ' ')) console.error('caption: line split changed the text', m.lines, text);

  const pitch = Math.round(size * o.lineHeight), n = m.lines.length;
  const H = n * pitch + 2 * o.padY;
  const rowW = m.widths.map(w => Math.ceil(w + 2 * o.padX));
  const W = Math.max(...rowW);
  const rows = rowW.map((w, i) => ({ w, y0: i === 0 ? 0 : o.padY + i * pitch, y1: i === n - 1 ? H : o.padY + (i + 1) * pitch }));

  const el = document.createElement('div');
  css(el, { position: 'absolute', left: (o.x - W / 2).toFixed(1) + 'px', top: o.y + 'px', width: W + 'px', height: H + 'px',
    transformOrigin: o.origin, display: 'none', willChange: 'transform, opacity' });
  el.className = 'pov-caption';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  css(svg, { position: 'absolute', left: '0', top: '0', overflow: 'visible' });
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', stackPath(rows, W / 2, o.radius)); path.setAttribute('fill', o.bg);
  svg.appendChild(path); el.appendChild(svg);
  m.lines.forEach((tx, i) => {
    const d = document.createElement('div');
    d.textContent = tx; d.dir = 'rtl'; d.lang = 'ar';
    css(d, { position: 'absolute', left: '0', width: W + 'px', top: (o.padY + i * pitch + o.dy) + 'px', height: pitch + 'px', lineHeight: pitch + 'px',
      textAlign: 'center', whiteSpace: 'nowrap', direction: 'rtl', fontFamily: FONT[o.font] || o.font, fontWeight: String(o.weight),
      fontSize: size + 'px', color: o.color, letterSpacing: '0' });
    el.appendChild(d);
  });

  /** Render at time t. Visible from tIn to tOut (+ popOut). instant: no entrance animation. out: 'pop' | 'cut' | 'none'. */
  function at(t, tIn, tOut = null, { instant = false, out = 'pop' } = {}) {
    const end = tOut == null ? Infinity : tOut + (out === 'pop' ? o.popOut : 0);
    if (t < tIn || t >= end || (out === 'cut' && tOut != null && t >= tOut)) { if (el.style.display !== 'none') el.style.display = 'none'; return false; }
    let s = 1, op = 1;
    if (!instant) { const k = clamp((t - tIn) / o.popIn); s = lerp(o.from, 1, E.outBack(k, o.overshoot)); op = clamp((t - tIn) / 0.05); }
    if (tOut != null && out === 'pop' && t >= tOut) { const k = E.inQuad(clamp((t - tOut) / o.popOut)); s *= lerp(1, 0.84, k); op *= 1 - k; }
    css(el, { display: 'block', transform: s === 1 ? 'none' : `scale(${s.toFixed(4)})`, opacity: op.toFixed(3) });
    return true;
  }
  return { el, at, lines: m.lines, size, w: W, h: H, top: o.y, bottom: o.y + H, x: o.x };
}
