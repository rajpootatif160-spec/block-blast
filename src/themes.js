// 32 aesthetic, data-driven block themes. Each is a palette + style + board/background tint.
// Unlock milestones grow from 0, then roughly every 500–1500+ points.
const H = (h, s, l) => [h, s, l];
const T = (id, name, at, style, bg, board, colors, grid) => ({ id, name, at, style, bg, board, colors, grid: grid || 'rgba(255,255,255,.07)' });

export const THEMES = [
  T('jewel', 'Jewel', 0, 'gloss', ['#1b1448', '#2a1b6e'], ['#1a1540', '#241c52'], [H(210, 72, 58), H(348, 70, 58), H(150, 55, 48), H(42, 80, 55), H(280, 58, 60), H(190, 60, 50)]),
  T('candy', 'Pastel Candy', 500, 'candy', ['#3a2748', '#5a3a62'], ['#4a3358', '#5c4068'], [H(340, 55, 72), H(160, 40, 68), H(270, 40, 74), H(20, 55, 72), H(200, 40, 70), H(50, 45, 72)]),
  T('crystal', 'Frosted Glass', 1200, 'glass', ['#1a2a3c', '#2a4060'], ['#243044', '#2e3e58'], [H(200, 40, 72), H(220, 30, 78), H(190, 35, 70), H(260, 25, 76), H(180, 30, 74), H(230, 20, 80)]),
  T('sunset', 'Sunset', 2000, 'gloss', ['#3a1a28', '#5a2a3a'], ['#4a2230', '#5c3040'], [H(18, 75, 68), H(8, 70, 62), H(340, 50, 60), H(280, 40, 58), H(30, 80, 70), H(350, 55, 64)]),
  T('neon', 'Soft Neon', 3000, 'neon', ['#0c0a1c', '#16102e'], ['#12101c', '#1a1630'], [H(300, 80, 62), H(190, 80, 55), H(270, 70, 64), H(150, 70, 52), H(330, 75, 60), H(50, 80, 58)]),
  T('luxe', 'Marble Gold', 4200, 'marble', ['#2a2218', '#3c3224'], ['#2e261c', '#3a3024'], [H(40, 55, 62), H(35, 30, 70), H(25, 20, 64), H(42, 70, 55), H(30, 15, 76), H(38, 45, 50)]),
  T('ocean', 'Ocean', 5600, 'gloss', ['#0c2a32', '#163e4a'], ['#123038', '#1a3e48'], [H(190, 60, 50), H(175, 50, 55), H(200, 55, 58), H(160, 40, 48), H(210, 45, 62), H(185, 65, 45)]),
  T('sakura', 'Sakura', 7200, 'candy', ['#3a2430', '#523040'], ['#422830', '#523844'], [H(350, 55, 74), H(340, 40, 80), H(20, 40, 78), H(330, 30, 72), H(10, 45, 76), H(320, 25, 82)]),
  T('matcha', 'Matcha Forest', 9000, 'matte', ['#1a2a1c', '#243428'], ['#1e2c20', '#283830'], [H(120, 30, 45), H(90, 28, 50), H(140, 25, 42), H(70, 35, 48), H(150, 20, 55), H(100, 22, 40)]),
  T('galaxy', 'Midnight Galaxy', 11000, 'gem', ['#0c0818', '#1a1230'], ['#100c20', '#1a1430'], [H(260, 50, 55), H(280, 45, 62), H(220, 40, 50), H(300, 40, 58), H(240, 30, 68), H(200, 35, 48)], 'rgba(180,160,255,.08)'),
  T('ember', 'Ember Lava', 13500, 'metallic', ['#1c0c0a', '#2e1410'], ['#22100c', '#301814'], [H(18, 80, 50), H(8, 75, 46), H(30, 85, 52), H(0, 70, 42), H(35, 70, 44), H(14, 60, 36)]),
  T('arctic', 'Arctic Ice', 16500, 'glass', ['#14202c', '#1e3040'], ['#182430', '#223444'], [H(200, 40, 78), H(190, 30, 82), H(210, 35, 74), H(180, 25, 80), H(220, 20, 84), H(195, 45, 70)]),
  T('vapor', 'Vaporwave', 20000, 'neon', ['#1a1230', '#2a1a48'], ['#1e1638', '#2c1e4c'], [H(310, 55, 68), H(190, 50, 62), H(270, 45, 66), H(320, 40, 72), H(200, 40, 70), H(280, 35, 60)]),
  T('kraft', 'Kraft Wood', 24000, 'wood', ['#2a2018', '#3a2c20'], ['#2e241c', '#3c3226'], [H(28, 40, 48), H(32, 35, 42), H(22, 38, 52), H(36, 30, 38), H(18, 32, 44), H(30, 28, 56)]),
  T('quartz', 'Rose Quartz', 28500, 'crystal', ['#2c1c24', '#3e2834'], ['#322028', '#402C34'], [H(350, 35, 70), H(20, 25, 74), H(330, 28, 68), H(10, 30, 76), H(340, 20, 80), H(0, 22, 72)]),
  T('ink', 'Midnight Ink', 33500, 'matte', ['#0c1018', '#161c28'], ['#10141c', '#1a2030'], [H(220, 25, 42), H(230, 20, 50), H(210, 18, 36), H(240, 22, 48), H(200, 15, 44), H(250, 18, 38)]),
  T('citrus', 'Citrus Grove', 39000, 'gloss', ['#2a2410', '#3a3418'], ['#2e2814', '#3e381c'], [H(48, 75, 58), H(90, 45, 48), H(35, 80, 56), H(70, 50, 50), H(20, 70, 54), H(100, 35, 44)]),
  T('lilac', 'Lavender Mist', 45000, 'candy', ['#241c34', '#342850'], ['#2a223c', '#3a2e54'], [H(270, 40, 70), H(290, 30, 74), H(250, 35, 68), H(310, 28, 76), H(260, 25, 80), H(280, 35, 64)]),
  T('patina', 'Copper Patina', 51500, 'metallic', ['#1c2018', '#2a3020'], ['#22261c', '#303424'], [H(30, 50, 46), H(170, 25, 42), H(20, 45, 40), H(160, 20, 48), H(35, 40, 52), H(180, 18, 38)]),
  T('pearl', 'Pearl', 58500, 'glass', ['#242028', '#343038'], ['#2a2630', '#38343c'], [H(30, 15, 82), H(200, 10, 80), H(320, 12, 84), H(50, 12, 78), H(260, 8, 86), H(0, 8, 80)]),
  T('desert', 'Desert Sand', 66000, 'matte', ['#2c2418', '#3c3220'], ['#32281c', '#403624'], [H(30, 45, 58), H(25, 40, 52), H(38, 35, 62), H(18, 42, 48), H(42, 30, 68), H(22, 28, 44)]),
  T('aurora', 'Aurora', 74000, 'neon', ['#0c1820', '#142830'], ['#102028', '#182c34'], [H(160, 60, 55), H(280, 50, 60), H(190, 55, 58), H(140, 45, 52), H(300, 40, 62), H(170, 50, 48)]),
  T('cobalt', 'Cobalt', 82500, 'gem', ['#0c1830', '#142448'], ['#101c38', '#182850'], [H(220, 70, 50), H(210, 60, 56), H(230, 55, 46), H(200, 50, 60), H(240, 45, 52), H(215, 65, 42)]),
  T('champagne', 'Champagne', 91500, 'metallic', ['#2a2418', '#3a3220'], ['#2e281c', '#3e3624'], [H(40, 50, 68), H(35, 35, 72), H(45, 45, 62), H(30, 40, 76), H(42, 30, 58), H(38, 55, 70)]),
  T('moss', 'Moss Stone', 101000, 'wood', ['#1a2018', '#282e24'], ['#1e241c', '#2c3228'], [H(100, 18, 40), H(80, 15, 46), H(120, 14, 36), H(90, 20, 50), H(110, 12, 44), H(70, 16, 38)]),
  T('ruby', 'Ruby Noir', 111500, 'gem', ['#18080c', '#280c14'], ['#1c0a10', '#2c1018'], [H(350, 70, 42), H(0, 65, 38), H(340, 55, 46), H(10, 60, 40), H(355, 45, 50), H(345, 70, 34)]),
  T('cloud', 'Cloud', 122500, 'candy', ['#202830', '#2c3844'], ['#243038', '#303c48'], [H(210, 20, 82), H(200, 15, 78), H(220, 18, 84), H(190, 12, 80), H(230, 14, 76), H(205, 22, 86)]),
  T('tropical', 'Tropical', 134000, 'gloss', ['#0c2420', '#163830'], ['#102c28', '#1a3c34'], [H(165, 60, 48), H(45, 70, 56), H(180, 50, 52), H(30, 65, 54), H(150, 45, 46), H(10, 60, 58)]),
  T('slate', 'Slate', 146000, 'matte', ['#1c2024', '#2a3036'], ['#202428', '#2e343a'], [H(210, 8, 50), H(200, 6, 56), H(220, 8, 44), H(190, 10, 60), H(215, 6, 40), H(205, 12, 52)]),
  T('honey', 'Honey', 158500, 'gloss', ['#2a200c', '#3c2e14'], ['#2e2410', '#403218'], [H(40, 80, 54), H(32, 75, 50), H(46, 70, 58), H(28, 65, 46), H(50, 60, 62), H(36, 80, 44)]),
  T('orchid', 'Orchid', 171500, 'crystal', ['#241428', '#341c3c'], ['#2a1830', '#3a2244'], [H(300, 40, 64), H(320, 35, 68), H(280, 38, 60), H(330, 30, 72), H(290, 28, 74), H(310, 42, 58)]),
  T('storm', 'Storm', 185000, 'metallic', ['#10141c', '#1c2430'], ['#141820', '#202834'], [H(215, 30, 48), H(220, 20, 56), H(200, 25, 42), H(230, 18, 60), H(210, 35, 38), H(225, 15, 52)]),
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
const rr = (c, x, y, w, h, r) => { const rad = Math.max(1, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath(); };

export function drawBlock(c, x, y, s, colorIdx, theme, opt = {}) {
  const pal = theme.colors[(colorIdx - 1 + theme.colors.length) % theme.colors.length];
  const [h, sat, l] = pal;
  const pad = opt.gap != null ? opt.gap : Math.max(1.2, s * 0.08);
  const bx = x + pad, by = y + pad, bw = s - pad * 2, bh = s - pad * 2, rad = Math.max(2, s * 0.18);
  if (opt.ghost) {
    c.save(); c.globalAlpha = opt.invalid ? 0.28 : 0.5;
    rr(c, bx, by, bw, bh, rad); c.fillStyle = opt.invalid ? 'hsla(0,80%,55%,.85)' : hsl(h, sat, l, 0.9); c.fill();
    c.strokeStyle = opt.invalid ? 'hsla(0,80%,70%,.9)' : hsl(h, sat, Math.min(90, l + 18), 0.9); c.lineWidth = 1.5; c.stroke();
    c.restore(); return;
  }
  if (opt.gray) { rr(c, bx, by, bw, bh, rad); c.fillStyle = 'hsla(220,10%,45%,.35)'; c.fill(); c.strokeStyle = 'hsla(220,10%,70%,.2)'; c.lineWidth = 1; c.stroke(); return; }

  c.save();
  const st = theme.style;
  // drop shadow
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = s * 0.12; c.shadowOffsetY = s * 0.06;
  rr(c, bx, by, bw, bh, rad);
  if (st === 'glass' || st === 'crystal') {
    const g = c.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(92, l + 16), 0.85)); g.addColorStop(1, hsl(h, sat, l - 8, 0.75));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.45)'; rr(c, bx + bw * 0.1, by + bh * 0.08, bw * 0.55, bh * 0.28, rad); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; rr(c, bx, by, bw, bh, rad); c.stroke();
  } else if (st === 'neon') {
    c.shadowColor = hsl(h, sat, l, 0.85); c.shadowBlur = s * 0.45; c.shadowOffsetY = 0;
    const g = c.createLinearGradient(bx, by, bx, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(75, l + 10))); g.addColorStop(1, hsl(h, sat, Math.max(22, l - 18)));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.fillStyle = hsl(h, 40, 92, 0.35); rr(c, bx + bw * 0.15, by + bh * 0.1, bw * 0.5, bh * 0.22, rad); c.fill();
  } else if (st === 'marble') {
    const g = c.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(88, l + 12))); g.addColorStop(0.5, hsl(h, sat, l)); g.addColorStop(1, hsl(h, sat, l - 10));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.strokeStyle = hsl(h, sat * 0.4, l - 18, 0.35); c.lineWidth = 1;
    c.beginPath(); c.moveTo(bx + bw * 0.1, by + bh * 0.3); c.quadraticCurveTo(bx + bw * 0.4, by + bh * 0.5, bx + bw * 0.9, by + bh * 0.25); c.stroke();
    c.beginPath(); c.moveTo(bx + bw * 0.2, by + bh * 0.7); c.quadraticCurveTo(bx + bw * 0.6, by + bh * 0.55, bx + bw * 0.85, by + bh * 0.8); c.stroke();
    // gold edge
    c.strokeStyle = 'hsla(40,70%,60%,.55)'; c.lineWidth = 1.2; rr(c, bx, by, bw, bh, rad); c.stroke();
  } else if (st === 'wood') {
    const g = c.createLinearGradient(bx, by, bx + bw, by);
    g.addColorStop(0, hsl(h, sat, l - 8)); g.addColorStop(0.5, hsl(h, sat, l + 4)); g.addColorStop(1, hsl(h, sat, l - 6));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.strokeStyle = hsl(h, sat, l - 16, 0.45); c.lineWidth = 1;
    for (let i = 1; i <= 3; i++) { c.beginPath(); c.moveTo(bx + 2, by + bh * (i / 4)); c.lineTo(bx + bw - 2, by + bh * (i / 4) + 1); c.stroke(); }
  } else if (st === 'metallic') {
    const g = c.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(80, l + 18))); g.addColorStop(0.45, hsl(h, sat, l)); g.addColorStop(0.55, hsl(h, sat, l - 10)); g.addColorStop(1, hsl(h, sat, l + 6));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.strokeStyle = hsl(h, sat, Math.min(90, l + 20), 0.5); c.lineWidth = 1.2; rr(c, bx, by, bw, bh, rad); c.stroke();
  } else if (st === 'gem') {
    const g = c.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(80, l + 16))); g.addColorStop(0.5, hsl(h, sat, l)); g.addColorStop(1, hsl(h, sat, l - 14));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.beginPath(); c.moveTo(bx + bw * 0.5, by + 2); c.lineTo(bx + bw - 2, by + bh * 0.45); c.lineTo(bx + bw * 0.5, by + bh - 2); c.lineTo(bx + 2, by + bh * 0.45); c.closePath();
    c.fillStyle = hsl(h, sat, 92, 0.18); c.fill();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(bx + bw * 0.3, by + bh * 0.28, s * 0.08, 0, 7); c.fill();
  } else if (st === 'pixel') {
    c.shadowBlur = 0; const q = Math.max(2, Math.floor(bw / 4));
    c.fillStyle = hsl(h, sat, l); c.fillRect(bx, by, bw, bh);
    c.fillStyle = hsl(h, sat, l + 14); c.fillRect(bx, by, q, bh); c.fillRect(bx, by, bw, q);
    c.fillStyle = hsl(h, sat, l - 14); c.fillRect(bx + bw - q, by, q, bh); c.fillRect(bx, by + bh - q, bw, q);
  } else if (st === 'matte') {
    c.fillStyle = hsl(h, sat, l); c.fill(); c.shadowBlur = 0;
    c.fillStyle = hsl(h, sat, l + 10, 0.35); rr(c, bx, by, bw, bh * 0.45, rad); c.fill();
  } else if (st === 'candy') {
    const g = c.createLinearGradient(bx, by, bx, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(88, l + 10))); g.addColorStop(1, hsl(h, Math.max(20, sat - 8), l - 6));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.fillStyle = 'rgba(255,255,255,.4)'; rr(c, bx + bw * 0.12, by + bh * 0.1, bw * 0.55, bh * 0.22, rad); c.fill();
  } else {
    // gloss (classic jewel)
    const g = c.createLinearGradient(bx, by, bx, by + bh);
    g.addColorStop(0, hsl(h, sat, Math.min(78, l + 16))); g.addColorStop(0.45, hsl(h, sat, l)); g.addColorStop(1, hsl(h, sat, Math.max(18, l - 16)));
    c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    // bevel
    c.strokeStyle = hsl(h, sat, Math.min(92, l + 22), 0.55); c.lineWidth = 1.4; rr(c, bx + 1, by + 1, bw - 2, bh - 2, Math.max(1, rad - 1)); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.38)'; rr(c, bx + bw * 0.12, by + bh * 0.08, bw * 0.55, bh * 0.28, rad); c.fill();
  }
  c.restore();
}

export function cssBg(theme) { return `radial-gradient(120% 80% at 50% 0%, ${theme.bg[1]} 0%, ${theme.bg[0]} 70%)`; }
export function boardFill(theme, i) { return i ? theme.board[1] : theme.board[0]; }
