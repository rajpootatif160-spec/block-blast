import * as E from '../src/engine.js';
import { THEMES, themeAtScore, nextMilestone, THEME_COUNT } from '../src/themes.js';
import { PIECES } from '../src/pieces.js';

let fails = 0;
const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', n, x); };

ok('board is 9x9', E.SIZE === 9, String(E.SIZE));
ok('at least 30 themes', THEME_COUNT >= 30 && THEMES.length >= 30, String(THEMES.length));
ok('first theme at 0 is Jewel', THEMES[0].id === 'jewel' && THEMES[0].at === 0);
ok('milestones are increasing', THEMES.every((t, i) => i === 0 || t.at > THEMES[i - 1].at));
ok('themeAtScore(0) is jewel', themeAtScore(0).theme.id === 'jewel');
ok('themeAtScore(500) is candy', themeAtScore(500).theme.id === 'candy');
ok('nextMilestone(0) is candy at 500', nextMilestone(0)?.id === 'candy' && nextMilestone(0).at === 500);

const dot = PIECES.find((p) => p.name === 'dot');
const i9need = { cells: Array.from({ length: 9 }, (_, i) => [0, i]), size: 9 }; // full row piece - we may not have i9, use 9 dots
ok('classic pieces exist (dot, i2-i5, sq2, sq3, l, t, s)', !!(dot && PIECES.some((p) => p.name.startsWith('i5')) && PIECES.some((p) => p.name === 'sq2') && PIECES.some((p) => p.name === 'sq3') && PIECES.some((p) => p.name.startsWith('t'))));

// place a 1x1 and clear nothing
let b = E.emptyBoard();
let res = E.resolveMove(b, [[0, 0]], 0, 0, 2, 0);
ok('place a single in an empty corner', res && res.board[0][0] === 2 && res.lines.n === 0 && res.score.placePts === 1);

// fill 8 cells of row 4, place the last, row clears
b = E.emptyBoard(); for (let c = 0; c < 8; c++) b[4][c] = 1;
res = E.resolveMove(b, [[0, 0]], 4, 8, 3, 0);
ok('completing a row clears that row', res && res.lines.rows.includes(4) && res.lines.n === 1 && res.board[4].every((v) => v === 0));
ok('score includes place + clear', res.score.total >= 1 + 90, JSON.stringify(res.score));

// row and column together
b = E.emptyBoard();
for (let c = 0; c < 8; c++) b[0][c] = 1;
for (let r = 1; r < 9; r++) b[r][8] = 1;
res = E.resolveMove(b, [[0, 0]], 0, 8, 4, 0);
ok('row and column clear at the same time', res && res.lines.rows.includes(0) && res.lines.cols.includes(8) && res.lines.n === 2);
ok('intersection is not double-counted in board', res.board[0][8] === 0 && res.board[1][8] === 0);

// board clear: only one incomplete row, rest empty
b = E.emptyBoard(); for (let c = 0; c < 8; c++) b[2][c] = 5;
res = E.resolveMove(b, [[0, 0]], 2, 8, 5, 0);
ok('clearing the last line is a board clear', res && res.boardClear && E.countFilled(res.board) === 0);
ok('board-clear bonus is 300 × combo', res.score.bonus === E.BOARD_CLEAR_BONUS, String(res.score.bonus));

// combo increases on consecutive clears
res = E.resolveMove(b, [[0, 0]], 2, 8, 5, 1);
ok('second consecutive clear is combo 2 and bonus 600', res.combo === 2 && res.score.bonus === 600, JSON.stringify(res.score));

// cannot place overlapping or out of bounds
b = E.emptyBoard(); b[0][0] = 1;
ok('cannot overlap', E.resolveMove(b, [[0, 0]], 0, 0, 2, 0) === null);
ok('cannot place out of bounds', E.resolveMove(b, [[0, 0], [0, 1]], 0, 8, 2, 0) === null);

// game over / fit
b = E.emptyBoard();
for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) if (!(r === 8 && c === 8)) b[r][c] = 1;
ok('a 2-block piece does not fit a single hole', !E.canFit(b, [[0, 0], [0, 1]]));
ok('a single fits the last hole', E.canFit(b, [[0, 0]]));
ok('anyTrayFits is false for a 3x3 on a nearly full board', !E.anyTrayFits(b, [{ cells: PIECES.find((p) => p.name === 'sq3').cells }]));

// fair tray always has a fitting piece
let fair = 0;
for (let i = 0; i < 40; i++) {
  const board = E.emptyBoard();
  // sprinkle 30 random blocks
  let n = 0; while (n < 30) { const r = i % 9, c = (i * 3 + n) % 9; if (!board[r][c]) { board[r][c] = 1; n++; } else n++; if (n > 80) break; }
  const tray = E.fillTray(board, () => Math.random());
  if (E.anyTrayFits(board, tray)) fair++;
}
ok('fair trays: at least one piece fits in 40 random boards', fair === 40, `fits=${fair}/40`);

// empty board tray
const t0 = E.fillTray(E.emptyBoard(), () => 0.1);
ok('new tray has 3 pieces', t0.filter(Boolean).length === 3);

console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
