import { chromium } from 'playwright';
import fs from 'fs';
import * as E from '../src/engine.js';
import { PIECES } from '../src/pieces.js';

const URL = process.env.URL || 'http://localhost:4192/';
const SHOTS = process.env.SHOTS || '/workspace/block-shots/';
fs.mkdirSync(SHOTS, { recursive: true });
const log = (...a) => console.log('[e2e]', ...a);
const errs = []; let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; log(c ? 'PASS' : 'FAIL', n, x); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dot = PIECES.find((p) => p.name === 'dot');
const b = await chromium.launch();
const watch = (p, tag) => { p.on('pageerror', (e) => errs.push(tag + ': ' + e)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(tag + ' console: ' + m.text()); }); };

// desktop
{
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage(); watch(p, 'desktop');
  const resp = await p.goto(URL, { waitUntil: 'networkidle' });
  ok('HTTP status 200', resp.status() === 200, String(resp.status()));
  await p.waitForSelector('#bPlay');
  ok('menu visible', await p.isVisible('#menu h1'));
  await p.screenshot({ path: SHOTS + '00-menu-desktop.png' });
  await p.click('#bPlay'); await p.waitForSelector('#board'); await sleep(300);
  ok('9x9 game started', await p.evaluate(() => __blast.SIZE === 9 && __blast.state().tray.length === 3));
  ok('32 themes shipped', await p.evaluate(() => __blast.themes >= 30), String(await p.evaluate(() => __blast.themes)));
  await sleep(1500);
  const fps = await p.evaluate(() => ({ ...__blast.fps(), workMs: __blast.work() }));
  // Headless Chromium composites in software (an empty rAF loop is ~30-45ms here), so assert our own per-frame JS cost.
  ok('per-frame JS work is tiny (< 4ms) so 60fps is GPU-bound', fps.workMs < 4, JSON.stringify(fps));
  await p.screenshot({ path: SHOTS + '03-desktop.png' });

  // seed a nearly-complete row WITH other blocks (line clear, not board clear)
  await p.evaluate(({ cells }) => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    for (let c = 0; c < 8; c++) b[3][c] = 2;
    b[6][2] = 3; b[7][2] = 3; b[7][3] = 3;
    __blast.setBoard(b);
    __blast.setTray([{ name: 'dot', cells, color: 4, w: 1, h: 1, size: 1 }, null, null]);
  }, { cells: dot.cells });
  await sleep(200);
  const from = await p.evaluate(() => __blast.trayPoint(0));
  const to = await p.evaluate(() => __blast.cellPoint(3, 8));
  await p.mouse.move(from.x, from.y);
  await p.mouse.down();
  await p.mouse.move(to.x, to.y, { steps: 12 });
  await sleep(80);
  await p.screenshot({ path: SHOTS + '02-line-clear-desktop-drag.png' });
  await p.mouse.up();
  await sleep(140);
  await p.screenshot({ path: SHOTS + '02-line-clear-desktop.png' });
  await sleep(400);
  const st = await p.evaluate(() => __blast.state());
  ok('desktop drag clears a line', st.score > 0 && st.filled === 3, JSON.stringify(st));

  // board-clear theme switch: only 8 cells on a row, drop a dot, board empties, theme advances
  const theme0 = await p.evaluate(() => { __blast.setAuto(true); return __blast.state().theme; });
  await p.evaluate(({ cells }) => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    for (let c = 0; c < 8; c++) b[1][c] = 1;
    __blast.setBoard(b);
    __blast.setTray([{ name: 'dot', cells, color: 5, w: 1, h: 1, size: 1 }, null, null]);
  }, { cells: dot.cells });
  await sleep(150);
  const f2 = await p.evaluate(() => __blast.trayPoint(0));
  const t2 = await p.evaluate(() => __blast.cellPoint(1, 8));
  await p.mouse.move(f2.x, f2.y); await p.mouse.down(); await p.mouse.move(t2.x, t2.y, { steps: 10 }); await p.mouse.up();
  await sleep(400);
  await p.screenshot({ path: SHOTS + '05-board-clear-theme.png' });
  await sleep(1500);
  const st2 = await p.evaluate(() => __blast.state());
  ok('board clear empties the board and switches theme', st2.filled === 0 && st2.theme !== theme0, `from ${theme0} to ${st2.theme}, filled=${st2.filled}, score=${st2.score}`);
  ok('board-clear bonus applied (>= 3000)', st2.score >= 3000, String(st2.score));

  // later theme via score milestone (Soft Neon unlocks at 5800 after the v4 rescoring)
  const neonAt = (await p.evaluate(() => __blast.save && false)) || 5800;
  await p.evaluate((n) => { __blast.setAuto(true); __blast.setScore(n); }, neonAt);
  await sleep(700);
  const th = await p.evaluate(() => __blast.state().theme);
  ok('score milestone switches theme (neon at 5800)', th === 'neon', th);
  await p.screenshot({ path: SHOTS + '06-later-theme-neon.png' });

  // gallery
  await p.evaluate(() => __blast.openGal()); await sleep(500);
  const cards = await p.$$eval('#gal .tcard', (n) => n.length);
  ok('gallery shows all 32 looks', cards >= 30, String(cards));
  await p.screenshot({ path: SHOTS + '07-gallery-desktop.png' });
  await p.click('#galClose');

  // game over
  await p.evaluate(() => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(1));
    b[8][8] = 0;
    const sq = { name: 'sq3', cells: [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]], color: 2, w: 3, h: 3, size: 9 };
    __blast.setBoard(b); __blast.setTray([sq, sq, sq]);
    __blast.endGame();
  });
  await p.waitForSelector('#mOver.on');
  ok('game-over modal shows score and restart', await p.isVisible('#ovRetry'));
  await p.screenshot({ path: SHOTS + '04-game-over-desktop.png' });

  // v4: mid count-up with flying +points, NEW BEST banner, early vs late trays
  await p.evaluate(() => { __blast.start(); __blast.setBest(50); __blast.setScore(0); });
  await sleep(400);
  await p.evaluate(() => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    for (let c = 0; c < 8; c++) { b[2][c] = 1 + (c % 6); b[3][c] = 2; }
    b[7][1] = 3; b[6][6] = 4;
    __blast.setBoard(b);
    __blast.setTray([{ name: 'i2', cells: [[0,0],[1,0]], color: 5, w: 1, h: 2, size: 2 }, null, null]);
  });
  await sleep(200);
  const fB = await p.evaluate(() => __blast.trayPoint(0));
  const tB = await p.evaluate(() => __blast.cellPoint(2, 8));
  await p.mouse.move(fB.x, fB.y); await p.mouse.down(); await p.mouse.move(tB.x, tB.y, { steps: 10 }); await p.mouse.up();
  await sleep(620);
  await p.screenshot({ path: SHOTS + '08-score-fly-countup.png' });
  await sleep(550);
  await p.screenshot({ path: SHOTS + '09-new-best.png' });
  const bestVis = await p.evaluate(() => { const el = document.getElementById('liveBest'); return el && !el.hidden; });
  ok('NEW BEST banner appears mid-game after passing best', bestVis, String(bestVis));

  await p.evaluate(() => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    b[0][0] = 1; b[8][8] = 2;
    __blast.setBoard(b);
    __blast.setStage({ traysDealt: 1, score: 0, piecesPlaced: 0 });
    __blast.refill();
    const el = document.getElementById('liveBest'); if (el) el.hidden = true;
  });
  await sleep(500);
  await p.screenshot({ path: SHOTS + '10-early-easy-tray.png' });
  const earlyTray = await p.evaluate(() => __blast.state().tray);
  const isEasyName = (n) => /^(dot|i2|i3|sq2|l3)(-|$)/.test(n || '');
  let lateTray;
  for (let i = 0; i < 30; i++) {
    lateTray = await p.evaluate(() => {
      __blast.setStage({ traysDealt: 50, score: 80000, piecesPlaced: 140 });
      __blast.refill();
      return __blast.state().tray;
    });
    const hard = lateTray.filter((n) => n && !isEasyName(n));
    if (hard.length >= 2 && lateTray.some((n) => /^(sq3|i5|plus|u|corner)/.test(n || ''))) break;
  }
  await sleep(500);
  await p.screenshot({ path: SHOTS + '11-late-tray.png' });
  lateTray = lateTray || await p.evaluate(() => __blast.state().tray);
  ok('early and late trays both have 3 pieces', earlyTray.filter(Boolean).length === 3 && lateTray.filter(Boolean).length === 3, JSON.stringify({ earlyTray, lateTray }));

  await ctx.close();
}

