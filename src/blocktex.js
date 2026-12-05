// Canvas-2D generators for high-quality textures (uploaded to Pixi as GPU textures).
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${Math.max(0, Math.min(100, l))}%,${a})`;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
const rr = (c, x, y, w, h, r) => { const R = Math.max(0.5, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + R, y); c.arcTo(x + w, y, x + w, y + h, R); c.arcTo(x + w, y + h, x, y + h, R); c.arcTo(x, y + h, x, y, R); c.arcTo(x, y, x + w, y, R); c.closePath(); };
const poly = (c, pts, fill) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); c.fillStyle = fill; c.fill(); };

// Seeded RNG so noise is identical between rebuilds.
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Block occupies B = S * BLOCK_FRAC of the canvas; the rest is room for shadow/glow.
export const BLOCK_FRAC = 0.8;

export function blockCanvas(theme, ci, S = 256) {
  const pal = theme.colors[(ci - 1 + theme.colors.length) % theme.colors.length];
  const [h, s, l] = pal;
  const st = theme.style;
  const c = mk(S, S), g = c.getContext('2d');
  const B = S * BLOCK_FRAC, x = (S - B) / 2, y = (S - B) / 2;
  const R = st === 'pixel' ? B * 0.03 : B * 0.13;
  const bev = B * (st === 'pixel' ? 0.16 : st === 'glass' || st === 'crystal' ? 0.11 : 0.15);
  const k = S / 256;
  const glass = st === 'glass' || st === 'crystal';

  // Drop shadow / neon bloom
  g.save();
  if (st === 'neon') { g.shadowColor = hsl(h, s, l + 5, 0.95); g.shadowBlur = 34 * k; }
  else { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 14 * k; g.shadowOffsetY = 9 * k; }
  rr(g, x, y, B, B, R); g.fillStyle = hsl(h, s, l - 24, glass ? 0.9 : 1); g.fill();
  g.restore();

  g.save(); rr(g, x, y, B, B, R); g.clip();
  // base (darkest edge)
  g.fillStyle = hsl(h, s, l - 26, glass ? 0.85 : 1); g.fillRect(x, y, B, B);
  const a = glass ? 0.9 : 1;
  // four bevel faces
  poly(g, [[x, y], [x + B, y], [x + B - bev, y + bev], [x + bev, y + bev]], hsl(h, s - 4, l + 26, a));
  poly(g, [[x, y], [x + bev, y + bev], [x + bev, y + B - bev], [x, y + B]], hsl(h, s, l + 12, a));
  poly(g, [[x + B, y], [x + B, y + B], [x + B - bev, y + B - bev], [x + B - bev, y + bev]], hsl(h, s, l - 10, a));
  poly(g, [[x, y + B], [x + bev, y + B - bev], [x + B - bev, y + B - bev], [x + B, y + B]], hsl(h, s + 4, l - 22, a));
  // bevel seam soft highlight
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2 * k;
  g.beginPath(); g.moveTo(x + 2 * k, y + 2 * k); g.lineTo(x + bev, y + bev); g.moveTo(x + B - 2 * k, y + 2 * k); g.lineTo(x + B - bev, y + bev); g.stroke();

  // inner face
  const fx = x + bev, fy = y + bev, fw = B - bev * 2;
  const fr = st === 'pixel' ? 0 : B * 0.05;
  const fg = g.createLinearGradient(fx, fy, fx, fy + fw);
  if (st === 'neon') { fg.addColorStop(0, hsl(h, s, l - 18)); fg.addColorStop(1, hsl(h, s, l - 32)); }
  else { fg.addColorStop(0, hsl(h, s, l + 10, a)); fg.addColorStop(0.55, hsl(h, s, l + 1, a)); fg.addColorStop(1, hsl(h, s, l - 8, a)); }
  rr(g, fx, fy, fw, fw, fr); g.fillStyle = fg; g.fill();
  // inner glow
  const ig = g.createRadialGradient(fx + fw * 0.5, fy + fw * 0.55, fw * 0.05, fx + fw * 0.5, fy + fw * 0.55, fw * 0.7);
  ig.addColorStop(0, hsl(h, s, l + 22, st === 'neon' ? 0.55 : 0.45)); ig.addColorStop(1, hsl(h, s, l + 22, 0));
  g.fillStyle = ig; rr(g, fx, fy, fw, fw, fr); g.fill();

  g.save(); rr(g, fx, fy, fw, fw, fr); g.clip();
  const r = rng(h * 131 + ci * 977 + s * 7);
  if (st === 'marble' || st === 'crystal') {
    g.strokeStyle = hsl(h, s * 0.4, l - 20, 0.35); g.lineWidth = 3 * k;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(fx, fy + fw * (0.2 + i * 0.3)); g.bezierCurveTo(fx + fw * 0.3, fy + fw * (0.1 + r() * 0.5), fx + fw * 0.6, fy + fw * (0.3 + r() * 0.5), fx + fw, fy + fw * (0.15 + i * 0.3)); g.stroke(); }
  } else if (st === 'wood') {
    g.strokeStyle = hsl(h, s, l - 16, 0.4); g.lineWidth = 2 * k;
    for (let i = 0; i < 7; i++) { const yy = fy + fw * (i + 0.5) / 7; g.beginPath(); g.moveTo(fx, yy); g.bezierCurveTo(fx + fw * 0.3, yy + (r() - 0.5) * 10 * k, fx + fw * 0.7, yy + (r() - 0.5) * 10 * k, fx + fw, yy); g.stroke(); }
  } else if (st === 'metallic') {
    const m = g.createLinearGradient(fx, fy, fx + fw, fy + fw);
    m.addColorStop(0, 'rgba(255,255,255,.25)'); m.addColorStop(0.35, 'rgba(255,255,255,0)'); m.addColorStop(0.5, 'rgba(0,0,0,.15)'); m.addColorStop(0.62, 'rgba(255,255,255,.2)'); m.addColorStop(1, 'rgba(0,0,0,.1)');
    g.fillStyle = m; g.fillRect(fx, fy, fw, fw);
  } else if (st === 'gem' || st === 'crystal') {
    const cx = fx + fw / 2, cy = fy + fw / 2;
    poly(g, [[fx, fy], [fx + fw, fy], [cx, cy]], hsl(h, s, l + 14, 0.35));
    poly(g, [[fx, fy], [cx, cy], [fx, fy + fw]], hsl(h, s, l + 6, 0.25));
    poly(g, [[fx + fw, fy], [fx + fw, fy + fw], [cx, cy]], hsl(h, s, l - 8, 0.3));
    poly(g, [[fx, fy + fw], [cx, cy], [fx + fw, fy + fw]], hsl(h, s, l - 14, 0.3));
  } else if (st === 'neon') {
    g.strokeStyle = hsl(h, s, l + 18, 0.9); g.lineWidth = 5 * k; rr(g, fx + 6 * k, fy + 6 * k, fw - 12 * k, fw - 12 * k, fr); g.stroke();
  }
  // top highlight band
  const hb = g.createLinearGradient(0, fy, 0, fy + fw * 0.45);
  hb.addColorStop(0, `rgba(255,255,255,${st === 'matte' ? 0.16 : glass ? 0.5 : 0.36})`); hb.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = hb; g.fillRect(fx, fy, fw, fw * 0.45);
  // noise
  const n = Math.round(900 * k * k);
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.fillRect(fx + r() * fw, fy + r() * fw, 1.4 * k, 1.4 * k); }
  g.restore();

  // specular glint
  g.save(); g.translate(x + bev * 1.15, y + bev * 1.1); g.rotate(-Math.PI / 4);
  const sg = g.createRadialGradient(0, 0, 0, 0, 0, B * 0.16);
  sg.addColorStop(0, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  g.scale(1, 0.38); g.fillStyle = sg; g.beginPath(); g.arc(0, 0, B * 0.16, 0, 7); g.fill();
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x + bev * 0.75, y + bev * 0.7, 3.2 * k, 0, 7); g.fill();
  g.restore();

  // crisp rim
  g.strokeStyle = hsl(h, s, l - 34, 0.55); g.lineWidth = 2.5 * k; rr(g, x + 1.2 * k, y + 1.2 * k, B - 2.4 * k, B - 2.4 * k, R); g.stroke();
  if (st === 'marble') { g.strokeStyle = 'hsla(42,75%,62%,.6)'; g.lineWidth = 2.5 * k; rr(g, x + 3 * k, y + 3 * k, B - 6 * k, B - 6 * k, R); g.stroke(); }
  return c;
}

// White rounded block used for the flash-before-shatter.
export function whiteBlockCanvas(S = 128) {
  const c = mk(S, S), g = c.getContext('2d'); const B = S * BLOCK_FRAC, x = (S - B) / 2;
  g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = S * 0.08;
  rr(g, x, x, B, B, B * 0.13); g.fillStyle = '#fff'; g.fill();
  return c;
}

export function softDotCanvas(S = 64, inner = 'rgba(255,255,255,1)') {
  const c = mk(S, S), g = c.getContext('2d');
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, inner); gr.addColorStop(0.4, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); return c;
}
export function ringCanvas(S = 256) {
  const c = mk(S, S), g = c.getContext('2d');
  const gr = g.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); return c;
}
export function starCanvas(S = 64) {
  const c = mk(S, S), g = c.getContext('2d'); const m = S / 2;
  const gr = g.createRadialGradient(m, m, 0, m, m, m); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(m, 0); g.quadraticCurveTo(m, m, S, m); g.quadraticCurveTo(m, m, m, S); g.quadraticCurveTo(m, m, 0, m); g.quadraticCurveTo(m, m, m, 0); g.fill();
  return c;
}
export function streakCanvas(W = 256, H = 64) {
  const c = mk(W, H), g = c.getContext('2d');
  const gx = g.createLinearGradient(0, 0, W, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.5, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gx; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-in';
  const gy = g.createLinearGradient(0, 0, 0, H); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.5, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gy; g.fillRect(0, 0, W, H); return c;
}

// Rich board panel: outer glow, gradient, inner shadow, faint tight cells.
export function panelCanvas(theme, bw, cell, pad, dpr) {
  const m = 26, W = (bw + m * 2) * dpr;
  const c = mk(W, W), g = c.getContext('2d'); g.scale(dpr, dpr);
  const [ah, as, al] = theme.colors[0];
  g.save(); g.shadowColor = hsl(ah, as, al, 0.45); g.shadowBlur = 28;
  rr(g, m, m, bw, bw, 20); g.fillStyle = theme.board[0]; g.fill(); g.restore();
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 10;
  const pg = g.createLinearGradient(0, m, 0, m + bw); pg.addColorStop(0, theme.board[1]); pg.addColorStop(1, theme.board[0]);
  rr(g, m, m, bw, bw, 20); g.fillStyle = pg; g.fill(); g.restore();
  // rim light
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1.5; rr(g, m + 0.75, m + 0.75, bw - 1.5, bw - 1.5, 19.5); g.stroke();
  // inner well
  const ix = m + pad - 3, iw = cell * 9 + 6;
  g.save(); rr(g, ix, ix, iw, iw, 10); g.fillStyle = 'rgba(0,0,0,.32)'; g.fill(); g.clip();
  g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 14; g.shadowOffsetY = 5;
  g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.6)'; rr(g, ix - 6, ix - 6, iw + 12, iw + 12, 14); g.stroke();
  g.restore();
  // faint tight cells
  for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) {
    const x = m + pad + q * cell, y = m + pad + r * cell;
    rr(g, x + 1, y + 1, cell - 2, cell - 2, Math.max(2, cell * 0.12));
    g.fillStyle = (r + q) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.055)'; g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.stroke();
  }
  // 3x3 subtle guides
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1.5; g.beginPath();
  for (const i of [3, 6]) { const p = m + pad + i * cell; g.moveTo(p, m + pad); g.lineTo(p, m + pad + cell * 9); g.moveTo(m + pad, p); g.lineTo(m + pad + cell * 9, p); }
  g.stroke();
  return { canvas: c, margin: m };
}

// Stylized text: gradient fill, thick stroke, drop shadow, top shine.
export function textCanvas(str, { size = 64, fill = ['#fff', '#ffd54a'], stroke = '#4b1d8a', strokeW = 0.16, res = 2 } = {}) {
  const font = `700 ${size * res}px Fredoka, system-ui, sans-serif`;
  const t = mk(4, 4).getContext('2d'); t.font = font;
  const w = t.measureText(str).width, sw = size * res * strokeW;
  const W = w + sw * 2 + size * res * 0.4, H = size * res * 1.55;
  const c = mk(W, H), g = c.getContext('2d');
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const cx = W / 2, cy = H * 0.48;
  g.fillStyle = 'rgba(0,0,0,.45)'; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = sw * 2;
  g.strokeText(str, cx, cy + size * res * 0.09);
  g.strokeStyle = stroke; g.lineWidth = sw * 2; g.strokeText(str, cx, cy);
  const gr = g.createLinearGradient(0, cy - size * res * 0.5, 0, cy + size * res * 0.5);
  fill.forEach((col, i) => gr.addColorStop(i / Math.max(1, fill.length - 1), col));
  g.fillStyle = gr; g.fillText(str, cx, cy);
  g.save(); g.globalCompositeOperation = 'source-atop';
  const sh = g.createLinearGradient(0, cy - size * res * 0.5, 0, cy); sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.fillRect(0, 0, W, cy - size * res * 0.05); g.restore();
  return { canvas: c, res };
}
