// shots.mjs — take Lullock's screenshots headless with Playwright.
// Serves game/ on a local port, opens each deterministic ?shot= state at
// 1280x720 and saves a JPEG into screenshots/. Run: node shots.mjs
// Playwright-core lives in ~/workspace/make-fun/pw and drives the Chromium
// already in ~/.cache/ms-playwright.
import { createRequire } from 'node:module';
import { createReadStream, statSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire('/home/hatch/workspace/make-fun/pw/package.json');
const { chromium } = require('playwright-core');

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = resolve(join(here, 'game'));
const shotsDir = join(here, 'screenshots');
mkdirSync(shotsDir, { recursive: true });

const SHOTS = [
  { name: '1-start.jpg', query: '?shot=start&seed=1' },
  { name: '2-play.jpg', query: '?shot=play&seed=1' },
  { name: '3-dim.jpg', query: '?shot=dim&seed=1' },
  { name: '4-breathe.jpg', query: '?shot=breathe&seed=1' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('bad request');
    return;
  }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  let size;
  try {
    const stats = statSync(file);
    if (!stats.isFile()) throw new Error('not a file');
    size = stats.size;
  } catch {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': size,
    'cache-control': 'no-store',
  });
  createReadStream(file).pipe(response);
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;
console.log('serving game/ on port ' + port);

const browser = await chromium.launch({
  executablePath: '/home/hatch/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('CONSOLE ERROR:', msg.text());
});
page.on('pageerror', (err) => console.log('PAGE ERROR:', String(err).split('\n')[0]));

for (const shot of SHOTS) {
  const url = 'http://127.0.0.1:' + port + '/index.html' + shot.query;
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
  const outPath = join(shotsDir, shot.name);
  let quality = 80;
  await page.screenshot({ path: outPath, type: 'jpeg', quality });
  let size = statSync(outPath).size;
  if (size > 262144) {
    quality = 62;
    await page.screenshot({ path: outPath, type: 'jpeg', quality });
    size = statSync(outPath).size;
  }
  console.log(shot.name + '  ' + size + ' bytes  quality=' + quality + (size > 262144 ? '  OVER 256KiB!' : ''));
}

await browser.close();
server.close();
console.log('done');
