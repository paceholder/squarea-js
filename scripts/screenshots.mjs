// Regenerates docs/screenshots/*.png by driving the real pages in headless Chrome.
//   npm install && npm run screenshots
// Set CHROME_PATH if Chrome is not in one of the usual places.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs', 'screenshots');

const CHROME = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((p) => p && fs.existsSync(p));
if (!CHROME) {
  console.error('Chrome not found. Set CHROME_PATH to a Chrome or Chromium executable.');
  process.exit(1);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// `help: false` leaves the first-visit rules popup to open by itself.
async function newPage({ help = true } = {}) {
  const page = await (await browser.createBrowserContext()).newPage(); // fresh storage per page
  await page.setViewport({ width: 1000, height: 860, deviceScaleFactor: 1 });
  if (help) {
    await page.evaluateOnNewDocument(() => {
      for (const id of ['duel', 'racing', 'area', 'trainer']) localStorage.setItem(`squarea.helpSeen.${id}`, '1');
    });
  }
  page.on('pageerror', (e) => { throw e; });
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(outDir, name) });

// --- Plaid Duel: a few moves in, played with real clicks and key presses
{
  const page = await newPage();
  await page.goto(base + '#duel', { waitUntil: 'networkidle0' });
  const box = await page.$eval('.duel canvas', (c) => { const b = c.getBoundingClientRect(); return { l: b.left, t: b.top, k: b.width / 680 }; });
  await page.mouse.click(box.l + (40 + 6 * 30) * box.k, box.t + (40 + 6 * 30) * box.k);
  const redToMove = () => page.$eval('.duel-info', (e) => /^Red.s move/.test(e.textContent));
  for (const key of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown']) {
    for (let i = 0; i < 40 && !(await redToMove()); i++) await sleep(100);
    await page.keyboard.press(key);
  }
  for (let i = 0; i < 40 && !(await redToMove()); i++) await sleep(100);
  await shot(page, 'duel.png');
  await page.close();
}

// --- The rules popup that opens on the first visit to a game
{
  const page = await newPage({ help: false });
  await page.goto(base + '#duel', { waitUntil: 'networkidle0' });
  await page.waitForSelector('dialog[open]');
  await sleep(200);
  await shot(page, 'help.png');
  await page.close();
}

// --- Plaid Racing: menu, then a three-car race in progress (Red is driven by the script)
{
  const page = await newPage();
  await page.goto(base + '#racing', { waitUntil: 'networkidle0' });
  await shot(page, 'racing-menu.png');
  await page.$$eval('.racing-num', (b) => b[2].click()); // 3 players
  await page.$$eval('.racing-col:nth-child(3) input[type=radio]', (r) => r[1].click()); // others: computer
  await page.click('.racing-go');
  await page.evaluate(async () => {
    const { chooseMove } = await import('/src/racing/ai.js');
    const ui = window.squarea.games.get('racing')._ui;
    for (let i = 0; i < 10 && !ui.game.over; i++) {
      while (ui.game.turn !== 0 && !ui.game.over) await new Promise((r) => setTimeout(r, 100));
      const c = chooseMove(ui.game, 'Hard');
      if (!c) break;
      ui.playMove(c);
    }
    while (ui.game.turn !== 0 && !ui.game.over) await new Promise((r) => setTimeout(r, 100));
  });
  await sleep(300);
  await shot(page, 'racing.png');
  await page.close();
}

