// 32 aesthetic, data-driven block themes. Each is a palette + style + board/background tint.
// Unlock milestones start at 10,000, then stretch so all 32 looks stay reachable over a long game.
const H = (h, s, l) => [h, s, l];
const T = (id, name, at, style, bg, board, colors, grid) => ({ id, name, at, style, bg, board, colors, grid: grid || 'rgba(255,255,255,.07)' });

export const THEMES = [
  T('jewel', 'Jewel', 0, 'gloss', ['#1b1448', '#2a1b6e'], ['#1a1540', '#241c52'], [H(210, 72, 58), H(348, 70, 58), H(150, 55, 48), H(42, 80, 55), H(280, 58, 60), H(190, 60, 50)]),
  T('candy', 'Pastel Candy', 10000, 'candy', ['#3a2748', '#5a3a62'], ['#4a3358', '#5c4068'], [H(340, 55, 72), H(160, 40, 68), H(270, 40, 74), H(20, 55, 72), H(200, 40, 70), H(50, 45, 72)]),
  T('crystal', 'Frosted Glass', 22000, 'glass', ['#1a2a3c', '#2a4060'], ['#243044', '#2e3e58'], [H(200, 40, 72), H(220, 30, 78), H(190, 35, 70), H(260, 25, 76), H(180, 30, 74), H(230, 20, 80)]),
  T('sunset', 'Sunset', 38000, 'gloss', ['#3a1a28', '#5a2a3a'], ['#4a2230', '#5c3040'], [H(18, 75, 68), H(8, 70, 62), H(340, 50, 60), H(280, 40, 58), H(30, 80, 70), H(350, 55, 64)]),
  T('neon', 'Soft Neon', 58000, 'neon', ['#0c0a1c', '#16102e'], ['#12101c', '#1a1630'], [H(300, 80, 62), H(190, 80, 55), H(270, 70, 64), H(150, 70, 52), H(330, 75, 60), H(50, 80, 58)]),
  T('luxe', 'Marble Gold', 82000, 'marble', ['#2a2218', '#3c3224'], ['#2e261c', '#3a3024'], [H(40, 55, 62), H(35, 30, 70), H(25, 20, 64), H(42, 70, 55), H(30, 15, 76), H(38, 45, 50)]),
  T('ocean', 'Ocean', 110000, 'gloss', ['#0c2a32', '#163e4a'], ['#123038', '#1a3e48'], [H(190, 60, 50), H(175, 50, 55), H(200, 55, 58), H(160, 40, 48), H(210, 45, 62), H(185, 65, 45)]),
  T('sakura', 'Sakura', 145000, 'candy', ['#3a2430', '#523040'], ['#422830', '#523844'], [H(350, 55, 74), H(340, 40, 80), H(20, 40, 78), H(330, 30, 72), H(10, 45, 76), H(320, 25, 82)]),
  T('matcha', 'Matcha Forest', 185000, 'matte', ['#1a2a1c', '#243428'], ['#1e2c20', '#283830'], [H(120, 30, 45), H(90, 28, 50), H(140, 25, 42), H(70, 35, 48), H(150, 20, 55), H(100, 22, 40)]),
  T('galaxy', 'Midnight Galaxy', 230000, 'gem', ['#0c0818', '#1a1230'], ['#100c20', '#1a1430'], [H(260, 50, 55), H(280, 45, 62), H(220, 40, 50), H(300, 40, 58), H(240, 30, 68), H(200, 35, 48)], 'rgba(180,160,255,.08)'),
  T('ember', 'Ember Lava', 280000, 'metallic', ['#1c0c0a', '#2e1410'], ['#22100c', '#301814'], [H(18, 80, 50), H(8, 75, 46), H(30, 85, 52), H(0, 70, 42), H(35, 70, 44), H(14, 60, 36)]),
  T('arctic', 'Arctic Ice', 340000, 'glass', ['#14202c', '#1e3040'], ['#182430', '#223444'], [H(200, 40, 78), H(190, 30, 82), H(210, 35, 74), H(180, 25, 80), H(220, 20, 84), H(195, 45, 70)]),
  T('vapor', 'Vaporwave', 405000, 'neon', ['#1a1230', '#2a1a48'], ['#1e1638', '#2c1e4c'], [H(310, 55, 68), H(190, 50, 62), H(270, 45, 66), H(320, 40, 72), H(200, 40, 70), H(280, 35, 60)]),
  T('kraft', 'Kraft Wood', 475000, 'wood', ['#2a2018', '#3a2c20'], ['#2e241c', '#3c3226'], [H(28, 40, 48), H(32, 35, 42), H(22, 38, 52), H(36, 30, 38), H(18, 32, 44), H(30, 28, 56)]),
  T('quartz', 'Rose Quartz', 550000, 'crystal', ['#2c1c24', '#3e2834'], ['#322028', '#402C34'], [H(350, 35, 70), H(20, 25, 74), H(330, 28, 68), H(10, 30, 76), H(340, 20, 80), H(0, 22, 72)]),
  T('ink', 'Midnight Ink', 630000, 'matte', ['#0c1018', '#161c28'], ['#10141c', '#1a2030'], [H(220, 25, 42), H(230, 20, 50), H(210, 18, 36), H(240, 22, 48), H(200, 15, 44), H(250, 18, 38)]),
  T('citrus', 'Citrus Grove', 715000, 'gloss', ['#2a2410', '#3a3418'], ['#2e2814', '#3e381c'], [H(48, 75, 58), H(90, 45, 48), H(35, 80, 56), H(70, 50, 50), H(20, 70, 54), H(100, 35, 44)]),
  T('lilac', 'Lavender Mist', 805000, 'candy', ['#241c34', '#342850'], ['#2a223c', '#3a2e54'], [H(270, 40, 70), H(290, 30, 74), H(250, 35, 68), H(310, 28, 76), H(260, 25, 80), H(280, 35, 64)]),
  T('patina', 'Copper Patina', 900000, 'metallic', ['#1c2018', '#2a3020'], ['#22261c', '#303424'], [H(30, 50, 46), H(170, 25, 42), H(20, 45, 40), H(160, 20, 48), H(35, 40, 52), H(180, 18, 38)]),
  T('pearl', 'Pearl', 1000000, 'glass', ['#242028', '#343038'], ['#2a2630', '#38343c'], [H(30, 15, 82), H(200, 10, 80), H(320, 12, 84), H(50, 12, 78), H(260, 8, 86), H(0, 8, 80)]),
  T('desert', 'Desert Sand', 1110000, 'matte', ['#2c2418', '#3c3220'], ['#32281c', '#403624'], [H(30, 45, 58), H(25, 40, 52), H(38, 35, 62), H(18, 42, 48), H(42, 30, 68), H(22, 28, 44)]),
  T('aurora', 'Aurora', 1230000, 'neon', ['#0c1820', '#142830'], ['#102028', '#182c34'], [H(160, 60, 55), H(280, 50, 60), H(190, 55, 58), H(140, 45, 52), H(300, 40, 62), H(170, 50, 48)]),
  T('cobalt', 'Cobalt', 1360000, 'gem', ['#0c1830', '#142448'], ['#101c38', '#182850'], [H(220, 70, 50), H(210, 60, 56), H(230, 55, 46), H(200, 50, 60), H(240, 45, 52), H(215, 65, 42)]),
  T('champagne', 'Champagne', 1500000, 'metallic', ['#2a2418', '#3a3220'], ['#2e281c', '#3e3624'], [H(40, 50, 68), H(35, 35, 72), H(45, 45, 62), H(30, 40, 76), H(42, 30, 58), H(38, 55, 70)]),
  T('moss', 'Moss Stone', 1650000, 'wood', ['#1a2018', '#282e24'], ['#1e241c', '#2c3228'], [H(100, 18, 40), H(80, 15, 46), H(120, 14, 36), H(90, 20, 50), H(110, 12, 44), H(70, 16, 38)]),
  T('ruby', 'Ruby Noir', 1810000, 'gem', ['#18080c', '#280c14'], ['#1c0a10', '#2c1018'], [H(350, 70, 42), H(0, 65, 38), H(340, 55, 46), H(10, 60, 40), H(355, 45, 50), H(345, 70, 34)]),
  T('cloud', 'Cloud', 1980000, 'candy', ['#202830', '#2c3844'], ['#243038', '#303c48'], [H(210, 20, 82), H(200, 15, 78), H(220, 18, 84), H(190, 12, 80), H(230, 14, 76), H(205, 22, 86)]),
  T('tropical', 'Tropical', 2160000, 'gloss', ['#0c2420', '#163830'], ['#102c28', '#1a3c34'], [H(165, 60, 48), H(45, 70, 56), H(180, 50, 52), H(30, 65, 54), H(150, 45, 46), H(10, 60, 58)]),
  T('slate', 'Slate', 2350000, 'matte', ['#1c2024', '#2a3036'], ['#202428', '#2e343a'], [H(210, 8, 50), H(200, 6, 56), H(220, 8, 44), H(190, 10, 60), H(215, 6, 40), H(205, 12, 52)]),
  T('honey', 'Honey', 2550000, 'gloss', ['#2a200c', '#3c2e14'], ['#2e2410', '#403218'], [H(40, 80, 54), H(32, 75, 50), H(46, 70, 58), H(28, 65, 46), H(50, 60, 62), H(36, 80, 44)]),
  T('orchid', 'Orchid', 2760000, 'crystal', ['#241428', '#341c3c'], ['#2a1830', '#3a2244'], [H(300, 40, 64), H(320, 35, 68), H(280, 38, 60), H(330, 30, 72), H(290, 28, 74), H(310, 42, 58)]),
  T('storm', 'Storm', 3000000, 'metallic', ['#10141c', '#1c2430'], ['#141820', '#202834'], [H(215, 30, 48), H(220, 20, 56), H(200, 25, 42), H(230, 18, 60), H(210, 35, 38), H(225, 15, 52)]),
];

