// شعبة 404 — reusable set pieces for the campus café (style key "comic-warm").
// Same line language as the cast (warm ink, tapered brush lines, cel shading), but thinner lines and
// lower contrast so the characters always win. Every function returns SVG markup in frame pixels.
import { INK, BRAND, bq, bl, brush } from './chars.js';

let _n = 0; const sid = p => `cs${p}${++_n}`;
const r1 = v => Math.round(v * 10) / 10;
const SET = {
  wall: '#C8774F', wallDeep: '#A65D3C', wallHi: '#D98E64',
  cream: '#F1E4CB', creamShade: '#D8C6A6',
  teal: '#2E5D5C', tealShade: '#234948', tealHi: '#3C7270',
  wood: '#B97A4C', woodShade: '#9A6138', woodDeep: '#7A4A2B', woodHi: '#CF9363',
  leaf: '#3F7A52', leafShade: '#2E5E3F', pot: '#E9DCC4',
};
export { SET };

/** Defs the set needs (gradients, halftone, grain). Put once in <defs>. */
export function sceneDefs() {
  return `<radialGradient id="cs-vig" cx=".5" cy=".42" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2A1208" stop-opacity=".42"/></radialGradient>` +
    `<linearGradient id="cs-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD3E6"/><stop offset=".62" stop-color="#E9EEDC"/><stop offset="1" stop-color="#F6DDB0"/></linearGradient>` +
    `<radialGradient id="cs-lamp" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFD99A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD99A" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="cs-table" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SET.woodShade}"/><stop offset=".18" stop-color="${SET.wood}"/><stop offset="1" stop-color="#A86A3F"/></linearGradient>` +
    `<pattern id="cs-ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="7" cy="7" r="2.4" fill="#5A2410" opacity=".16"/></pattern>` +
    `<linearGradient id="cs-htfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#000"/></linearGradient>` +
    `<mask id="cs-htmask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#cs-htfade)"/></mask>` +
    `<filter id="cs-soft" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="36"/></filter>` +
    `<filter id="cs-grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="5"/><feColorMatrix type="saturate" values="0"/></filter>` +
    `<filter id="cs-wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}

/** Terracotta café wall with a top halftone fade. */
export function wall(W, H) {
  return `<rect width="${W}" height="${H}" fill="${SET.wall}"/>` +
    `<rect width="${W}" height="${H * .55}" fill="url(#cs-ht)" mask="url(#cs-htmask)"/>`;
}

/** Arched window (Gulf-modern café arch) with sky, palm and a campus building outside. */
export function archWindow({ x, y, w, h }) {
  const r = w / 2, cx = x + r, id = sid('w');
  const arch = (inset) => `M${x + inset},${y + h}L${x + inset},${y + r}A${r - inset},${r - inset} 0 0 1 ${x + w - inset},${y + r}L${x + w - inset},${y + h}Z`;
  const glass = arch(24);
  let s = `<clipPath id="${id}"><path d="${glass}"/></clipPath>`;
  s += `<path d="${arch(-14)}" fill="${SET.wallDeep}" opacity=".55"/>`;                       // reveal shadow
  s += `<path d="${arch(0)}" fill="${SET.cream}" stroke="${INK}" stroke-width="4"/>`;
  s += `<path d="${glass}" fill="url(#cs-sky)"/><g clip-path="url(#${id})">`;
  // sun haze + clouds
  s += `<circle cx="${x + w * .78}" cy="${y + r * .9}" r="${w * .32}" fill="#FFF6DA" opacity=".6"/>`;
  s += `<path d="M${x + 40},${y + r * 1.1} q30,-22 60,0 q24,-16 48,4 q20,4 0,10 h-108 q-14,-6 0,-14Z" fill="#fff" opacity=".7"/>`;
  // campus building with arcade
  const by = y + h * .62;
  s += `<rect x="${x}" y="${by}" width="${w}" height="${h}" fill="#E4CB9C" stroke="${INK}" stroke-width="2.5" opacity=".95"/>`;
  for (let k = 0; k < 7; k++) { const ax = x + 22 + k * (w - 44) / 6; s += `<path d="M${ax - 16},${by + 120} L${ax - 16},${by + 56} A16,16 0 0 1 ${ax + 16},${by + 56} L${ax + 16},${by + 120}Z" fill="#C9A672"/>`; }
  s += `<rect x="${x}" y="${by + 120}" width="${w}" height="${h}" fill="#D7BB88"/>`;
  // palm tree
  const px = x + w * .26, py = by + 150;
  s += brush([px, py], [px + 6, py - 120], [px + 26, py - 230], [px + 40, py - 300], 16, { a: 1, b: .7, fill: '#8A6440' });
  for (let k = 0; k < 9; k++) s += bl([px, py - 30 - k * 30], [px + 10 + k * 3, py - 36 - k * 30], 2.2, { fill: '#5E4129', op: .8 });
  const tx = px + 40, ty = py - 300;
  for (const [dx, dy] of [[-110, 30], [-90, -30], [-30, -70], [40, -64], [100, -20], [110, 40], [-60, 60], [50, 60]])
    s += brush([tx, ty], [tx + dx * .3, ty + dy * .3 - 30], [tx + dx * .7, ty + dy * .7 - 20], [tx + dx, ty + dy], 18, { a: 1, b: .1, fill: SET.leafShade });
  s += `</g>`;
  // mullions
  s += `<path d="M${cx},${y + 24}L${cx},${y + h}M${x + 24},${y + r + 120}L${x + w - 24},${y + r + 120}" stroke="${SET.cream}" stroke-width="12"/>`;
  s += `<path d="M${cx},${y + 24}L${cx},${y + h}M${x + 24},${y + r + 120}L${x + w - 24},${y + r + 120}" stroke="${INK}" stroke-width="2.5" opacity=".5"/>`;
  s += `<path d="${glass}" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
  s += `<path d="M${x + 40},${y + h * .5} L${x + 110},${y + h * .34} M${x + 52},${y + h * .58} L${x + 92},${y + h * .49}" stroke="#fff" stroke-width="7" opacity=".55" stroke-linecap="round"/>`;
  return `<g filter="url(#cs-wob)">${s}</g>`;
}