// --- Area Duel: the menu, then a two-human game a few turns in (so the script never waits for a
// computer). The last walk is a stripe, which is not allowed, so it is drawn grey and hatched.
{
  const page = await newPage();
  await page.goto(base + '#area', { waitUntil: 'networkidle0' });
  await page.$$eval('.area-mode', (b) => b[0].click()); // human vs human
  await shot(page, 'area-menu.png');
  await page.click('.area-play');
  await page.evaluate(() => {
    const ui = window.squarea.games.get('area')._ui;
    const game = ui.game;
    for (let turn = 0; turn < 7 && !game.over; turn++) {
      const p = game.turn;
      const options = game.options(game.target, p);
      const [x, y, w, h] = options[(turn * 7) % options.length]; // a spread of legal rectangles
      const corners = [[x, y, x + w, y + h], [x + w, y, x, y + h], [x, y + h, x + w, y], [x + w, y + h, x, y]];
      const c = corners.find((k) => game.validStart(k[0], k[1], p));
      game.startWalk([c[0], c[1]]);
      game.setHead([c[2], c[3]]);
      ui.handleResult(game.submit());
    }
    // leave a 1-wide stripe on screen
    const p = game.turn;
    for (let nx = 0; nx <= game.W; nx++) {
      for (let ny = 0; ny <= game.H; ny++) {
        if (!game.validStart(nx, ny, p) || !game.startWalk([nx, ny])) continue;
        for (const [dx, dy] of [[1, 4], [-1, 4], [1, -4], [-1, -4]]) {
          game.setHead([nx + dx, ny + dy]);
          // a stripe on free squares, so it does not cover anybody's label
          const free = game.free(Math.min(nx, nx + dx), Math.min(ny, ny + dy), Math.abs(dx), Math.abs(dy));
          if (game.walkProblem() && free) { ui.refresh(); return; }
        }
        game.cancelWalk();
      }
    }
  });
  await sleep(300);
  await shot(page, 'area.png');
  await page.close();
}

// --- Area Duel heat map: a prepared answer history, so every colour of the legend is visible
{
  const page = await newPage();
  const history = {
    '7,8': { ok: 1, fail: 4 }, '6,9': { ok: 0, fail: 2 }, '4,7': { ok: 2, fail: 2 }, '8,8': { ok: 5, fail: 3 },
    '3,4': { ok: 2, fail: 0 }, '3,6': { ok: 2, fail: 1 }, '2,2': { ok: 4, fail: 0 }, '2,5': { ok: 6, fail: 0 },
    '5,5': { ok: 9, fail: 0, dt: 18, dn: 9 }, '5,6': { ok: 5, fail: 0 }, '9,9': { ok: 6, fail: 1 }, '3,3': { ok: 4, fail: 0 }, '4,4': { ok: 9, fail: 0, dt: 20, dn: 9 }, '2,3': { ok: 1, fail: 0 },
  };
  await page.evaluateOnNewDocument((h) => localStorage.setItem('squarea.area.stats', JSON.stringify(h)), history);
  await page.goto(base + '#area', { waitUntil: 'networkidle0' });
  await page.click('.area-statsbtn');
  await sleep(300);
  await shot(page, 'area-heat.png');
  await page.close();
}

// --- Times Trainer: a question with an answer half typed, and the miss screen
{
  const page = await newPage();
  const history = { '7,8': { ok: 1, fail: 4 }, '6,9': { ok: 0, fail: 2 }, '5,5': { ok: 9, fail: 0, dt: 12, dn: 9 } };
  await page.evaluateOnNewDocument((h) => localStorage.setItem('squarea.area.stats', JSON.stringify(h)), history);
  await page.goto(base + '#trainer', { waitUntil: 'networkidle0' });
  // a fixed question and a few answers, so the strip at the top has numbers in it
  await page.evaluate(() => {
    const ui = window.squarea.games.get('trainer')._ui;
    for (const [a, b, ok] of [[3, 4, 1], [6, 7, 1], [2, 9, 1], [8, 5, 0], [4, 4, 1]]) ui.session.answer(!!ok, 2.4);
    ui.q = [7, 8];
    ui.refreshFigures();
    ui.ask();
    ui.q = [7, 8];
    ui.task.querySelector('.tr-q').textContent = '7 × 8 =';
  });
  await page.keyboard.type('5');
  await sleep(700); // the flash of the last answer has faded
  await shot(page, 'trainer.png');
  await page.close();
}

await browser.close();
server.close();
console.log('Wrote screenshots to', path.relative(process.cwd(), outDir) || outDir);
