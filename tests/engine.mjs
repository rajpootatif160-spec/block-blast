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
ok('first unlock is candy at 1000', THEMES[1].id === 'candy' && THEMES[1].at === 1000);
ok('themeAtScore(1000) is candy', themeAtScore(1000).theme.id === 'candy');
ok('nextMilestone(0) is candy at 1000', nextMilestone(0)?.id === 'candy' && nextMilestone(0).at === 1000);
ok('neon unlocks at 5800', THEMES.find((t) => t.id === 'neon')?.at === 5800);
ok('last look is reachable at 300000', THEMES.at(-1).id === 'storm' && THEMES.at(-1).at === 300000);

const dot = PIECES.find((p) => p.name === 'dot');
ok('classic pieces exist (dot, i2-i5, sq2, sq3, l, t, s)', !!(dot && PIECES.some((p) => p.name.startsWith('i5')) && PIECES.some((p) => p.name === 'sq2') && PIECES.some((p) => p.name === 'sq3') && PIECES.some((p) => p.name.startsWith('t'))));
ok('easy / mid / late pools cover every piece', E.EASY_PIECES.length + E.MID_PIECES.length + E.LATE_PIECES.length === PIECES.length, `${E.EASY_PIECES.length}+${E.MID_PIECES.length}+${E.LATE_PIECES.length} vs ${PIECES.length}`);

// place a 1x1 and clear nothing
let b = E.emptyBoard();
let res = E.resolveMove(b, [[0, 0]], 0, 0, 2, 0);
ok('place a single is 10 points and clears nothing', res && res.board[0][0] === 2 && res.lines.n === 0 && res.score.placePts === 10 && res.score.total === 10, JSON.stringify(res.score));

// fill 8 cells of row 4, place the last, row clears
b = E.emptyBoard(); for (let c = 0; c < 8; c++) b[4][c] = 1;
b[7][1] = 2;
res = E.resolveMove(b, [[0, 0]], 4, 8, 3, 0);
ok('completing a row clears that row', res && res.lines.rows.includes(4) && res.lines.n === 1 && res.board[4].every((v) => v === 0));
ok('1-line clear is 10 + 100', res.score.placePts === 10 && res.score.clearPts === 100 && res.score.bonus === 0 && res.score.total === 110, JSON.stringify(res.score));

// row and column together, leftover so it is not a board clear
b = E.emptyBoard();
for (let c = 0; c < 8; c++) b[0][c] = 1;
for (let r = 1; r < 9; r++) b[r][8] = 1;
b[5][5] = 2;
res = E.resolveMove(b, [[0, 0]], 0, 8, 4, 0);
ok('row and column clear at the same time', res && res.lines.rows.includes(0) && res.lines.cols.includes(8) && res.lines.n === 2);
ok('intersection is not double-counted in board', res.board[0][8] === 0 && res.board[1][8] === 0 && res.board[5][5] === 2);
ok('2-line clear is 10 + 400', res.score.placePts === 10 && res.score.clearPts === 400 && res.score.bonus === 0 && res.score.total === 410, JSON.stringify(res.score));

// 3 lines with a vertical 2-block, leftover so not a board clear
b = E.emptyBoard();
for (let c = 1; c < 9; c++) { b[0][c] = 1; b[1][c] = 1; }
for (let r = 2; r < 9; r++) b[r][0] = 1;
b[7][7] = 3;
res = E.resolveMove(b, [[0, 0], [1, 0]], 0, 0, 4, 0);
ok('3 lines clear together', res && res.lines.n === 3 && res.lines.rows.includes(0) && res.lines.rows.includes(1) && res.lines.cols.includes(0));
ok('3-line clear is 20 + 900', res.score.placePts === 20 && res.score.clearPts === 900 && res.score.total === 920 && !res.boardClear, JSON.stringify(res.score));

// board clear: only one incomplete row, rest empty
b = E.emptyBoard(); for (let c = 0; c < 8; c++) b[2][c] = 5;
res = E.resolveMove(b, [[0, 0]], 2, 8, 5, 0);
ok('clearing the last line is a board clear', res && res.boardClear && E.countFilled(res.board) === 0);
ok('board-clear bonus is 3000 × combo', res.score.bonus === 3000 && res.score.placePts === 10 && res.score.clearPts === 100 && res.score.total === 3110, JSON.stringify(res.score));

