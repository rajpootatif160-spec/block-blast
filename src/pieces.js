// Classic Block Blast-style pieces. Each entry is a list of [r,c] cells, already rotated into unique shapes.
const rot = (cells) => {
  const m = Math.max(...cells.map((c) => c[0]));
  return cells.map(([r, c]) => [c, m - r]);
};
const norm = (cells) => {
  const r0 = Math.min(...cells.map((c) => c[0])), c0 = Math.min(...cells.map((c) => c[1]));
  return cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const key = (cells) => norm(cells).map((c) => c.join(',')).join(';');
const variants = (cells) => {
  const seen = new Set(), out = [];
  let cur = cells;
  for (let i = 0; i < 4; i++) { const n = norm(cur), k = key(n); if (!seen.has(k)) { seen.add(k); out.push(n); } cur = rot(cur); }
  return out;
};

const raw = {
  dot: [[0, 0]],
  i2: [[0, 0], [0, 1]],
  i3: [[0, 0], [0, 1], [0, 2]],
  i4: [[0, 0], [0, 1], [0, 2], [0, 3]],
  i5: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  sq2: [[0, 0], [0, 1], [1, 0], [1, 1]],
  sq3: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
  l3: [[0, 0], [1, 0], [1, 1]],
  l4: [[0, 0], [1, 0], [2, 0], [2, 1]],
  l5: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]],
  t: [[0, 0], [0, 1], [0, 2], [1, 1]],
  s: [[1, 0], [1, 1], [0, 1], [0, 2]],
  corner: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
  u: [[0, 0], [1, 0], [1, 1], [1, 2], [0, 2]],
  plus: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]],
};

export const PIECES = [];
for (const [name, cells] of Object.entries(raw)) {
  variants(cells).forEach((c, i) => PIECES.push({ name: name + (i ? `-${i}` : ''), cells: c, w: Math.max(...c.map((x) => x[1])) + 1, h: Math.max(...c.map((x) => x[0])) + 1, size: c.length }));
}

export const SMALL = PIECES.filter((p) => p.size <= 3);
export const MEDIUM = PIECES.filter((p) => p.size >= 3 && p.size <= 5);
export const LARGE = PIECES.filter((p) => p.size >= 5);

const fam = (p) => p.name.split('-')[0];
export const EASY_PIECES = PIECES.filter((p) => ['dot', 'i2', 'i3', 'sq2', 'l3'].includes(fam(p)));
export const MID_PIECES = PIECES.filter((p) => ['i4', 'i5', 'l4', 'l5', 't', 's'].includes(fam(p)));
export const LATE_PIECES = PIECES.filter((p) => ['sq3', 'corner', 'u', 'plus'].includes(fam(p)));
