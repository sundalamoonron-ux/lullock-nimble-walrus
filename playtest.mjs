// playtest.mjs — scripted end-to-end session of Lullock.
// Serves game/, opens it, and plays one full session the way a person would:
// slow mouse drags toward the nearest waiting firefly, never a rush. It
// prints the night's state as it goes and fails loudly on any error, on a
// firefly that never settles, on dimming or quieting that never happens, or
// on a breathing cue that never arrives. Run: node playtest.mjs
import { createRequire } from 'node:module';
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/home/hatch/workspace/make-fun/pw/package.json');
const { chromium } = require('playwright-core');

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(join(here, 'game'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { response.writeHead(400).end(); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) { response.writeHead(403).end(); return; }
  let size;
  try { const s = statSync(file); if (!s.isFile()) throw new Error(); size = s.size; } catch { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': size });
  createReadStream(file).pipe(response);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (msg) => { if (msg.type() === 'error') errors.push('CONSOLE: ' + msg.text()); });
page.on('pageerror', (err) => errors.push('PAGEERROR: ' + String(err).split('\n')[0]));

const state = () => page.evaluate(() => {
  const L = window.__lullock;
  const w = L.world;
  return {
    phase: w.phase,
    settled: w.settledCount,
    dim: +L.dimLevel(w).toFixed(3),
    hum: +L.humLevel(w).toFixed(4),
    breath: L.breathState(w),
    ringVelocity: +w.ringVelocity.toFixed(3),
  };
});
const log = async (label) => console.log(label, JSON.stringify(await state()));

// The nearest waiting firefly's signed distance, in radians, from its nest.
const nearestDiff = () => page.evaluate(() => {
  const L = window.__lullock;
  const w = L.world;
  let best = null;
  for (let i = 0; i < w.fireflies.length; i += 1) {
    const fly = w.fireflies[i];
    if (fly.settled) continue;
    let diff = (fly.target - L.lullock.nestAngle(i)) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff <= -Math.PI) diff += Math.PI * 2;
    if (best === null || Math.abs(diff) < Math.abs(best)) best = diff;
  }
  return best;
});

await page.goto('http://127.0.0.1:' + port + '/index.html?seed=1', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
await log('title:');
const startState = await state();
if (startState.phase !== 'title' || startState.settled !== 0) {
  console.log('PLAYTEST FAILED: bad opening state');
  process.exit(1);
}

// Drag the ring in small steps toward the nearest waiting firefly. A drag
// moves the ring directly, so the ring stays slow and the fireflies settle.
await page.mouse.move(640, 360);
await page.mouse.down();
let x = 640;
const deadline = Date.now() + 240000;
let lastSettled = 0;
while (Date.now() < deadline) {
  const s = await state();
  if (s.phase === 'breathe' || s.phase === 'goodnight') break;
  if (s.settled !== lastSettled) {
    lastSettled = s.settled;
    await log('settled ' + lastSettled + ':');
  }
  const diff = await nearestDiff();
  if (diff === null) break;
  const step = Math.max(-0.06, Math.min(0.06, diff));
  x += step / 0.004;
  await page.mouse.move(x, 360);
  await page.waitForTimeout(90);
}
await page.mouse.up();
await log('after settling:');
const settledState = await state();
if (settledState.settled !== 8) {
  console.log('PLAYTEST FAILED: only ' + settledState.settled + ' of 8 fireflies settled');
  await browser.close();
  server.close();
  process.exit(1);
}
if (settledState.dim < 0.4) {
  console.log('PLAYTEST FAILED: scene never dimmed (dim=' + settledState.dim + ')');
  await browser.close();
  server.close();
  process.exit(1);
}
if (settledState.hum > 0.03) {
  console.log('PLAYTEST FAILED: hum never quieted (hum=' + settledState.hum + ')');
  await browser.close();
  server.close();
  process.exit(1);
}

// Wait out the breathing cue: three breaths, in 4s and out 6s each.
await page.waitForTimeout(33000);
await log('after breathing:');
const final = await state();
console.log('ERRORS:', errors.length ? errors : 'none');
console.log('PLAYTEST RESULT: phase=' + final.phase + ' settled=' + final.settled + ' dim=' + final.dim + ' hum=' + final.hum);
await browser.close();
server.close();
if (final.phase !== 'goodnight' || final.settled !== 8 || errors.length > 0) process.exit(1);
console.log('PLAYTEST PASSED');
