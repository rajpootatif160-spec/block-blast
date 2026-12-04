// Pure 9x9 Block Buster rules: place, clear rows+cols together, score, fair trays, themes triggers.
import { PIECES, SMALL, MEDIUM, LARGE } from './pieces.js';
import { THEMES, themeAtScore, nextMilestone } from './themes.js';

export const SIZE = 9;
export const BOARD_CLEAR_BONUS = 300;

export const emptyBoard = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
export const cloneBoard = (b) => b.map((r) => r.slice());
export const countFilled = (b) => b.reduce((n, r) => n + r.filter(Boolean).length, 0);

export function canPlace(board, cells, r, c) {
  for (const [dr, dc] of cells) { const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE || board[rr][cc]) return false; }
  return true;
}
export function placements(board, cells) {
  const out = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (canPlace(board, cells, r, c)) out.push([r, c]);
  return out;
}
export const canFit = (board, cells) => placements(board, cells).length > 0;

export function findLines(board) {
  const rows = [], cols = [];
  for (let i = 0; i < SIZE; i++) {
    if (board[i].every(Boolean)) rows.push(i);
    if (board.every((r) => r[i])) cols.push(i);
  }
  return { rows, cols, n: rows.length + cols.length };
}

export function applyPlace(board, cells, r, c, color) {
  const next = cloneBoard(board);
  for (const [dr, dc] of cells) next[r + dr][c + dc] = color;
  return next;
}

export function applyClear(board, lines) {
  const next = cloneBoard(board);
  for (const r of lines.rows) for (let c = 0; c < SIZE; c++) next[r][c] = 0;
  for (const c of lines.cols) for (let r = 0; r < SIZE; r++) next[r][c] = 0;
  return next;
}

// Score a move. combo is the streak of consecutive clearing moves (1 on the first clear).
export function scoreMove(placed, lines, combo, boardClear) {
  const placePts = placed;
  const cleared = lines.n ? (lines.rows.length + lines.cols.length) * SIZE - (lines.rows.length * lines.cols.length) : 0;
  const clearPts = lines.n ? cleared * 10 * lines.n : 0;
  const comboMul = lines.n ? Math.max(1, combo) : 1;
  const clearTotal = clearPts * comboMul;
  const bonus = boardClear ? BOARD_CLEAR_BONUS * comboMul : 0;
  return { placePts, clearPts: clearTotal, bonus, total: placePts + clearTotal + bonus, cleared, combo: comboMul };
}

export function resolveMove(board, cells, r, c, color, comboIn) {
  if (!canPlace(board, cells, r, c)) return null;
  const placed = applyPlace(board, cells, r, c, color);
  const lines = findLines(placed);
  const combo = lines.n ? comboIn + 1 : 0;
  const cleared = lines.n ? applyClear(placed, lines) : placed;
  const boardClear = lines.n > 0 && countFilled(cleared) === 0;
  const score = scoreMove(cells.length, lines, combo, boardClear);
  return { board: cleared, placed, lines, combo, boardClear, score };
}

export function anyTrayFits(board, tray) {
  return tray.some((p) => p && canFit(board, p.cells));
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const bag = (crowded) => (crowded < 0.25 ? SMALL : crowded < 0.45 ? SMALL.concat(MEDIUM) : crowded < 0.7 ? MEDIUM.concat(SMALL) : LARGE.concat(MEDIUM, SMALL));

export function fillTray(board, rng = Math.random, keep = [null, null, null]) {
  const empty = 1 - countFilled(board) / (SIZE * SIZE);
  const pool = bag(empty);
  for (let attempt = 0; attempt < 120; attempt++) {
    const tray = keep.map((p) => p || { ...pick(pool, rng), color: 1 + Math.floor(rng() * 6) });
    const fits = tray.filter((p) => canFit(board, p.cells)).length;
    if (fits >= 1 && (fits >= 2 || empty > 0.45 || attempt > 50)) return tray;
  }
  // Guarantee at least one fitting piece, prefer a small one.
  const fitting = SMALL.concat(MEDIUM, LARGE).filter((p) => canFit(board, p.cells));
  const must = fitting.length ? { ...pick(fitting, rng), color: 1 + Math.floor(rng() * 6) } : { ...SMALL[0], color: 1 };
  const rest = () => ({ ...pick(pool, rng), color: 1 + Math.floor(rng() * 6) });
  return keep.map((p, i) => p || (i === 0 ? must : rest()));
}

export function newGame(rng = Math.random) {
  const board = emptyBoard();
  return { board, tray: fillTray(board, rng), score: 0, combo: 0, best: 0, over: false, themeIndex: 0, clears: 0 };
}

export { PIECES, THEMES, themeAtScore, nextMilestone };