/** Dome pendant lamp hanging from the top edge, with a warm cone of light. */
export function pendant({ x, y, w = 150 }) {
  return `<path d="M${x - w * .9},${y + 20} L${x + w * .9},${y + 20} L${x + w * 2.4},${y + 760} L${x - w * 2.4},${y + 760}Z" fill="url(#cs-lamp)" opacity=".9" filter="url(#cs-soft)"/>` +
    `<ellipse cx="${x}" cy="${y + 40}" rx="${w * 1.3}" ry="${w * .7}" fill="#FFD99A" opacity=".22" filter="url(#cs-soft)"/>` +
    `<g filter="url(#cs-wob)"><path d="M${x},0 L${x},${y - w * .45}" stroke="${INK}" stroke-width="3"/>` +
    `<path d="M${x - w / 2},${y} A${w / 2},${w * .5} 0 0 1 ${x + w / 2},${y} Z" fill="${SET.teal}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M${x - w * .36},${y - w * .16} A${w * .4},${w * .36} 0 0 1 ${x - w * .05},${y - w * .44}" stroke="${SET.tealHi}" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    `<ellipse cx="${x}" cy="${y + 4}" rx="${w * .3}" ry="${w * .08}" fill="#FFE7B0" stroke="${INK}" stroke-width="3"/>` +
    `<rect x="${x - 9}" y="${y - w * .56}" width="18" height="16" rx="4" fill="#3A3A36" stroke="${INK}" stroke-width="3"/></g>`;
}

/** Floating shelf with a potted plant, books and a jar. (x,y) = shelf top-left. */
export function shelf({ x, y, w = 260 }) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="20" fill="${SET.woodHi}" stroke="${INK}" stroke-width="4"/><rect x="${x}" y="${y + 20}" width="${w}" height="10" fill="${SET.wallDeep}" opacity=".5"/>`;
  // books
  const books = [[18, 96, '#2E5D5C'], [22, 110, '#E0A43A'], [16, 88, '#F1E4CB'], [20, 102, '#8E3B2E']];
  let bx = x + 20;
  for (const [bw, bh, c] of books) { s += `<rect x="${bx}" y="${y - bh}" width="${bw}" height="${bh}" fill="${c}" stroke="${INK}" stroke-width="3"/>`; bx += bw + 2; }
  // plant pot
  const px = x + w - 80;
  for (const [dx, dy, a] of [[-50, -150, -30], [0, -190, 0], [46, -150, 30], [-30, -110, -60], [36, -112, 55]])
    s += brush([px, y - 70], [px + dx * .3, y - 70 + dy * .5], [px + dx * .8, y - 70 + dy * .9], [px + dx, y - 70 + dy], 30, { a: .3, b: .1, fill: SET.leaf }) +
      bq([px, y - 74], [px + dx * .4, y - 74 + dy * .55], [px + dx * .9, y - 70 + dy * .95], 2.4, { fill: SET.leafShade });
  s += `<path d="M${px - 42},${y - 74} L${px + 42},${y - 74} L${px + 32},${y} L${px - 32},${y}Z" fill="${SET.pot}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  s += `<path d="M${px + 14},${y - 70} L${px + 8},${y - 4}" stroke="${SET.creamShade}" stroke-width="12"/>`;
  return `<g filter="url(#cs-wob)">${s}</g>`;
}

/** Small chalk menu board: item names only (no prices, no numbers: comedy frames never show prices).
 *  Arabic set in Plex, never letter-spaced; a tiny chalk cup doodle fills the corner. */
export function menuBoard({ x, y, w = 230, h = 190 }) {
  const t = (yy, a, size = 25) => `<text x="${x + w / 2}" y="${yy}" direction="rtl" text-anchor="middle" font-family="IBM Plex Sans Arabic" font-weight="600" font-size="${size}" fill="#EDE6D3">${a}</text>`;
  const chalk = (d, op = .7) => `<path d="${d}" fill="none" stroke="#EDE6D3" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
  const cx = x + 30, cy = y + 32;   // chalk doodle: a little cup with steam, top-left corner
  return `<g filter="url(#cs-wob)" transform="rotate(-2 ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#2B2F2A" stroke="${SET.woodDeep}" stroke-width="10"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="${INK}" stroke-width="3"/>` +
    `<text x="${x + w / 2}" y="${y + 46}" direction="rtl" text-anchor="middle" font-family="Alexandria" font-weight="800" font-size="30" fill="${SET.wallHi}">المنيو</text>` +
    chalk(`M${cx - 10},${cy} L${cx - 7},${cy + 16} L${cx + 7},${cy + 16} L${cx + 10},${cy} Z M${cx + 10},${cy + 4} q8,1 6,7 q-2,4 -7,3`) +
    chalk(`M${cx - 3},${cy - 6} q-4,-5 0,-10 M${cx + 4},${cy - 6} q-4,-5 0,-10`, .5) +
    chalk(`M${x + 40},${y + 60} L${x + w - 40},${y + 60}`, .35) +
    t(y + 98, 'سبانش لاتيه') + t(y + 136, 'آيس أمريكانو') + t(y + 174, 'كرك') + `</g>`;
}

