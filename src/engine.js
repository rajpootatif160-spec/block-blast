// Pure 9x9 Block Buster rules: place, clear rows+cols together, score, fair trays, theme triggers.
import { PIECES, EASY_PIECES, MID_PIECES, LATE_PIECES } from './pieces.js';
import { THEMES, themeAtScore, nextMilestone } from './themes.js';

export const SIZE = 9;
export const PLACE_UNIT = 50;
export const LINE_BASE = 1000;
export const BOARD_CLEAR_BONUS = 20000;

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

// combo 1 = first clearing turn (1×). Each extra consecutive clear adds +100% (×2, ×3, ×4…).
export function comboMultiplier(combo) {
  return Math.max(1, combo | 0);
}

// Triangular line payout: 1→1000, 2→3000, 3→6000, 4→10000, 5→15000, …
export function lineClearPts(n) {
  if (n < 1) return 0;
  return LINE_BASE * n * (n + 1) / 2;
}

// Score a move. combo is the streak of consecutive clearing moves (1 on the first clear).
// place: 50 per block. line clear: triangular×1000 × comboMul. board clear: 20000 × combo.
export function scoreMove(placed, lines, combo, boardClear) {
  const placePts = placed * PLACE_UNIT;
  const n = lines.n || 0;
  const comboMul = n ? comboMultiplier(combo) : 1;
  const cleared = n ? (lines.rows.length + lines.cols.length) * SIZE - (lines.rows.length * lines.cols.length) : 0;
  const clearPts = n ? lineClearPts(n) * comboMul : 0;
  const bonus = boardClear ? BOARD_CLEAR_BONUS * Math.max(1, combo) : 0;
  return { placePts, clearPts, bonus, total: placePts + clearPts + bonus, cleared, combo: n ? Math.max(1, combo) : 1, comboMul };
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

export function canClearWith(board, cells) {
  for (const [r, c] of placements(board, cells)) {
    if (findLines(applyPlace(board, cells, r, c, 1)).n) return true;
  }
  return false;
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];
const clamp01 = (t) => Math.max(0, Math.min(1, t));
export function smoothstep(x, a, b) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// 0 on the first ~15 trays, then a smooth ramp to 1 around tray 42 (or a high score / many placements).
export function difficulty(stage = {}) {
  const trays = stage.traysDealt ?? 1;
  const score = stage.score ?? 0;
  const placed = stage.piecesPlaced ?? 0;
  return Math.max(
    smoothstep(trays, 15, 42),
    smoothstep(score, 50000, 600000),
    smoothstep(placed, 36, 110),
  );
}

export function poolWeights(d) {
  const t = clamp01(d);
  return {
    easy: 1.0 * (1 - t) * (1 - t) + 0.10,
    mid: 0.06 + 0.48 * t,
    late: 0.55 * t * t,
  };
}

function dealOne(rng, d) {
  const w = poolWeights(d);
  const bags = [[EASY_PIECES, w.easy], [MID_PIECES, w.mid], [LATE_PIECES, w.late]];
  let x = rng() * bags.reduce((s, [, wt]) => s + wt, 0);
  for (const [bag, wt] of bags) {
    x -= wt;
    if (x <= 0) return { ...pick(bag, rng), color: 1 + Math.floor(rng() * 6) };
  }
  return { ...pick(EASY_PIECES, rng), color: 1 + Math.floor(rng() * 6) };
}

function helpfulPool(d) {
  if (d < 0.35) return EASY_PIECES.concat(MID_PIECES);
  return EASY_PIECES.concat(MID_PIECES, LATE_PIECES);
}

function tryHelpful(board, tray, keep, rng, d) {
  const chance = 0.88 * (1 - d * 0.8);
  if (rng() > chance) return tray;
  if (tray.some((p) => p && canClearWith(board, p.cells))) return tray;
  const idxs = keep.map((p, i) => (p ? -1 : i)).filter((i) => i >= 0);
  if (!idxs.length) return tray;
  const helps = helpfulPool(d).filter((p) => canFit(board, p.cells) && canClearWith(board, p.cells));
  if (!helps.length) return tray;
  const i = idxs[Math.floor(rng() * idxs.length)];
  const next = tray.slice();
  next[i] = { ...pick(helps, rng), color: 1 + Math.floor(rng() * 6) };
  return next;
}

export function fillTray(board, rng = Math.random, keep = [null, null, null], stage = {}) {
  const empty = 1 - countFilled(board) / (SIZE * SIZE);
  const d = difficulty(stage);
  for (let attempt = 0; attempt < 120; attempt++) {
    const tray = keep.map((p) => p || dealOne(rng, d));
    const fits = tray.filter((p) => canFit(board, p.cells)).length;
    if (fits >= 1 && (fits >= 2 || empty > 0.45 || attempt > 50)) return tryHelpful(board, tray, keep, rng, d);
  }
  // Guarantee at least one fitting piece, prefer a small/easy one.
  const fitting = EASY_PIECES.concat(MID_PIECES, LATE_PIECES).filter((p) => canFit(board, p.cells));
  const must = fitting.length ? { ...pick(fitting, rng), color: 1 + Math.floor(rng() * 6) } : { ...EASY_PIECES[0], color: 1 };
  const rest = () => dealOne(rng, d);
  return keep.map((p, i) => p || (i === 0 ? must : rest()));
}

export function newGame(rng = Math.random) {
  const board = emptyBoard();
  const stage = { traysDealt: 1, score: 0, piecesPlaced: 0 };
  return { board, tray: fillTray(board, rng, [null, null, null], stage), score: 0, combo: 0, best: 0, over: false, themeIndex: 0, clears: 0, ...stage };
}

export { PIECES, THEMES, themeAtScore, nextMilestone, EASY_PIECES, MID_PIECES, LATE_PIECES };
