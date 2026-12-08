// POV series — the TASH typing-dots wipe (used ONCE per episode, into the "after").
// An ink typing bubble pops up with three lime dots that type (bounce right→left), squash for a beat, then each dot
// swells (right one first) into a lime-rimmed ink disc until the frame is ink; the cut to the next scene is hidden
// under full cover; then three holes open right→left with thin lime rims and reveal the new scene.
//
//   const wipe = makeDotsWipe({ cy: 900 });
//   root.appendChild(wipe.el);                 // LAST child, above everything (captions included)
//   seek(t) => { const w = wipe.at(t, T_WIPE); sceneA.style.display = w.showB ? 'none' : ''; sceneB.style.display = w.showB ? '' : 'none'; }
//   wipe.cues(T_WIPE)  → [{name, t}] absolute times for the sound designer (ticks, whoosh, cover, cut, drop, end)
import { clamp, lerp, E, css } from '/_system/motion/kit.js';

const NS = 'http://www.w3.org/2000/svg';
let UID = 0;
const CORE_MIN = 9;   // px: smallest ink core drawn inside a swelling dot (anything smaller reads as a pinhole)

/** Key moments, seconds after t0. Exported so audio and picture share one source of truth. */
export const WIPE = {
  in: 0.0,          // bubble + dots pop in
  typeStart: 0.06,  // one typing wave, right → left
  period: 0.4, phase: 0.09, amp: 24,
  ticks: [0.16, 0.25, 0.34],    // each dot's bounce peak (tick SFX)
  antic: 0.44,      // squash (anticipation)
  grow: 0.52,       // dots start to swell (ease-in) — stagger 0.04 right → left
  growDur: 0.24, stagger: 0.04,   // last disc lands exactly on cover
  whoosh: 0.52,     // start of a ~0.4 s whoosh (peak at 60 %) so its peak meets the fastest swell (~0.76)
  cover: 0.84,      // frame fully ink
  cut: 0.86,        // switch to scene B here (hidden)
  open: 0.88,       // holes start opening = the DROP (beat switch / impact)
  openDur: 0.32, openStagger: 0.05,
  end: 1.3,         // fully revealed, wipe gone
};

/** Pure state of the wipe at time t (no DOM). */
export function wipeAt(t, t0) {
  const L = t - t0;
  const growK = [0, 1, 2].map(i => E.inCubic(clamp((L - WIPE.grow - i * WIPE.stagger) / WIPE.growDur)));
  const openK = [0, 1, 2].map(i => E.outCubic(clamp((L - WIPE.open - i * WIPE.openStagger) / WIPE.openDur)));
  const active = L >= 0 && L < WIPE.end;
  const phase = L < 0 ? 'before' : L < WIPE.grow ? 'typing' : L < WIPE.cover ? 'grow' : L < WIPE.open ? 'hold' : L < WIPE.end ? 'open' : 'done';
  const cover = L < WIPE.grow ? 0 : L < WIPE.open ? clamp((L - WIPE.grow) / (WIPE.cover - WIPE.grow)) : 1 - Math.min(...openK.map(k => k));
  return { local: L, active, phase, cover: clamp(cover), showB: L >= WIPE.cut, growK, openK };
}

/**
 * makeDotsWipe(opts) → { el, at(t, t0) → state, cues(t0), WIPE }
 * opts: width/height (1080×1920), cx, cy (centre of the typing bubble, default 540, 900), dotR (26), gap (82 between dots),
 *       bubble (true: an ink typing bubble behind the dots, so they read on light scenes), ink, lime, rim (lime rim px, 64)
 */
