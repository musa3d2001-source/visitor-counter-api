// EP2 — sub-frame capture for shutter motion blur (used by src/shutter.py; nothing in /_system is changed).
// Opens the episode page exactly like _system/tools/render.mjs does (same Chromium flags, 1080×1920, DPR 1), seeks to each
// requested time and writes a lossless PNG per time.
//   node shutter.mjs <page rel. to tash/> <times.json: [[name, t], …]> <out dir>
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../../_system/tools/pw.mjs';

const ROOT = resolve(join(dirname(fileURLToPath(import.meta.url)), '../../..'));   // tash/
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
const LAUNCH_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--font-render-hinting=none', '--force-color-profile=srgb'];

const [page, timesFile, outDir] = process.argv.slice(2);
const times = JSON.parse(await readFile(timesFile, 'utf8'));
await mkdir(outDir, { recursive: true });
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
const cdp = await pg.context().newCDPSession(pg);
let n = 0;
for (const [name, t] of times) {
  await pg.evaluate(t => window.TASH.seek(t), t);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
  await writeFile(join(outDir, name + '.png'), Buffer.from(data, 'base64'));
  if (++n % 50 === 0) process.stdout.write(`\r${n}/${times.length} sub-frames`);
}
console.log(`\r${n}/${times.length} sub-frames`);
await browser.close(); srv.close();