export function themeAtScore(score) {
  let t = THEMES[0], i = 0;
  for (let k = 0; k < THEMES.length; k++) if (score >= THEMES[k].at) { t = THEMES[k]; i = k; }
  return { theme: t, index: i };
}
export function nextMilestone(score) {
  return THEMES.find((t) => t.at > score) || null;
}
export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];
export const THEME_COUNT = THEMES.length;

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rr = (c, x, y, w, h, r) => { const rad = Math.max(0.5, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath(); };

// Hairline gap so neighbouring blocks almost touch (1–2px total).
export const blockGap = (s) => Math.max(0.75, Math.min(1.75, s * 0.028));

export function drawBlock(c, x, y, s, colorIdx, theme, opt = {}) {
  const pal = theme.colors[(colorIdx - 1 + theme.colors.length) % theme.colors.length];
  const [h, sat, l] = pal;
  const gap = opt.gap != null ? opt.gap : blockGap(s);
  const bx = x + gap / 2, by = y + gap / 2, bw = s - gap, bh = s - gap;
  const st = theme.style;
  const rad = st === 'pixel' ? Math.max(0.5, s * 0.04) : Math.max(2, Math.min(5.5, s * 0.16));

  if (opt.ghost) {
    c.save(); c.globalAlpha = opt.invalid ? 0.32 : 0.55;
    rr(c, bx, by, bw, bh, rad);
    c.fillStyle = opt.invalid ? 'hsla(0,80%,55%,.9)' : hsl(h, sat, l, 0.95);
    c.fill();
    c.strokeStyle = opt.invalid ? 'hsla(0,80%,75%,.95)' : hsl(h, sat, Math.min(92, l + 22), 0.95);
    c.lineWidth = 1.5; c.stroke();
    c.restore(); return;
  }
  if (opt.gray) {
    rr(c, bx, by, bw, bh, rad);
    c.fillStyle = 'hsla(230,12%,42%,.4)'; c.fill();
    c.strokeStyle = 'hsla(230,12%,70%,.18)'; c.lineWidth = 1; c.stroke();
    return;
  }

  c.save();
  if (opt.scale && opt.scale !== 1) {
    c.translate(x + s / 2, y + s / 2);
    c.scale(opt.scale, 2 - opt.scale); // slight squash on the inverse axis when popping
    c.translate(-(x + s / 2), -(y + s / 2));
  }

  // Soft contact shadow (kept tiny so it doesn't reopen gaps)
  if (!opt.noShadow) {
    c.shadowColor = 'rgba(0,0,0,.28)';
    c.shadowBlur = Math.max(1, s * 0.06);
    c.shadowOffsetY = Math.max(0.6, s * 0.04);
  }

  // Neon / gem bloom sits under the body
  if (st === 'neon' || st === 'gem') {
    c.shadowColor = hsl(h, sat, l, 0.65);
    c.shadowBlur = s * (st === 'neon' ? 0.38 : 0.2);
    c.shadowOffsetY = 0;
  }

  rr(c, bx, by, bw, bh, rad);
  const g = c.createLinearGradient(bx, by, bx, by + bh);
  const glass = st === 'glass' || st === 'crystal';
  const topL = clamp(l + (glass ? 20 : 18), 8, 92);
  const midL = clamp(l + 2, 6, 88);
  const botL = clamp(l - (st === 'matte' ? 10 : 16), 6, 80);
  g.addColorStop(0, hsl(h, sat, topL, glass ? 0.92 : 1));
  g.addColorStop(0.42, hsl(h, sat, midL, glass ? 0.88 : 1));
  g.addColorStop(1, hsl(h, Math.max(18, sat - (st === 'metallic' ? 8 : 0)), botL, glass ? 0.86 : 1));
  c.fillStyle = g; c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;

  // Clip texture + bevel to the rounded body
  c.save();
  rr(c, bx, by, bw, bh, rad); c.clip();

  // Theme textures (subtle — the 3D bevel stays consistent)
  if (st === 'marble' || st === 'crystal') {
    c.strokeStyle = hsl(h, sat * 0.4, clamp(l - 18, 10, 80), 0.35); c.lineWidth = Math.max(1, s * 0.03);
    c.beginPath(); c.moveTo(bx + bw * 0.08, by + bh * 0.28); c.quadraticCurveTo(bx + bw * 0.4, by + bh * 0.5, bx + bw * 0.92, by + bh * 0.22); c.stroke();
    c.beginPath(); c.moveTo(bx + bw * 0.15, by + bh * 0.72); c.quadraticCurveTo(bx + bw * 0.58, by + bh * 0.55, bx + bw * 0.88, by + bh * 0.82); c.stroke();
  } else if (st === 'wood') {
    c.strokeStyle = hsl(h, sat, clamp(l - 16, 8, 70), 0.4); c.lineWidth = 1;
    for (let i = 1; i <= 3; i++) { c.beginPath(); c.moveTo(bx + 1, by + bh * (i / 4)); c.lineTo(bx + bw - 1, by + bh * (i / 4) + 1.2); c.stroke(); }
  } else if (st === 'metallic') {
    const m = c.createLinearGradient(bx, by, bx + bw, by + bh);
    m.addColorStop(0, 'rgba(255,255,255,.18)'); m.addColorStop(0.45, 'rgba(255,255,255,0)'); m.addColorStop(0.55, 'rgba(0,0,0,.12)'); m.addColorStop(1, 'rgba(255,255,255,.12)');
    c.fillStyle = m; c.fillRect(bx, by, bw, bh);
  } else if (st === 'gem') {
    c.beginPath(); c.moveTo(bx + bw * 0.5, by + 1); c.lineTo(bx + bw - 1, by + bh * 0.45); c.lineTo(bx + bw * 0.5, by + bh - 1); c.lineTo(bx + 1, by + bh * 0.45); c.closePath();
    c.fillStyle = hsl(h, sat, 95, 0.16); c.fill();
  } else if (st === 'pixel') {
    const q = Math.max(2, Math.floor(bw / 5));
    c.fillStyle = hsl(h, sat, clamp(l + 16, 10, 94)); c.fillRect(bx, by, q, bh); c.fillRect(bx, by, bw, q);
    c.fillStyle = hsl(h, sat, clamp(l - 16, 6, 80)); c.fillRect(bx + bw - q, by, q, bh); c.fillRect(bx, by + bh - q, bw, q);
  }

  // Chunky 3D bevel: light top/left, dark bottom/right
  const e = Math.max(1.2, s * 0.07);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = e; c.lineCap = 'round';
  c.beginPath(); c.moveTo(bx + rad, by + e * 0.45); c.lineTo(bx + bw - rad, by + e * 0.45); c.stroke();
  c.beginPath(); c.moveTo(bx + e * 0.45, by + rad); c.lineTo(bx + e * 0.45, by + bh - rad); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.32)';
  c.beginPath(); c.moveTo(bx + rad, by + bh - e * 0.45); c.lineTo(bx + bw - rad, by + bh - e * 0.45); c.stroke();
  c.beginPath(); c.moveTo(bx + bw - e * 0.45, by + rad); c.lineTo(bx + bw - e * 0.45, by + bh - rad); c.stroke();

  // Soft gloss cap
  const gloss = st === 'matte' ? 0.16 : st === 'candy' || st === 'glass' ? 0.42 : 0.32;
  c.fillStyle = `rgba(255,255,255,${gloss})`;
  rr(c, bx + bw * 0.12, by + bh * 0.08, bw * 0.58, bh * 0.22, Math.max(1, rad * 0.8)); c.fill();

  // Idle shimmer streak
  if (opt.shimmer != null) {
    const sh = opt.shimmer;
    const cx = bx + (sh * 1.4 - 0.2) * bw;
    const sg = c.createLinearGradient(cx - bw * 0.12, by, cx + bw * 0.12, by + bh);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.28)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sg; c.fillRect(bx, by, bw, bh);
  }
  c.restore();

  // Crisp rim
  c.strokeStyle = hsl(h, sat, clamp(l - 22, 4, 70), 0.45); c.lineWidth = 1;
  rr(c, bx + 0.5, by + 0.5, bw - 1, bh - 1, Math.max(0.5, rad - 0.5)); c.stroke();
  if (st === 'marble') { c.strokeStyle = 'hsla(40,70%,62%,.45)'; c.lineWidth = 1.1; rr(c, bx, by, bw, bh, rad); c.stroke(); }
  c.restore();
}

export function cssBg(theme) {
  return `linear-gradient(160deg, ${theme.bg[1]} 0%, ${theme.bg[0]} 55%, #070614 140%)`;
}
export function boardFill(theme, i) { return i ? theme.board[1] : theme.board[0]; }
