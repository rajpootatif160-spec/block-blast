// Records a mobile line-clear + board-clear sequence and grabs mid-animation stills.
import { chromium } from 'playwright';
import fs from 'fs';
const URL = process.env.URL || 'http://localhost:4192/';
const OUT = process.env.OUT || '/workspace/block-shots/v3/';
fs.mkdirSync(OUT + 'vid', { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, recordVideo: { dir: OUT + 'vid', size: { width: 390, height: 844 } } });
const p = await ctx.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e.stack || e)));
await p.goto(URL, { waitUntil: 'networkidle' });
await sleep(1200);
await p.screenshot({ path: OUT + '00-menu-mobile.png' });
await p.tap('#bPlay'); await sleep(900);
// rich mid-game board
await p.evaluate(() => {
  const b = Array.from({ length: 9 }, () => Array(9).fill(0));
  const put = (r, c, cells, col) => cells.forEach(([a, d]) => { b[r + a][c + d] = col; });
  put(0, 0, [[0,0],[0,1],[1,0],[1,1]], 1); put(0, 6, [[0,0],[0,1],[0,2],[1,2]], 4); put(2, 6, [[0,0],[1,0],[1,1]], 5);
  for (let c = 0; c < 9; c++) if (c !== 4) { b[5][c] = 1 + (c % 6); b[6][c] = 1 + ((c + 2) % 6); }
  for (let r = 0; r < 9; r++) if (r !== 5 && r !== 6 && r !== 0) b[r][4] = r < 5 ? 3 : 2;
  b[0][4] = 0; b[8][0] = 6; b[8][1] = 6; b[7][8] = 5;
  __blast.setBoard(b);
  __blast.setTray([
    { name: 'i2', cells: [[0,0],[1,0]], color: 2 },
    { name: 'l3', cells: [[0,0],[1,0],[1,1]], color: 3 },
    { name: 'sq2', cells: [[0,0],[0,1],[1,0],[1,1]], color: 6 },
  ]);
});
await sleep(900);
await p.screenshot({ path: OUT + '01-mid-game-mobile.png' });
// drag the vertical i2 into (5,4)-(6,4): clears rows 5,6 and column 4 -> 3 lines
const drag = async (slot, r, c, h = 2) => {
  const from = await p.evaluate((i) => __blast.trayPoint(i), slot);
  const to = await p.evaluate(([r, c]) => __blast.cellPoint(r, c), [r, c]);
  const ty = to.y + 110;
  await p.evaluate(([x, y]) => window.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerType: 'touch', bubbles: true, cancelable: true, pointerId: 3 })), [from.x, from.y]);
  for (let i = 1; i <= 18; i++) { const t = i / 18; await p.evaluate(([x, y]) => window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'touch', bubbles: true, cancelable: true, pointerId: 3 })), [from.x + (to.x - from.x) * t, from.y + (ty - from.y) * t]); await sleep(30); }
  await sleep(250);
  return { x: to.x, y: ty };
};
let at = await drag(0, 5.5, 4);
await p.screenshot({ path: OUT + '02-drag-preview-mobile.png' });
await p.evaluate(([x, y]) => window.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, pointerType: 'touch', bubbles: true, pointerId: 3 })), [at.x, at.y]);
await sleep(170); await p.screenshot({ path: OUT + '03-clear-flash.png' });
await sleep(180); await p.screenshot({ path: OUT + '04-clear-shatter.png' });
await sleep(1800);
console.log('after multi clear', JSON.stringify(await p.evaluate(() => __blast.state())));
// board clear: only one row left with a gap
await p.evaluate(() => {
  const b = Array.from({ length: 9 }, () => Array(9).fill(0));
  for (let c = 0; c < 9; c++) if (c !== 3 && c !== 4) b[4][c] = 1 + (c % 6);
  __blast.setBoard(b);
  __blast.setTray([{ name: 'i2h', cells: [[0,0],[0,1]], color: 4 }, null, null]);
});
await sleep(500);
at = await drag(0, 4, 3.5);
await p.evaluate(([x, y]) => window.dispatchEvent(new PointerEvent('pointerup', { clientX: x, clientY: y, pointerType: 'touch', bubbles: true, pointerId: 3 })), [at.x, at.y]);
await sleep(750); await p.screenshot({ path: OUT + '05-board-clear-celebration.png' });
await sleep(1600); await p.screenshot({ path: OUT + '06-new-theme.png' });
console.log('after board clear', JSON.stringify(await p.evaluate(() => __blast.state())));
// game over
await p.evaluate(() => { const b = Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => ((r * 3 + c) % 6) + 1)); b[8][8] = 0; __blast.setBoard(b); __blast.setScore(142100); });
await sleep(600);
await p.evaluate(() => __blast.endGame());
await sleep(2600); await p.screenshot({ path: OUT + '07-game-over.png' });
await ctx.close();
const vids = fs.readdirSync(OUT + 'vid').filter((f) => f.endsWith('.webm'));
if (vids.length) fs.renameSync(OUT + 'vid/' + vids[0], OUT + 'clear.webm');
fs.rmSync(OUT + 'vid', { recursive: true, force: true });
console.log('errors', JSON.stringify(errs));
await b.close();