export function makeDotsWipe(opts = {}) {
  const o = { width: 1080, height: 1920, cx: 540, cy: 900, dotR: 26, gap: 82, bubble: true, ink: '#0B0B0B', lime: '#C6FF00', rim: 64, ...opts };
  const id = `pov-wipe-${++UID}`;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`); svg.setAttribute('width', o.width); svg.setAttribute('height', o.height);
  css(svg, { position: 'absolute', left: '0', top: '0', width: o.width + 'px', height: o.height + 'px', pointerEvents: 'none', display: 'none', overflow: 'hidden' });
  svg.innerHTML = `<defs><mask id="${id}-m" maskUnits="userSpaceOnUse" x="0" y="0" width="${o.width}" height="${o.height}">
      <rect width="${o.width}" height="${o.height}" fill="#fff"/><g class="holes"></g></mask></defs>
    <path class="bubble" fill="${o.ink}"/>
    <g class="grow"></g>
    <rect class="cover" width="${o.width}" height="${o.height}" fill="${o.ink}" mask="url(#${id}-m)"/>
    <g class="rims"></g>`;
  const bubble = svg.querySelector('.bubble'), cover = svg.querySelector('.cover');
  const mk = (parent, attrs) => { const c = document.createElementNS(NS, 'circle'); for (const k in attrs) c.setAttribute(k, attrs[k]); parent.appendChild(c); return c; };
  const pos = [1, 0, -1].map(k => ({ x: o.cx + k * o.gap, y: o.cy }));   // index 0 = RIGHT dot (Arabic reading order)
  const grow = svg.querySelector('.grow');
  const dots = pos.map(() => ({ lime: mk(grow, { fill: o.lime }), core: mk(grow, { fill: o.ink }) }));
  const holes = pos.map(() => mk(svg.querySelector('.holes'), { fill: '#000' }));
  const rims = pos.map(() => mk(svg.querySelector('.rims'), { fill: 'none', stroke: o.lime }));
  const RMAX = Math.ceil(Math.hypot(o.width, o.height) * 0.66);   // ≥ distance from any dot to the farthest corner

  function bubblePath(k) {
    if (k <= 0.001) return '';
    const bw = 2 * o.gap + 2 * o.dotR + 96, bh = 150, w = bw * k, h = bh * k, r = h / 2, x = o.cx - w / 2, y = o.cy - h / 2;
    const tail = `M${x + w - r * 0.55} ${y + h - 6 * k} q ${18 * k} ${26 * k} ${44 * k} ${30 * k} q ${-30 * k} ${-24 * k} ${-26 * k} ${-58 * k} z`;
    return `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z ` + tail;
  }

  function at(t, t0) {
    const S = wipeAt(t, t0), L = S.local;
    if (!S.active) { if (svg.style.display !== 'none') svg.style.display = 'none'; return S; }
    svg.style.display = 'block';
    // bubble: pops in (small overshoot), disappears under the first swelling dot
    const bIn = E.outBack(clamp(L / 0.16), 1.6);
    bubble.setAttribute('d', L < WIPE.grow + 0.12 ? bubblePath(bIn) : '');
    // anticipation squash (all dots) just before the swell
    const an = clamp((L - WIPE.antic) / 0.06) * (1 - clamp((L - WIPE.grow) / 0.05));
    dots.forEach((d, i) => {
      const ap = E.outBack(clamp((L - i * 0.03) / 0.12), 2.2);
      const lt = L - WIPE.typeStart - i * WIPE.phase, half = WIPE.period / 2;
      const bob = lt > 0 && lt < half ? -Math.sin(Math.PI * lt / half) * WIPE.amp : 0;
      const g = S.growK[i];
      const r0 = o.dotR * ap * (1 - 0.14 * an);
      const r = lerp(r0, RMAX, g);
      const rim = lerp(o.dotR, o.rim, clamp(g * 3));
      const y = pos[i].y + bob * (1 - g) + 8 * an;
      const vis = L < WIPE.open + 0.02;   // the swelling discs are replaced by the cover rect from the hold on
      d.lime.setAttribute('cx', pos[i].x); d.lime.setAttribute('cy', y.toFixed(1)); d.lime.setAttribute('r', vis ? Math.max(0, r).toFixed(1) : 0);
      // ink core only once the swell has begun (g > 0): while typing, the outBack pop-in pushes r past rim (= dotR) and
      // would punch a 6–8 px ink pinhole into each lime dot. And never a core under CORE_MIN px: on the first swell frame
      // r − rim is 0–4 px, which drew a 1–3 px dark speck (a pinhole) in the middle of the lime dot; one frame later the
      // core is already ≥ 14 px (a clean lime ring), so hiding the sub-CORE_MIN cores changes nothing else.
      const coreD = r - rim, coreR = vis && g > 0 && coreD >= CORE_MIN ? coreD : 0;
      d.core.setAttribute('cx', pos[i].x); d.core.setAttribute('cy', y.toFixed(1)); d.core.setAttribute('r', coreR.toFixed(1));
    });
    // cover + reveal holes (right → left), each hole edge with a thin lime rim
    const showCover = L >= WIPE.cover;
    cover.style.display = showCover ? '' : 'none';
    holes.forEach((h, i) => {
      const k = S.openK[i], r = k * RMAX;
      h.setAttribute('cx', pos[i].x); h.setAttribute('cy', pos[i].y); h.setAttribute('r', r.toFixed(1));
      const rm = rims[i];
      rm.setAttribute('cx', pos[i].x); rm.setAttribute('cy', pos[i].y); rm.setAttribute('r', r.toFixed(1));
      rm.setAttribute('stroke-width', lerp(18, 6, k).toFixed(1));
      rm.setAttribute('opacity', k > 0 && k < 1 ? (1 - clamp((k - 0.75) / 0.25)).toFixed(3) : 0);
    });
    return S;
  }
  function cues(t0) {
    return [
      { name: 'dots_in', t: t0 + WIPE.in },
      ...WIPE.ticks.map((x, i) => ({ name: `tick${i + 1}`, t: t0 + x })),
      { name: 'anticipation', t: t0 + WIPE.antic },
      { name: 'whoosh_start', t: t0 + WIPE.whoosh },
      { name: 'cover', t: t0 + WIPE.cover },
      { name: 'cut', t: t0 + WIPE.cut },
      { name: 'drop', t: t0 + WIPE.open },
      { name: 'end', t: t0 + WIPE.end },
    ];
  }
  at(-1, 0);
  return { el: svg, at, cues, WIPE };
}