/** Upholstered booth back running behind the cast. top = y of the rounded top edge. */
export function booth(W, top, bottom) {
  let s = `<path d="M-20,${top + 30} Q-20,${top} 20,${top} L${W - 20},${top} Q${W + 20},${top} ${W + 20},${top + 30} L${W + 20},${bottom} L-20,${bottom}Z" fill="${SET.teal}" stroke="${INK}" stroke-width="5"/>`;
  s += `<path d="M0,${top + 14} L${W},${top + 14}" stroke="${SET.tealHi}" stroke-width="8" opacity=".7"/>`;
  for (let k = 1; k < 9; k++) {
    const x = k * W / 9;
    s += bl([x, top + 34], [x, bottom - 10], 3, { fill: SET.tealShade, a: .2, b: .6 });
    s += `<circle cx="${r1(x - W / 18)}" cy="${top + 90}" r="5" fill="${SET.tealShade}" stroke="${INK}" stroke-width="2"/>`;
  }
  return `<g filter="url(#cs-wob)">${s}</g>`;
}

/** Wooden table top seen from slightly above; planks converge toward a vanishing point. */
export function table(W, H, top) {
  let s = `<rect x="-10" y="${top}" width="${W + 20}" height="${H - top + 10}" fill="url(#cs-table)"/>`;
  s += `<path d="M-10,${top} L${W + 10},${top}" stroke="${INK}" stroke-width="5"/>`;
  s += `<rect x="-10" y="${top + 3}" width="${W + 20}" height="14" fill="${SET.woodHi}" opacity=".7"/>`;
  const vx = W / 2, vy = top - 900;
  for (let k = -6; k <= 6; k++) {
    const x0 = vx + k * 120 * (top - vy) / (top - vy), xb = vx + k * 120 * (H - vy) / (top - vy);
    s += `<path d="M${r1(x0)},${top + 2} L${r1(xb)},${H}" stroke="${SET.woodDeep}" stroke-width="2.2" opacity=".45"/>`;
  }
  for (const [x, y, l] of [[120, top + 120, 90], [560, top + 260, 120], [880, top + 420, 80], [300, top + 470, 70]])
    s += bq([x, y], [x + l / 2, y - 8], [x + l, y], 2.4, { fill: SET.woodDeep, op: .4 });
  return s;
}

