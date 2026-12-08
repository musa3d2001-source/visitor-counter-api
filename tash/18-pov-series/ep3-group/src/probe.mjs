// EP03 probe: opens the episode page exactly like _system/tools/render.mjs (same Chromium flags, 1080×1920, DPR 1) and either
//   (a) prints a JS expression evaluated after load:   node probe.mjs eval "JSON.stringify(window.EP3.crew)"
//   (b) runs the per-frame SAFE-ZONE check over every frame and writes JSON:   node probe.mjs safe <out.json>
//   (c) the per-frame PIXEL OVERLAP check (eyes / chips / arrows on the title ink):   node probe.mjs ink <out.json> "" 0:3.4
// The safe check measures the ink boxes of every text element (captions, chips, tags, title chip, notification, slide titles,
// cards, end card rows) after all transforms, and reports frames where one leaves x 72..1008 / y 220..1500 or enters the
// action rail (x > 930 below y 900). It never prints text content (the WhatsApp row is reported by name only).
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../../_system/tools/pw.mjs';

const ROOT = resolve(join(dirname(fileURLToPath(import.meta.url)), '../../..'));   // tash/
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const LAUNCH_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--font-render-hinting=none', '--force-color-profile=srgb'];
const [mode, arg, pageArg] = process.argv.slice(2);
const page = pageArg || '18-pov-series/ep3-group/src/index.html';
const srv = await new Promise(res => {
  const s = createServer(async (q, r) => {
    try {
      const p = join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
      if (!p.startsWith(ROOT)) throw new Error('forbidden');
      const b = await readFile(p); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b);
    } catch { r.writeHead(404); r.end(); }
  }).listen(0, '127.0.0.1', () => res(s));
});
const browser = await chromium.launch({ args: LAUNCH_ARGS });
const pg = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
pg.on('pageerror', e => console.error('[page error]', e.message));
pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.error('[console]', m.text()); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/${page}`, { waitUntil: 'load' });
await pg.waitForFunction(() => window.TASH && window.TASH.seek, null, { timeout: 60000 });
await pg.evaluate(async () => { await (window.TASH.ready || Promise.resolve()); await document.fonts.ready; });
if (mode === 'eval') {
  console.log(await pg.evaluate(arg));
} else if (mode === 'safe') {
  const frames = await pg.evaluate(() => Math.round(window.TASH.duration * window.TASH.fps));
  const out = [];
  for (let f = 0; f < frames; f++) {
    const t = f / 30;
    await pg.evaluate(t => window.TASH.seek(t), t);
    const r = await pg.evaluate(() => {
      const sel = [
        ['caption', '.pov-caption'], ['chip', '.chip'], ['tag', '.tag'], ['wintitle', '#winText'], ['notif', '#notif .txt'],
        ['title-before', '.ttl'], ['title-after', '.title-w'], ['card', '.card .lab'], ['clock', '#clockText'], ['counter', '#counter'],
        ['endcard', '.pov-endcard div, .pov-endcard bdi, .pov-endcard span'],
      ];
      const hits = [];
      const vis = e => { for (let n = e; n && n !== document.body; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; } return true; };
      for (const [name, q] of sel) for (const e of document.querySelectorAll(q)) {
        if (!vis(e)) continue;
        if (!e.textContent.trim()) continue;
        if (name === 'endcard' && e.querySelector('div, bdi, span')) continue;   // containers: only leaf rows count
        // ink box of the text (a Range over the element's text), after every transform
        const rg = document.createRange(); rg.selectNodeContents(e); const b = rg.getBoundingClientRect();
        if (b.width < 1 || b.height < 1) continue;
        const id = name === 'endcard' ? (e.tagName === 'BDI' ? 'endcard-handle' : 'endcard-text') : name;
        const bad = [];
        if (b.left < 72) bad.push('L'); if (b.right > 1008) bad.push('R'); if (b.top < 220) bad.push('T'); if (b.bottom > 1500) bad.push('B');
        if (b.bottom > 900 && b.right > 930) bad.push('RAIL');
        if (bad.length) hits.push({ id, bad: bad.join(','), box: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)] });
      }
      return hits;
    });
    if (r.length) out.push({ f, t: +t.toFixed(3), hits: r });
  }
  await writeFile(arg, JSON.stringify(out, null, 1));
  const summary = {};
  for (const o of out) for (const h of o.hits) { const k = h.id + ' ' + h.bad; summary[k] = summary[k] || [o.t, o.t]; summary[k][1] = o.t; }
  console.log(`${out.length} frames with hits`); for (const k in summary) console.log(k, summary[k].join(' → '));
}
else if (mode === 'ink') {
  // (c) PIXEL OVERLAP check (review fix, 8 Dec): per frame, screenshots with layers toggled; masks = pixels that change when a
  //     layer is hidden. Reports, per frame: title ink box, eyes ink top, gap (eyes top − title ink bottom, page px), and the
  //     pixel overlap of eyes / chips+tags / cursor arrows with the title ink.   node probe.mjs ink <out.json> <t0:t1 | a,b,c>
  const frames = await pg.evaluate(() => Math.round(window.TASH.duration * window.TASH.fps));
  const rng = process.argv[5] || '0:3.4';
  let ts = [];
  if (rng.includes(':')) { const [a, b] = rng.split(':').map(Number); for (let f = Math.round(a * 30); f <= Math.min(frames - 1, Math.round(b * 30)); f++) ts.push(f / 30); }
  else ts = rng.split(',').map(Number);
  const cdp = await pg.context().newCDPSession(pg);
  const shot = async () => (await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data;
  const LAY = { eyes: '#slideInner > svg', title: '.ttl, .title-w', chips: '.chip, .tag', arrows: '.cur > svg, #crew .item > svg' };
  const hide = (sels, on) => pg.evaluate(([sels, on]) => { for (const q of sels) for (const e of document.querySelectorAll(q)) e.style.visibility = on ? 'hidden' : ''; }, [sels, on]);
  const out = [];
  for (const t of ts) {
    await pg.evaluate(t => window.TASH.seek(t), t);
    // each mask is limited to the union of its own elements' boxes (compositor raster noise can flip whole tile rows)
    const RECT = await pg.evaluate(LAY => { const u = q => { let r = null; for (const e of document.querySelectorAll(q)) { const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue;
      r = r ? [Math.min(r[0], b.left), Math.min(r[1], b.top), Math.max(r[2], b.right), Math.max(r[3], b.bottom)] : [b.left, b.top, b.right, b.bottom]; } return r && r.map((v, i) => Math.round(v + (i < 2 ? -3 : 3))); };
      return { eyes: u('#slideInner > svg path'), title: u(LAY.title), chips: u(LAY.chips), arrows: u(LAY.arrows) }; }, LAY);
    const A = await shot();
    await hide([LAY.eyes], true); const B = await shot();
    await hide([LAY.title], true); const C = await shot();
    await hide([LAY.eyes, LAY.title], false);
    await hide([LAY.chips], true); const D = await shot(); await hide([LAY.chips], false);
    await hide([LAY.arrows], true); const F = await shot();
    // review round fix: the title mask must come from frames WITHOUT eyes, chips and arrows on top (else whatever covers a glyph
    // removes it from the mask and the overlap is undercounted); G = everything but the title hidden, H = G + title hidden
    await hide([LAY.eyes], true); const E2 = await shot();          // arrows + eyes hidden: the eyes' own mask under the arrows
    await hide([LAY.chips], true); const G = await shot();
    await hide([LAY.title], true); const HH = await shot();
    await hide([LAY.eyes, LAY.title, LAY.chips, LAY.arrows], false);
    if (process.env.INKDUMP) for (const [nm, im] of [['A', A], ['B', B], ['C', C]]) if (im) await writeFile(`${process.env.INKDUMP}/f${Math.round(t * 30)}_${nm}.png`, Buffer.from(im, 'base64'));
    const A2 = await shot();   // the normal frame again: pixels that differ between A and A2 are raster noise, ignored below
    const r = await pg.evaluate(async ([A, B, C, D, F, A2, RECT, E2, G, HH]) => {
      const px = async b64 => { const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob()); const cv = new OffscreenCanvas(bm.width, bm.height); const cx = cv.getContext('2d'); cx.drawImage(bm, 0, 0); return cx.getImageData(0, 0, bm.width, bm.height).data; };
      const [a, b, c, d, f, a2, e2, g, h] = await Promise.all([A, B, C, D, F, A2, E2, G, HH].map(px));
      const W = 1080, H = 1920, n = W * H, TH = 36;
      const mask = (p, q) => { const m = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) m[i] = (Math.abs(p[j] - q[j]) + Math.abs(p[j + 1] - q[j + 1]) + Math.abs(p[j + 2] - q[j + 2])) > TH ? 1 : 0; return m; };
      const noise = mask(a, a2), eyes = mask(a, b), title0 = mask(g, h), chips = mask(a, d), arrows = mask(a, f), eyesU = mask(f, e2);
      let nNoise = 0; for (let i = 0; i < n; i++) if (noise[i]) { nNoise++; eyes[i] = title0[i] = chips[i] = arrows[i] = eyesU[i] = 0; }
      const clip = (m, r) => { for (let i = 0; i < n; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; if (!r || x < r[0] || x > r[2] || y < r[1] || y > r[3]) m[i] = 0; } };
      clip(eyes, RECT.eyes); clip(title0, RECT.title); clip(chips, RECT.chips); clip(arrows, RECT.arrows); clip(eyesU, RECT.eyes);
      // title INK = changed pixels that are glyph colour (dark, or saturated yellow/orange/blue), not the soft grey drop shadow
      const title = new Uint8Array(n);
      for (let i = 0, j = 0; i < n; i++, j += 4) if (title0[i]) { const R = g[j], G = g[j + 1], Bl = g[j + 2], mx = Math.max(R, G, Bl), mn = Math.min(R, G, Bl);
        const luma = 0.299 * R + 0.587 * G + 0.114 * Bl, sat = mx ? (mx - mn) / mx : 0; title[i] = (luma < 150 || sat > 0.35) ? 1 : 0; }
      const box = m => { let x0 = W, y0 = H, x1 = -1, y1 = -1, k = 0; for (let i = 0; i < n; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; k++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return k ? { x0, y0, x1, y1, k } : null; };
      const tb = box(title), eb = box(eyes);
      let ov = 0, ovc = 0, ova = 0, eyesTop = null, near = 0;
      if (tb) {
        for (let i = 0; i < n; i++) { if (!title[i]) continue; if (eyes[i]) ov++; if (chips[i]) ovc++; if (arrows[i]) ova++; }
        // eyes top inside the title's x range
        for (let y = 0; y < H && eyesTop == null; y++) { let k = 0; for (let x = tb.x0; x <= tb.x1; x++) if (eyes[y * W + x]) k++; if (k >= 3) eyesTop = y; }
        // eyes pixels closer than 20 px below/inside the title's ink (per column: title ink bottom of that column + 20)
        for (let x = tb.x0; x <= tb.x1; x++) { let tby = -1; for (let y = tb.y1; y >= tb.y0; y--) if (title[y * W + x]) { tby = y; break; } if (tby < 0) continue; for (let y = tb.y0; y <= Math.min(H - 1, tby + 20); y++) if (eyes[y * W + x]) near++; }
      }
      let ovae = 0; for (let i = 0; i < n; i++) if (arrows[i] && eyesU[i]) ovae++;   // arrow pixels on top of eye ink
      return { noise: nNoise, title: tb, eyes: eb, eyesTop, gap: tb && eyesTop != null ? eyesTop - tb.y1 : null, ovEyes: ov, near20: near, ovChips: ovc, ovArrows: ova, arrowsOnEyes: ovae, chips: box(chips) };
    }, [A, B, C, D, F, A2, RECT, E2, G, HH]);
    out.push({ f: Math.round(t * 30), t: +t.toFixed(3), ...r });
    const flag = (r.ovEyes || r.ovChips || (r.gap != null && r.gap < 20)) ? ' <<' : '';
    console.log(`f${String(Math.round(t * 30)).padStart(3)} t=${t.toFixed(3)} title=${r.title ? [r.title.x0, r.title.y0, r.title.x1, r.title.y1].join(',') : '-'} eyesTop=${r.eyesTop} gap=${r.gap} ovEyes=${r.ovEyes} near20=${r.near20} ovChips=${r.ovChips} ovArrows=${r.ovArrows} arrowsOnEyes=${r.arrowsOnEyes} noise=${r.noise}${flag}`);
  }
  await writeFile(arg, JSON.stringify(out, null, 1));
}
await browser.close(); srv.close();