// combo increases on consecutive clears: +50% on the line, 3000×combo on the board bonus
res = E.resolveMove(b, [[0, 0]], 2, 8, 5, 1);
ok('combo 2 is 1.5× line and 6000 bonus', res.combo === 2 && res.score.comboMul === 1.5 && res.score.clearPts === 150 && res.score.bonus === 6000 && res.score.total === 6160, JSON.stringify(res.score));

ok('comboMultiplier ramps +50% per streak', E.comboMultiplier(1) === 1 && E.comboMultiplier(2) === 1.5 && E.comboMultiplier(3) === 2 && E.comboMultiplier(5) === 3);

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

// fair tray always has a fitting piece, at every stage
let fair = 0;
for (let i = 0; i < 40; i++) {
  const board = E.emptyBoard();
  let n = 0; while (n < 30) { const r = i % 9, c = (i * 3 + n) % 9; if (!board[r][c]) { board[r][c] = 1; n++; } else n++; if (n > 80) break; }
  const stage = i < 14 ? { traysDealt: 1 } : i < 27 ? { traysDealt: 25 } : { traysDealt: 50, score: 80000, piecesPlaced: 140 };
  const tray = E.fillTray(board, Math.random, [null, null, null], stage);
  if (E.anyTrayFits(board, tray)) fair++;
}
ok('fair trays: at least one piece fits in 40 random boards across stages', fair === 40, `fits=${fair}/40`);

// empty board tray
const t0 = E.fillTray(E.emptyBoard(), () => 0.1);
ok('new tray has 3 pieces', t0.filter(Boolean).length === 3);

function avgSize(stage, n = 500) {
  let sum = 0, c = 0;
  const board = E.emptyBoard();
  for (let i = 0; i < n; i++) {
    const tray = E.fillTray(board, Math.random, [null, null, null], stage);
    tray.forEach((p) => { sum += p.size; c++; });
  }
  return sum / c;
}
const early = avgSize({ traysDealt: 1, score: 0, piecesPlaced: 0 });
const mid = avgSize({ traysDealt: 25, score: 8000, piecesPlaced: 60 });
const late = avgSize({ traysDealt: 50, score: 80000, piecesPlaced: 140 });
ok('average piece size rises with stage', early < mid && mid < late, `early=${early.toFixed(2)} mid=${mid.toFixed(2)} late=${late.toFixed(2)}`);
ok('early trays stay small (under 3.6 average)', early < 3.6, early.toFixed(2));
ok('late trays are clearly bigger (over 4.2 average)', late > 4.2, late.toFixed(2));

const w0 = E.poolWeights(0), w1 = E.poolWeights(1);
ok('early weights favour easy pieces', w0.easy > w0.mid && w0.late < 0.05, JSON.stringify(w0));
ok('late weights favour mid/awkward pieces', w1.late > w1.easy && w1.mid > w1.easy, JSON.stringify(w1));
ok('difficulty is ~0 for the first 15 trays and ~1 late', E.difficulty({ traysDealt: 1 }) === 0 && E.difficulty({ traysDealt: 15 }) === 0 && E.difficulty({ traysDealt: 42 }) === 1, `t1=${E.difficulty({ traysDealt: 1 })} t15=${E.difficulty({ traysDealt: 15 })} t42=${E.difficulty({ traysDealt: 42 })}`);

function helpRate(stage, n = 80) {
  const board = E.emptyBoard();
  for (let c = 0; c < 8; c++) board[4][c] = 1;
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const tray = E.fillTray(board, Math.random, [null, null, null], stage);
    if (tray.some((p) => E.canClearWith(board, p.cells))) hits++;
  }
  return hits / n;
}
const earlyHelp = helpRate({ traysDealt: 1, score: 0, piecesPlaced: 0 });
const lateHelp = helpRate({ traysDealt: 50, score: 80000, piecesPlaced: 140 });
ok('early trays are more likely to include a line-clearing piece', earlyHelp > lateHelp && earlyHelp >= 0.7, `early=${earlyHelp.toFixed(2)} late=${lateHelp.toFixed(2)}`);

console.log(fails ? `FAILED ${fails}` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
