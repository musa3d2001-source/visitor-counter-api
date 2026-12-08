// EP2 LOCAL VARIANT of /18-pov-series/common/endcard.js (the kit file is untouched).
// Changes: (1) the stack order puts the sub chip («للطلاب») directly UNDER the wordmark (wm → sub → hero → service → cta →
// handles), as the EP2 spec asks («طشّ wordmark with «للطلاب» under it»). Imports and the cue JSON resolve to the kit by
// absolute URL. (2) 7 Dec fix: «للطلاب» chip paper/smoke instead of lime; hero words start on the snap with a 0.04 s stagger.
// (3) 7 Dec, owner notes: a «واتساب:» row is the FIRST contact row (Paper label = the main contact), above the two handles.
// The number is NEVER in this repo: it is read at runtime from the git-ignored /18-pov-series/common/contact.local.json
// ({"whatsapp_display": "…"}); if that file is missing, unreadable or malformed the row is skipped and the stack re-centres.
// Same validation and timing as the kit's own WhatsApp row (common/endcard.js), so the episodes match.
// (4) 7 Dec, review 2: the CTA pill has 10 px more top padding (2 px more bottom) so the shadda of «دزّ» no longer touches the
// pill's top edge.
// Everything else (timing, handles, animation, safe-zone self-check) is the kit's code.
// POV series — END CARD (ink, ~2.2 s, loop-friendly: no fade, the last frame is a held composed frame).
// Stack (centred): طشّ wordmark (its lime dots type once, then the body wipes right→left and slams; shadda lands)
// → hero line (Alexandria 800, paper, one lime word) → optional sub chip (e.g. «للطلاب») → service line
// → «دزّ لنا بالخاص» lime pill → the two handles (Arabic label right, handle an LTR isolate with U+200E before @).
// Timing lives in ./endcard-cues.json (shared with sfx.py sonic_logo_pov()).
//
//   await povFonts();
//   const end = makeEndcard({ hero: 'شغلك يستاهل يلمع', heroLimeWord: 'يلمع', service: 'عروض، تقارير، بوسترات', sub: 'للطلاب' });
//   root.appendChild(end.el);
//   seek(t) => end.at(t, T_END)          // hidden before T_END; τ = t − T_END
import * as LOGO from '/_system/brand/logo.mjs';
import { clamp, lerp, E, css, spring } from '/_system/motion/kit.js';
import { FONT } from '/18-pov-series/common/caption.js';