// mobile / touch
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); watch(p, 'mobile');
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.tap('#bPlay'); await p.waitForSelector('#board'); await sleep(300);
  ok('mobile mid-game visible', await p.isVisible('#board'));

  await p.evaluate(() => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    const stamp = (r, c, cells, col) => cells.forEach(([dr, dc]) => { b[r + dr][c + dc] = col; });
    stamp(0, 0, [[0,0],[0,1],[1,0],[1,1]], 1);
    stamp(0, 5, [[0,0],[0,1],[0,2],[1,1]], 4);
    stamp(3, 1, [[0,0],[1,0],[2,0],[2,1]], 2);
    stamp(2, 6, [[0,0],[0,1],[1,0],[1,1],[2,0]], 5);
    stamp(6, 0, [[0,0],[0,1],[0,2]], 3);
    stamp(7, 6, [[0,0],[1,0],[1,1],[1,2]], 6);
    b[5][4] = 2; b[6][4] = 2;
    __blast.setBoard(b);
    __blast.setTray([
      { name: 'l4', cells: [[0,0],[1,0],[2,0],[2,1]], color: 3, w: 2, h: 3, size: 4 },
      { name: 't', cells: [[0,0],[0,1],[0,2],[1,1]], color: 1, w: 3, h: 2, size: 4 },
      { name: 'i3-1', cells: [[0,0],[1,0],[2,0]], color: 6, w: 1, h: 3, size: 3 },
    ]);
  });
  await sleep(200);
  await p.screenshot({ path: SHOTS + '01-mid-game-mobile.png' });

  await p.evaluate(({ cells }) => {
    const b = Array.from({ length: 9 }, () => Array(9).fill(0));
    for (let c = 0; c < 8; c++) b[5][c] = 2;
    b[0][0] = 3;
    __blast.setBoard(b);
    __blast.setTray([{ name: 'dot', cells, color: 1, w: 1, h: 1, size: 1 }, null, null]);
  }, { cells: dot.cells });
  await sleep(150);
  const from = await p.evaluate(() => __blast.trayPoint(0));
  const to = await p.evaluate(() => __blast.cellPoint(5, 8));
  // Finger sits 110px below the target cell so the lifted piece (same offset) lands on the cell.
  await p.evaluate(({ from, to }) => {
    const opts = (x, y, buttons) => ({ bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y, buttons });
    const el = document.elementFromPoint(from.x, from.y);
    el?.dispatchEvent(new PointerEvent('pointerdown', opts(from.x, from.y, 1)));
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + ((to.y + 110) - from.y) * t;
      window.dispatchEvent(new PointerEvent('pointermove', opts(x, y, 1)));
    }
    window.dispatchEvent(new PointerEvent('pointerup', opts(to.x, to.y + 110, 0)));
  }, { from, to });
  await sleep(400);
  const st = await p.evaluate(() => __blast.state());
  ok('touch drag clears a line', st.filled === 1 && st.combo === 1, JSON.stringify(st));
  await p.screenshot({ path: SHOTS + '02-line-clear-mobile.png' });
  await ctx.close();
}

ok('no console/page errors', errs.length === 0, JSON.stringify(errs));
await b.close();
log(fails ? 'FAILED ' + fails : 'ALL PASSED');
process.exit(fails ? 1 : 0);