/** Table props. */
export function can({ x, y, sc = 1, rot = 0 }) {   // energy drink can (no real brand)
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${sc})" filter="url(#cs-wob)">` +
    `<ellipse cx="0" cy="62" rx="40" ry="10" fill="#000" opacity=".2"/>` +
    `<path d="M-34,-60 L34,-60 L34,58 Q0,66 -34,58Z" fill="#2B4E8C" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` +
    `<path d="M14,-58 L14,56 Q24,56 34,54 L34,-58Z" fill="#1E3A6B"/>` +
    `<path d="M-34,-60 Q0,-70 34,-60 Q0,-50 -34,-60Z" fill="#C9CDD2" stroke="${INK}" stroke-width="3.5"/>` +
    `<path d="M-20,-20 L6,-36 L-4,-8 L18,-22 L-12,18 L-2,-6 L-22,6Z" fill="#F2C230" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<path d="M-24,-52 L-24,50" stroke="#fff" stroke-width="5" opacity=".45" stroke-linecap="round"/></g>`;
}
export function paperBall({ x, y, r = 30, rot = 0 }) {
  return `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#cs-wob)"><ellipse cx="4" cy="${r * .9}" rx="${r}" ry="${r * .25}" fill="#000" opacity=".18"/>` +
    `<path d="M${-r},0 L${-r * .6},${-r * .8} L${r * .1},${-r} L${r * .8},${-r * .6} L${r},${r * .1} L${r * .5},${r * .8} L${-r * .3},${r * .9} L${-r * .9},${r * .5}Z" fill="#F7F3EA" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>` +
    `<path d="M${-r * .6},${-r * .3} L${r * .1},${-r * .1} L${r * .3},${-r * .7} M${r * .1},${-r * .1} L${r * .2},${r * .6} M${-r * .5},${r * .4} L${r * .1},${r * .1}" stroke="#B8B0A0" stroke-width="2.4" fill="none"/></g>`;
}
export function phone({ x, y, rot = 0 }) {   // face-down phone with a case
  return `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#cs-wob)"><rect x="-56" y="-100" width="112" height="200" rx="22" fill="#000" opacity=".18" transform="translate(6,8)"/>` +
    `<rect x="-56" y="-100" width="112" height="200" rx="22" fill="#D96B4F" stroke="${INK}" stroke-width="4.5"/>` +
    `<rect x="-40" y="-84" width="44" height="52" rx="12" fill="#3A2E2A" stroke="${INK}" stroke-width="3"/><circle cx="-26" cy="-70" r="8" fill="#222"/><circle cx="-10" cy="-48" r="8" fill="#222"/>` +
    `<path d="M-40,60 L40,60" stroke="#F0B49F" stroke-width="5" stroke-linecap="round"/></g>`;
}
export function stickyNotes({ x, y, rot = 0 }) {
  return `<g transform="translate(${x},${y}) rotate(${rot})" filter="url(#cs-wob)">` +
    `<rect x="-58" y="-50" width="116" height="104" fill="#F4E06A" stroke="${INK}" stroke-width="3.5" transform="rotate(8)"/>` +
    `<rect x="-58" y="-56" width="116" height="104" fill="#FBEA7E" stroke="${INK}" stroke-width="3.5"/>` +
    `<path d="M-40,-30 L36,-30 M-40,-6 L22,-6 M-40,18 L30,18" stroke="#6B5A2A" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>` +
    `<path d="M-46,-26 l10,8 l16,-20" stroke="#B8382C" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}
/** Comic "talking" emanata: three short strokes radiating from a point (angle in degrees). */
export function talkLines({ x, y, angle = 180, r0 = 20, r1: R = 56, w = 6, color = INK }) {
  let s = '';
  for (const d of [-26, 0, 26]) {
    const a = (angle + d) * Math.PI / 180;
    s += bl([x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * R * (d ? .86 : 1), y + Math.sin(a) * R * (d ? .86 : 1)], w, { a: .9, b: .2, fill: color });
  }
  return s;
}