export const EC = await (await fetch('/18-pov-series/common/endcard-cues.json')).json();
export const HANDLES = Object.freeze({
  ig: { label: 'إنستقرام:', handle: '‎@tash.creative.kw' },   // «إنستقرام: ‎@tash.creative.kw»
  tt: { label: 'تيك توك:', handle: '‎@tash.creative' },        // «تيك توك: ‎@tash.creative»
});
// «واتساب: ‎<number>»: the label is fixed here; the number comes from the git-ignored contact.local.json at runtime
// (Latin digits and spaces only, e.g. «#### ####»). null when the file is missing, unreadable or malformed (no row, no error).
export const WHATSAPP_LABEL = 'واتساب:';
export const CONTACT = await (async () => {
  try {
    const r = await fetch('/18-pov-series/common/contact.local.json', { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    const d = typeof j?.whatsapp_display === 'string' ? j.whatsapp_display.trim().replace(/\s+/g, ' ') : '';
    return /^[0-9][0-9 ]{4,22}[0-9]$/.test(d) ? Object.freeze({ whatsapp_display: d }) : null;
  } catch { return null; }
})();
const C = { ink: '#0B0B0B', paper: '#F5F5E9', lime: '#C6FF00', smoke: '#8E9088', char: '#1A1A18', line: '#2C2C29' };
const NS = 'http://www.w3.org/2000/svg';
const SAFE = { top: 236, bottom: 1500, railX: 930, railY: 900 };
let UID = 0;
const DOT_BIG = 2.1;   // typing row scale before the snap
const T_WA = +(EC.handles[0] - (EC.handles[1] - EC.handles[0])).toFixed(3);   // WhatsApp row rises one stagger before the handles

function div(parent, styles = {}, text = null) {
  const d = document.createElement('div'); css(d, { position: 'absolute', ...styles });
  if (text != null) d.textContent = text;
  parent.appendChild(d); return d;
}
function shrinkTo(el, maxW, minPx) {  // font shrink until the element fits maxW (never letter-spacing)
  let fs = parseFloat(el.style.fontSize);
  while (el.offsetWidth > maxW && fs > minPx) { fs -= 1; el.style.fontSize = fs + 'px'; }
  return fs;
}

/**
 * makeEndcard(params) → { el, at(t, t0), render(τ), cues(t0), duration, layout }
 * params: hero (string, ≤ 2 lines), heroLimeWord (a word or phrase inside hero, coloured lime), service (string),
 *         cta (default «دزّ لنا بالخاص»), sub (chip text, optional), small (corner label, Latin mono, optional),
 *         logoW (px, 380), cy (stack centre y, 860), heroSize (px, 92), duration (s, EC.duration)
 */
export function makeEndcard(p = {}) {
  const o = { hero: '', heroLimeWord: null, service: '', cta: 'دزّ لنا بالخاص', sub: null, small: null, logoW: 380, cy: 860, heroSize: 92,
    duration: EC.duration, ...p };
  const root = document.createElement('div');
  css(root, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', overflow: 'hidden', background: C.ink, display: 'none' });
  root.className = 'pov-endcard';
  const card = div(root, { left: '0', top: '0', width: '1080px', height: '1920px', transformOrigin: `540px ${o.cy}px` });

  // ---- elements (measured, then stacked) -------------------------------------------------------
  const hero = div(card, { left: '0', top: '0', width: '1080px', textAlign: 'center', direction: 'rtl', fontFamily: FONT.alexandria,
    fontWeight: '800', fontSize: o.heroSize + 'px', lineHeight: '1.28', color: C.paper, letterSpacing: '0', textWrap: 'balance' });
  hero.dir = 'rtl'; hero.lang = 'ar';
  const heroIn = div(hero, { position: 'relative', display: 'inline-block', maxWidth: '900px', textWrap: 'balance' });
  const limeSet = new Set((o.heroLimeWord || '').split(/\s+/).filter(Boolean));
  const heroWords = o.hero.split(' ').map((w, i, arr) => {
    const s = document.createElement('span'); s.textContent = w;
    css(s, { display: 'inline-block', color: limeSet.has(w) ? C.lime : C.paper, willChange: 'transform, opacity, filter' });
    heroIn.appendChild(s); if (i < arr.length - 1) heroIn.appendChild(document.createTextNode(' '));
    return s;
  });
  if (o.heroLimeWord && ![...limeSet].every(w => o.hero.split(' ').includes(w))) console.warn('endcard: heroLimeWord not found as whole word(s) in hero', o.heroLimeWord);

  // EP2 FIX (7 Dec): the «للطلاب» chip is paper on a smoke rim, not lime, so the hero's lime word and the CTA stay the only lime signals
  const sub = o.sub ? div(card, { left: '0', top: '0', display: 'inline-flex', alignItems: 'center', borderRadius: '999px', color: C.paper,
    fontFamily: FONT.alexandria, fontWeight: '800', fontSize: '50px', lineHeight: '1', padding: '0.24em 0.64em 0.28em', whiteSpace: 'nowrap',
    boxShadow: `inset 0 0 0 3px ${C.smoke}`, direction: 'rtl', letterSpacing: '0' }, o.sub) : null;
  if (sub) { sub.dir = 'rtl'; sub.lang = 'ar'; }

  const service = o.service ? div(card, { left: '0', top: '0', width: '1080px', textAlign: 'center', direction: 'rtl', fontFamily: FONT.plex,
    fontWeight: '500', fontSize: '44px', lineHeight: '1.42', color: C.paper, letterSpacing: '0' }) : null;
  let serviceIn = null;
  if (service) { service.dir = 'rtl'; service.lang = 'ar'; serviceIn = div(service, { position: 'relative', display: 'inline-block', maxWidth: '780px', textWrap: 'balance' }, o.service); }

  // EP2 FIX (7 Dec, review 2): +10 px top / +2 px bottom padding. With the kit's '0.3em 0.9em 0.44em' (lineHeight 1) the
  // shadda of «دزّ» poked through the pill's top edge (ink from 1 px above the lime, so the diacritic broke the outline). Now
  // 9.5 px of lime sits above it (descenders 14.5 px above the bottom; pill 76 -> 88 px). The font size (shrunk to fit 760 px
  // wide) does not change: only the vertical padding grows, and the stack re-centres on cy.
  const cta = div(card, { left: '0', top: '0', display: 'inline-flex', alignItems: 'center', borderRadius: '999px', background: C.lime, color: C.ink,
    fontFamily: FONT.alexandria, fontWeight: '800', fontSize: '52px', lineHeight: '1', padding: 'calc(0.3em + 10px) 0.9em calc(0.44em + 2px)',
    whiteSpace: 'nowrap', direction: 'rtl', letterSpacing: '0' }, o.cta);
  cta.dir = 'rtl'; cta.lang = 'ar';

  const handleRow = (h, labelColor = C.smoke, secret = false) => {
    const row = div(card, { left: '0', top: '0', whiteSpace: 'nowrap', direction: 'rtl', lineHeight: '1.3' });
    row.dir = 'rtl';
    const lab = document.createElement('span'); lab.textContent = h.label; lab.lang = 'ar';
    css(lab, { fontFamily: FONT.plex, fontWeight: '500', fontSize: '38px', color: labelColor, letterSpacing: '0' });
    const hd = document.createElement('bdi'); hd.dir = 'ltr'; hd.textContent = h.handle;
    css(hd, { fontFamily: FONT.mono, fontWeight: '500', fontSize: '36px', color: C.paper, letterSpacing: '0', unicodeBidi: 'isolate', marginRight: '0.3em' });
    row.append(lab, document.createTextNode(' '), hd);
    const want = `${h.label} ${h.handle}`;
    if (row.textContent !== want) console.error('endcard: handle text mismatch', ...(secret ? [h.label] : [row.textContent, want]));   // never log the number
    return row;
  };
  // WhatsApp first (the main contact: Paper label instead of Smoke), then the two handles
  const waRow = CONTACT ? handleRow({ label: WHATSAPP_LABEL, handle: '\u200E' + CONTACT.whatsapp_display }, C.paper, true) : null;
  const igRow = handleRow(HANDLES.ig), ttRow = handleRow(HANDLES.tt);

  const small = o.small ? div(card, { left: '72px', top: SAFE.top + 'px', fontFamily: FONT.mono, fontWeight: '600', fontSize: '22px',
    letterSpacing: '.24em', textTransform: 'uppercase', color: C.smoke, direction: 'ltr', whiteSpace: 'nowrap' }, o.small) : null;

  // wordmark (from the brand builder) — body clipped for the right→left wipe, dots drawn separately so they can type
  const s = o.logoW / LOGO.VB.w, logoH = LOGO.VB.h * s;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1080 1920'); svg.setAttribute('width', 1080); svg.setAttribute('height', 1920);
  css(svg, { position: 'absolute', left: '0', top: '0', overflow: 'visible' });
  card.appendChild(svg);
  const uid = 'pov-ec-' + (++UID);
  svg.innerHTML = `<defs><clipPath id="${uid}-wipe"><rect class="wipe" x="0" y="-400" width="${LOGO.VB.w}" height="${LOGO.VB.h + 800}"/></clipPath></defs>
    <g class="shake"><g class="logo"><g class="body" clip-path="url(#${uid}-wipe)">${LOGO.wordmarkInner({ body: C.paper, dot: 'none', ids: false })}</g></g><g class="dots"></g></g>`;
  const logoG = svg.querySelector('.logo'), bodyG = svg.querySelector('.body'), wipeR = svg.querySelector('.wipe'), shakeG = svg.querySelector('.shake');
  bodyG.querySelectorAll('circle').forEach(c => c.remove());           // dots are ours
  const shaddaG = bodyG.querySelectorAll('g')[1];                       // wordmarkInner order: body, shadda, dots
  const shaddaBase = shaddaG.getAttribute('transform');
  const dotEls = LOGO.dots().map(() => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('fill', C.lime); svg.querySelector('.dots').appendChild(c); return c; });

  // ---- measure + stack ------------------------------------------------------------------------
  document.body.appendChild(root); root.style.visibility = 'hidden'; root.style.display = 'block';
  if (serviceIn) shrinkTo(serviceIn, 780, 34);
  shrinkTo(cta, 760, 40);
  const heroH = heroIn.offsetHeight, subH = sub ? sub.offsetHeight : 0, servH = serviceIn ? serviceIn.offsetHeight : 0;
  const ctaH = cta.offsetHeight, rowH = igRow.offsetHeight;
  const GAP = { wm: 70, wmSub: 30, sub: 52, hero: 34, service: 50, cta: 50, rows: 8 };   // EP2: wm → sub → hero
  const heroGap = Math.round(GAP.hero * Math.max(1, o.heroSize / 92));                    // a bigger hero gets more air below it
  const parts = sub ? [['wm', logoH, GAP.wmSub], ['sub', subH, GAP.sub]] : [['wm', logoH, GAP.wm]];
  parts.push(['hero', heroH, heroGap]);
  if (service) parts.push(['service', servH, GAP.service]);
  parts.push(['cta', ctaH, GAP.cta]);
  if (waRow) parts.push(['wa', waRow.offsetHeight, GAP.rows]);
  parts.push(['ig', rowH, GAP.rows], ['tt', rowH, 0]);
  const total = parts.reduce((a, [, h, g]) => a + h + g, 0);
  let y = Math.max(SAFE.top + 40, o.cy - total / 2);
  const Y = {};
  for (const [k, h, g] of parts) { Y[k] = y; y += h + g; }
  const lx = (1080 - o.logoW) / 2, ly = Y.wm;
  logoG.setAttribute('transform', `translate(${lx.toFixed(1)} ${ly.toFixed(1)}) scale(${s.toFixed(5)})`);
  const dotPos = LOGO.dots().map(d => ({ x: lx + d.cx * s, y: ly + d.cy * s, r: d.r * s }));
  const place = (e, top) => { css(e, { left: ((1080 - e.offsetWidth) / 2).toFixed(1) + 'px', top: top.toFixed(1) + 'px' }); };
  css(hero, { top: Y.hero + 'px' });
  if (sub) place(sub, Y.sub);
  if (service) css(service, { top: Y.service + 'px' });
  place(cta, Y.cta); if (waRow) place(waRow, Y.wa); place(igRow, Y.ig); place(ttRow, Y.tt);
  const heroLines = Math.round(heroIn.offsetHeight / (o.heroSize * 1.28));
  const layout = { wordmark: { x: lx, y: ly, w: o.logoW, h: logoH }, top: Y.wm, bottom: y, Y, whatsapp: !!waRow,
    hero: { w: heroIn.offsetWidth, h: heroIn.offsetHeight, lines: heroLines, size: o.heroSize } };
  // safe-zone self-check (warns in the renderer log)
  if (layout.bottom > SAFE.bottom) console.warn(`endcard: stack bottom ${layout.bottom.toFixed(0)} > ${SAFE.bottom}`);
  for (const [name, e] of [['service', serviceIn], ['cta', cta], ['wa', waRow], ['ig', igRow], ['tt', ttRow]]) {
    if (!e) continue; const r = e.getBoundingClientRect();
    if (r.bottom > SAFE.railY && r.right > SAFE.railX) console.warn(`endcard: ${name} reaches x ${r.right.toFixed(0)} below y ${SAFE.railY} (action rail)`);
  }
  root.remove(); root.style.visibility = ''; root.style.display = 'none';

  // ---- animation ------------------------------------------------------------------------------
  const rise = (e, τ, t0, { dy = 34, dur = 0.42, blur = 8, scaleFrom = 1 } = {}) => {
    const k = E.outExpo(clamp((τ - t0) / dur));
    const sc = scaleFrom === 1 ? '' : ` scale(${lerp(scaleFrom, 1, E.outBack(clamp((τ - t0) / dur), 1.5)).toFixed(4)})`;
    css(e, { transform: `translateY(${((1 - k) * dy).toFixed(2)}px)${sc}`, opacity: clamp((τ - t0) / 0.1).toFixed(3), filter: k < 0.999 && blur ? `blur(${((1 - k) * blur).toFixed(2)}px)` : 'none' });
  };
  function render(τ) {
    // slow push on the whole card, constant (the hold is never dead)
    card.style.transform = `scale(${(1 + 0.022 * clamp(τ / o.duration)).toFixed(5)})`;
    // dots: pop in as a BIG typing row (DOT_BIG × the logo row, centred on the middle dot), type once (right → left),
    // then contract into the ش on the snap as the body wipes in; a small pulse on landing
    // (the typing row is centred on the frame at the wordmark's height, then flies into the ش on a small arc)
    const conv = E.inOutCubic(clamp((τ - (EC.snap - 0.12)) / 0.14)), big = lerp(DOT_BIG, 1, conv);
    const M = dotPos[1], rowC = { x: 540, y: layout.wordmark.y + layout.wordmark.h * 0.42 };
    dotEls.forEach((c, i) => {
      const D = dotPos[i];
      const ap = E.outBack(clamp((τ - EC.dots_in - i * 0.025) / 0.1), 2);
      const lt = τ - EC.typing_start - i * EC.typing_phase, half = EC.typing_period / 2;
      const bob = lt > 0 && lt < half ? -Math.sin(Math.PI * lt / half) * EC.typing_amp * D.r * DOT_BIG : 0;
      const ds = τ - EC.snap, pulse = ds > 0 ? 1 + 0.18 * Math.exp(-ds / 0.07) * Math.cos(ds * 26) : 1;
      const tx = rowC.x + (D.x - M.x) * DOT_BIG, ty = rowC.y;
      const arc = -Math.sin(Math.PI * conv) * 46 * (1 + 0.25 * i);
      const x = lerp(tx, D.x, conv), y = lerp(ty + bob, D.y, conv) + arc;
      c.setAttribute('cx', x.toFixed(2)); c.setAttribute('cy', y.toFixed(2)); c.setAttribute('r', Math.max(0, D.r * big * ap * pulse).toFixed(2));
    });
    // body: right → left wipe + slam on the snap
    const wk = E.outExpo(clamp((τ - (EC.snap - 0.04)) / 0.2));
    wipeR.setAttribute('x', ((1 - wk) * LOGO.VB.w).toFixed(1)); wipeR.setAttribute('width', (wk * LOGO.VB.w + 10).toFixed(1));
    const sl = τ < EC.snap - 0.04 ? 0 : spring(clamp((τ - (EC.snap - 0.04)) / 0.9), { freq: 2, damp: 9 });
    const sc = lerp(1.12, 1, sl), ox = LOGO.VB.w / 2, oy = LOGO.VB.h * 0.6;
    bodyG.setAttribute('transform', `translate(${ox} ${oy}) scale(${sc.toFixed(4)}) translate(${-ox} ${-oy})`);
    bodyG.setAttribute('opacity', wk > 0 ? '1' : '0');
    // shadda drops in (settles, small overshoot)
    const sk = τ < EC.shadda ? 0 : spring(clamp((τ - EC.shadda) / 0.8), { freq: 2.2, damp: 12 });
    shaddaG.setAttribute('transform', `${shaddaBase} translate(0 ${((1 - sk) * -300).toFixed(1)})`);
    shaddaG.setAttribute('opacity', τ < EC.shadda ? '0' : clamp((τ - EC.shadda) / 0.06).toFixed(3));
    // impact shake (tiny, gone in ~0.2 s)
    const st = τ - EC.snap, amp = st > 0 && st < 0.3 ? 6 * Math.exp(-st * 20) : 0;
    shakeG.setAttribute('transform', `translate(${(Math.sin(st * 90) * amp).toFixed(2)} ${(Math.cos(st * 77) * amp).toFixed(2)})`);
    // lines: hero per word (right → left), then each line
    // EP2 FIX (7 Dec): the hero starts on the snap (0.06 s earlier) with a 0.04 s stagger per word (right → left)
    heroWords.forEach((w, i) => rise(w, τ, EC.snap + i * 0.04, { dy: 44, dur: 0.44, blur: 10 }));
    if (sub) rise(sub, τ, EC.sub, { dy: 0, dur: 0.32, blur: 0, scaleFrom: 0.6 });
    if (serviceIn) rise(serviceIn, τ, EC.service, { dy: 30 });
    rise(cta, τ, EC.cta, { dy: 26, dur: 0.4, blur: 0, scaleFrom: 0.86 });
    if (waRow) rise(waRow, τ, T_WA, { dy: 22, blur: 6 });
    rise(igRow, τ, EC.handles[0], { dy: 22, blur: 6 }); rise(ttRow, τ, EC.handles[1], { dy: 22, blur: 6 });
    if (small) css(small, { opacity: clamp((τ - EC.small) / 0.2).toFixed(3) });
  }
  function at(t, t0) {
    const τ = t - t0;
    if (τ < 0) { if (root.style.display !== 'none') root.style.display = 'none'; return false; }
    root.style.display = 'block'; render(τ); return true;
  }
  function cues(t0) {
    return [
      ...EC.ticks.map((x, i) => ({ name: `tick${i + 1}`, t: t0 + x })),
      { name: 'whoosh', t: t0 + EC.whoosh }, { name: 'snap', t: t0 + EC.snap }, { name: 'shadda_land', t: t0 + EC.shadda_land },
      { name: 'end', t: t0 + o.duration },
    ];
  }
  render(0);
  return { el: root, at, render, cues, duration: o.duration, layout };
}
