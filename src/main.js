import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import './style.css';
import * as E from './engine.js';
import { THEMES, themeAtScore, nextMilestone, themeById, drawBlock, cssBg, THEME_COUNT } from './themes.js';
import { sfx, isMuted, setMuted, unlock } from './sound.js';

const $ = (s, r = document) => r.querySelector(s);
const SIZE = E.SIZE;
const ICON = {
  mute: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm13.6 3 2.7-2.7-1.4-1.4-2.7 2.7-2.7-2.7-1.4 1.4 2.7 2.7-2.7 2.7 1.4 1.4 2.7-2.7 2.7 2.7 1.4-1.4z"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
  pal: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4"/><circle cx="16" cy="8" r="4"/><circle cx="8" cy="16" r="4"/><circle cx="16" cy="16" r="4"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path fill="#ffd56a" stroke="#c99212" stroke-width="1" d="M3.5 9.2 7.2 13 12 4.8 16.8 13l3.7-3.8V19H3.5z"/><rect x="4" y="18.2" width="16" height="2.2" rx="0.6" fill="#ffd56a"/></svg>',
};

const SAVE = 'blockbuster-v1';
let save = { best: 0, scores: [], unlocked: ['jewel'], themePref: 'auto', muted: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch { }
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { } };
const unlockTheme = (id) => { if (!save.unlocked.includes(id)) { save.unlocked.push(id); persist(); return true; } return false; };
THEMES.forEach((t) => { if (save.best >= t.at) unlockTheme(t.id); });

const haptic = (pat = 12) => { try { navigator.vibrate?.(pat); } catch { } };

const app = $('#app');
app.innerHTML = `
<div id="menu" class="on">
  <canvas id="menuArt" width="520" height="176"></canvas>
  <h1>Block Buster</h1>
  <p>Drag shapes. Clear the 9×9 board. Unlock ${THEME_COUNT} looks.</p>
  <div class="bestpill" id="mBestPill">${ICON.crown}<span id="mBest">Best 0</span></div>
  <button class="btn play" id="bPlay">Play</button>
  <button class="btn alt" id="bThemes">Looks</button>
</div>
<div class="hud">
  <div class="bestpill">${ICON.crown}<span id="best">0</span></div>
  <div class="mid">
    <div class="score" id="score">0</div>
    <div class="themelabel" id="themeName"></div>
    <div class="themebar"><i id="themeProg"></i></div>
  </div>
  <div class="hud-right">
    <button class="ibtn" id="bPal" aria-label="Looks">${ICON.pal}</button>
    <button class="ibtn" id="bMute" aria-label="Mute"></button>
    <button class="ibtn" id="bMenu" aria-label="Menu">${ICON.menu}</button>
  </div>
</div>
<div class="combo" id="combo" hidden>COMBO x2</div>
<div id="boardwrap"><canvas id="board"></canvas></div>
<div id="traywrap"><canvas id="tray"></canvas></div>
<div class="modal" id="mOver"><div class="sheet">
  <h3>Game over</h3>
  <div class="big" id="ovScore">0</div>
  <div class="sub" id="ovBest"></div>
  <div class="scores" id="ovList"></div>
  <div class="row"><button class="btn" id="ovRetry">Restart</button><button class="btn alt" id="ovMenu">Menu</button></div>
</div></div>
<div class="modal" id="mGal"><div class="sheet">
  <h3>Looks</h3>
  <div class="sub">Unlock more by raising your best score or clearing the whole board.</div>
  <div class="gallery" id="gal"></div>
  <div class="row"><button class="btn alt" id="galAuto">Auto (on clears &amp; milestones)</button><button class="btn" id="galClose">Close</button></div>
</div></div>
`;

const boardCv = $('#board'), boardCtx = boardCv.getContext('2d');
const trayCv = $('#tray'), trayCtx = trayCv.getContext('2d');
const fx = $('#fx'), fxCtx = fx.getContext('2d');
const bgCv = $('#bg'), bgCtx = bgCv.getContext('2d');
const menuArt = $('#menuArt');

let G = null, cell = 36, DPR = 2, pad = 8;
let trayLayout = [];
let drag = null;
let parts = [], toasts = [], clearsAnim = null, themeFade = 0, prevTheme = null;
let pops = [], flash = 0, shake = 0, shownScore = 0, scorePopUntil = 0;
let raf = 0, autoTheme = save.themePref === 'auto';
let bokeh = [];

function themeNow() {
  if (!autoTheme && save.themePref && save.themePref !== 'auto') return themeById(save.themePref);
  return THEMES[G ? G.themeIndex : 0];
}

function applyBg() {
  const t = themeNow();
  app.style.setProperty('--bg0', t.bg[0]);
  app.style.setProperty('--bg1', t.bg[1]);
  const [h, s, l] = t.colors[0];
  app.style.setProperty('--accent', `hsl(${h} ${s}% ${l}%)`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg[0]);
}

function hud() {
  const best = Math.max(save.best, G ? G.score : 0);
  $('#best').textContent = best.toLocaleString('en-US');
  $('#mBest').textContent = save.best ? `Best ${save.best.toLocaleString('en-US')}` : 'Best 0';
  $('#mBestPill').style.display = 'flex';
  $('#bMute').innerHTML = isMuted() ? ICON.mute : ICON.sound;
  $('#bMute').classList.toggle('off', isMuted());
  const nxt = nextMilestone(G ? G.score : 0);
  const cur = themeAtScore(G ? G.score : 0);
  const start = cur.theme.at, end = nxt ? nxt.at : start + 1;
  const p = nxt ? Math.min(1, ((G ? G.score : 0) - start) / (end - start)) : 1;
  $('#themeProg').style.width = (p * 100).toFixed(1) + '%';
  $('#themeName').textContent = themeNow().name + (nxt && autoTheme ? ` · next ${nxt.name} at ${nxt.at.toLocaleString('en-US')}` : '');
  const badge = $('#combo');
  if (G && G.combo >= 2 && !G.over) {
    badge.hidden = false;
    badge.textContent = `COMBO x${G.combo}`;
  } else badge.hidden = true;
}

function tickScore() {
  const target = G ? G.score : 0;
  if (shownScore !== target) {
    const diff = target - shownScore;
    const step = Math.max(1, Math.ceil(Math.abs(diff) * 0.28));
    shownScore += Math.sign(diff) * Math.min(step, Math.abs(diff));
    $('#score').textContent = shownScore.toLocaleString('en-US');
    $('#score').classList.add('pop');
    scorePopUntil = performance.now() + 160;
  } else if (scorePopUntil && performance.now() > scorePopUntil) {
    $('#score').classList.remove('pop');
    scorePopUntil = 0;
  }
}

function toast(text, big = true, ms = 900) { toasts.push({ text, big, t0: performance.now(), ms }); }

function burst(x, y, col, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 80 + Math.random() * 320;
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.45 + Math.random() * 0.55, age: 0, r: 2 + Math.random() * 3.5, col, g: 720 });
  }
}

function seedBokeh() {
  const t = themeNow();
  bokeh = Array.from({ length: 22 }, (_, i) => {
    const pal = t.colors[i % t.colors.length];
    return {
      x: Math.random(), y: Math.random(),
      r: 10 + Math.random() * 28,
      vx: (Math.random() - 0.5) * 0.00012,
      vy: -0.00004 - Math.random() * 0.00008,
      a: 0.08 + Math.random() * 0.12,
      h: pal[0], s: pal[1], l: pal[2],
    };
  });
}

function layout() {
  DPR = Math.min(2.5, devicePixelRatio || 1);
  const hudH = 78;
  const side = Math.max(8, Math.min(14, Math.round(innerWidth * 0.028)));
  const trayRatio = 0.6;
  const bot = 10;
  // First pass: estimate tray from a tentative cell, then fit the square board in leftover height.
  const maxW = innerWidth - side * 2;
  const cap = innerWidth > 700 ? 540 : maxW;
  let guess = Math.min(maxW, cap);
  let cellGuess = Math.floor((guess - 16) / SIZE);
  let trayH = Math.ceil(5 * cellGuess * trayRatio + 20);
  const maxBoardH = innerHeight - hudH - trayH - bot - 24;
  const boardOuter = Math.max(200, Math.floor(Math.min(maxW, maxBoardH, cap)));
  pad = Math.max(6, Math.round(boardOuter * 0.026));
  cell = Math.max(18, Math.floor((boardOuter - pad * 2) / SIZE));
  const bw = pad * 2 + cell * SIZE;
  boardCv.style.width = bw + 'px'; boardCv.style.height = bw + 'px';
  boardCv.width = Math.round(bw * DPR); boardCv.height = Math.round(bw * DPR);

  const trayS = cell * trayRatio;
  const spare = innerHeight - hudH - bw - 34;
  trayH = Math.ceil(Math.max(5 * trayS + 18, 108, Math.min(spare, cell * 4.2)));
  const tw = bw;
  trayCv.style.width = tw + 'px'; trayCv.style.height = trayH + 'px';
  trayCv.width = Math.round(tw * DPR); trayCv.height = Math.round(trayH * DPR);
  const slotW = tw / 3;
  trayLayout = [0, 1, 2].map((i) => ({ i, cx: slotW * (i + 0.5), cy: trayH / 2, slotW, th: trayH, s: trayS }));

  fx.width = Math.round(innerWidth * DPR); fx.height = Math.round(innerHeight * DPR);
  bgCv.width = Math.round(innerWidth * DPR); bgCv.height = Math.round(innerHeight * DPR);
  bgCv.style.width = innerWidth + 'px'; bgCv.style.height = innerHeight + 'px';
  if (!bokeh.length) seedBokeh();
}

function drawMenuArt() {
  if (!menuArt) return;
  const ctx = menuArt.getContext('2d');
  const W = menuArt.width, H = menuArt.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  const t = themeNow();
  const s = 52;
  const blocks = [
    [2, 1, 1], [3, 1, 2], [4, 1, 3],
    [2, 2, 4], [4, 2, 5],
    [1, 2, 6], [5, 2, 1], [3, 2, 2],
  ];
  const ox = (W - 7 * s) / 2, oy = (H - 3.2 * s) / 2;
  blocks.forEach(([c, r, col]) => drawBlock(ctx, ox + c * s, oy + r * s, s, col, t, { shimmer: (performance.now() / 1800 + c * 0.1) % 1 }));
}

function drawBg(now) {
  const t = themeNow();
  const ctx = bgCtx, W = innerWidth, H = innerHeight;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const k = (Math.sin(now / 4000) + 1) / 2;
  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, t.bg[1]);
  g.addColorStop(0.45 + k * 0.1, t.bg[0]);
  g.addColorStop(1, '#070614');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // drifting wash
  const g2 = ctx.createRadialGradient(W * (0.3 + k * 0.4), H * 0.15, 20, W * 0.5, H * 0.3, Math.max(W, H) * 0.7);
  g2.addColorStop(0, 'rgba(255,255,255,.08)');
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  [[0, 0.15, 0.1], [2, 0.85, 0.35], [4, 0.25, 0.85]].forEach(([ci, fx0, fy0], i) => {
    const [hh, ss, ll] = t.colors[ci];
    const x = W * (fx0 + Math.sin(now / (5000 + i * 1300) + i) * 0.08), y = H * (fy0 + Math.cos(now / (6000 + i * 900)) * 0.05);
    const gg = ctx.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.55);
    gg.addColorStop(0, `hsla(${hh},${ss}%,${ll}%,.28)`); gg.addColorStop(1, `hsla(${hh},${ss}%,${ll}%,0)`);
    ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
  });

  if (bokeh.length && bokeh[0].h !== t.colors[0][0]) {
    // retint on theme change
    bokeh.forEach((b, i) => { const pal = t.colors[i % t.colors.length]; b.h = pal[0]; b.s = pal[1]; b.l = pal[2]; });
  }
  for (const b of bokeh) {
    b.x += b.vx; b.y += b.vy;
    if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); }
    if (b.x < -0.05) b.x = 1.05;
    if (b.x > 1.05) b.x = -0.05;
    const x = b.x * W, y = b.y * H;
    const rad = ctx.createRadialGradient(x, y, 0, x, y, b.r);
    rad.addColorStop(0, `hsla(${b.h},${b.s}%,${Math.min(88, b.l + 16)}%,${b.a})`);
    rad.addColorStop(1, `hsla(${b.h},${b.s}%,${b.l}%,0)`);
    ctx.fillStyle = rad; ctx.beginPath(); ctx.arc(x, y, b.r, 0, 7); ctx.fill();
  }
}

function roundRect(c, x, y, w, h, r) { const rad = Math.max(0.5, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath(); }

function previewClears() {
  if (!drag || !drag.valid || drag.gr == null || !G) return { rows: [], cols: [], n: 0 };
  const b = E.applyPlace(G.board, drag.cells, drag.gr, drag.gc, drag.color);
  return E.findLines(b);
}

function drawBoard(now) {
  const t = themeNow(), ctx = boardCtx, W = boardCv.width / DPR, H = boardCv.height / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  if (shake > 0) {
    const mag = shake * 0.35;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  // Recessed solid panel
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  const panel = ctx.createLinearGradient(0, 0, 0, H);
  panel.addColorStop(0, t.board[1]); panel.addColorStop(1, t.board[0]);
  ctx.fillStyle = panel; roundRect(ctx, 0, 0, W, H, 18); ctx.fill();
  ctx.restore();
  // Inner well
  ctx.save();
  roundRect(ctx, 2, 2, W - 4, H - 4, 16); ctx.clip();
  const inset = ctx.createLinearGradient(0, 0, 0, 18);
  inset.addColorStop(0, 'rgba(0,0,0,.28)'); inset.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = inset; ctx.fillRect(0, 0, W, 20);
  ctx.restore();

  if (t.id === 'galaxy') {
    ctx.fillStyle = 'rgba(220,200,255,.35)';
    for (let i = 0; i < 28; i++) { const sx = ((i * 47) % (W - 20)) + 10, sy = ((i * 83) % (H - 20)) + 10; ctx.beginPath(); ctx.arc(sx, sy, 0.8 + (i % 3) * 0.4, 0, 7); ctx.fill(); }
  }

  // Subtle grid lines (not chunky empty wells)
  ctx.strokeStyle = t.grid || 'rgba(255,255,255,.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= SIZE; i++) {
    const p = pad + i * cell + 0.5;
    ctx.moveTo(pad + 0.5, p); ctx.lineTo(pad + SIZE * cell - 0.5, p);
    ctx.moveTo(p, pad + 0.5); ctx.lineTo(p, pad + SIZE * cell - 0.5);
  }
  ctx.stroke();

  const pre = previewClears();
  if (pre.n && drag && drag.valid) {
    ctx.fillStyle = 'rgba(255,230,140,.18)';
    pre.rows.forEach((r) => { ctx.fillRect(pad, pad + r * cell, cell * SIZE, cell); });
    pre.cols.forEach((c) => { ctx.fillRect(pad + c * cell, pad, cell, cell * SIZE); });
  }

  if (!G) return;
  const a = themeFade > 0 && prevTheme ? themeFade : 0;
  const nowMs = now || performance.now();

  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const x = pad + c * cell, y = pad + r * cell;
    const dying = clearsAnim && (clearsAnim.lines.rows.includes(r) || clearsAnim.lines.cols.includes(c)) && nowMs < clearsAnim.until;
    const v = dying && clearsAnim.pre ? clearsAnim.pre[r][c] : G.board[r][c];
    if (!v) continue;
    if (dying) {
      const k = 1 - (clearsAnim.until - nowMs) / Math.max(1, clearsAnim.until - clearsAnim.t0);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.translate(x + cell / 2, y + cell / 2);
      ctx.scale(1 + k * 0.45, 1 + k * 0.45);
      ctx.translate(-cell / 2, -cell / 2);
      drawBlock(ctx, 0, 0, cell, v, t);
      ctx.restore();
    } else {
      let scale = 1;
      const pop = pops.find((p) => p.r === r && p.c === c);
      if (pop) {
        const u = (nowMs - pop.t0) / 180;
        if (u < 1) { const e = 1 - Math.pow(1 - u, 3); scale = 1.22 - 0.22 * e; }
      }
      const sh = (nowMs / 2400 + r * 0.07 + c * 0.11) % 1;
      if (a) {
        ctx.save(); ctx.globalAlpha = a; drawBlock(ctx, x, y, cell, v, prevTheme, { scale, shimmer: sh }); ctx.restore();
        ctx.save(); ctx.globalAlpha = 1 - a; drawBlock(ctx, x, y, cell, v, t, { scale, shimmer: sh }); ctx.restore();
      } else drawBlock(ctx, x, y, cell, v, t, { scale, shimmer: sh });
    }
  }

  // Sweep glow across clearing lines
  if (clearsAnim && nowMs < clearsAnim.until) {
    const k = 1 - (clearsAnim.until - nowMs) / Math.max(1, clearsAnim.until - clearsAnim.t0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    clearsAnim.lines.rows.forEach((r) => {
      const gx = pad + k * cell * SIZE;
      const lg = ctx.createLinearGradient(gx - cell, 0, gx + cell, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(pad, pad + r * cell, cell * SIZE, cell);
    });
    clearsAnim.lines.cols.forEach((c) => {
      const gy = pad + k * cell * SIZE;
      const lg = ctx.createLinearGradient(0, gy - cell, 0, gy + cell);
      lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.fillRect(pad + c * cell, pad, cell, cell * SIZE);
    });
    ctx.restore();
  }

  if (drag && drag.gr != null) {
    for (const [dr, dc] of drag.cells) drawBlock(ctx, pad + (drag.gc + dc) * cell, pad + (drag.gr + dr) * cell, cell, drag.color, t, { ghost: true, invalid: !drag.valid });
  }
}

function drawTray() {
  const t = themeNow(), ctx = trayCtx, W = trayCv.width / DPR, H = trayCv.height / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  if (!G) return;
  trayLayout.forEach((sl, i) => {
    const p = G.tray[i];
    if (!p || (drag && drag.slot === i)) return;
    const fits = E.canFit(G.board, p.cells);
    const s = sl.s;
    const pw = (Math.max(...p.cells.map((c) => c[1])) + 1) * s, ph = (Math.max(...p.cells.map((c) => c[0])) + 1) * s;
    const ox = sl.cx - pw / 2, oy = sl.cy - ph / 2;
    sl.ox = ox; sl.oy = oy;
    p.cells.forEach(([r, c]) => drawBlock(ctx, ox + c * s, oy + r * s, s, p.color, t, { gray: !fits }));
  });
}

function drawDrag() {
  if (!drag) return;
  const t = themeNow(), ctx = fxCtx;
  // Scale up to full board cell size (lerp in on pickup)
  const u = Math.min(1, (performance.now() - drag.t0) / 90);
  const s = drag.s0 + (cell - drag.s0) * (1 - Math.pow(1 - u, 2));
  drag.s = s;
  const pw = (Math.max(...drag.cells.map((c) => c[1])) + 1) * s, ph = (Math.max(...drag.cells.map((c) => c[0])) + 1) * s;
  drag.cells.forEach(([r, c]) => drawBlock(ctx, drag.x - pw / 2 + c * s, drag.y - ph / 2 + r * s, s, drag.color, t, { noShadow: false }));
}

function loop(now) {
  raf = requestAnimationFrame(loop);
  if (themeFade > 0) themeFade = Math.max(0, themeFade - 0.04);
  if (flash > 0) flash = Math.max(0, flash - 0.06);
  if (shake > 0) shake = Math.max(0, shake - 0.7);
  pops = pops.filter((p) => now - p.t0 < 220);
  tickScore();
  drawBg(now);
  if ($('#menu').classList.contains('on')) drawMenuArt();
  drawBoard(now); drawTray();
  const ctx = fxCtx; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => (p.age += 0.016) < p.life);
  for (const p of parts) {
    p.vy += p.g * 0.016; p.x += p.vx * 0.016; p.y += p.vy * 0.016;
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.28})`; ctx.fillRect(0, 0, innerWidth, innerHeight); }
  const overlayOn = document.querySelector('.modal.on, #menu.on');
  toasts = toasts.filter((t) => now - t.t0 < t.ms);
  if (!overlayOn) {
    toasts.forEach((t, i) => {
      const k = (now - t.t0) / t.ms;
      ctx.save();
      ctx.translate(innerWidth / 2, innerHeight * 0.34 - k * 40 - i * 52);
      ctx.globalAlpha = k < 0.12 ? k / 0.12 : k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.font = `700 ${t.big ? 44 : 26}px Fredoka, system-ui`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 16;
      ctx.fillText(t.text, 0, 0); ctx.restore();
    });
  }
  drawDrag();
  if (clearsAnim && now > clearsAnim.until) clearsAnim = null;
}

addEventListener('resize', () => { layout(); });

function startGame() {
  G = E.newGame(); G.best = save.best; G.themeIndex = 0;
  if (!autoTheme && save.themePref !== 'auto') G.themeIndex = Math.max(0, THEMES.findIndex((th) => th.id === save.themePref));
  shownScore = 0;
  $('#menu').classList.remove('on'); $('#mOver').classList.remove('on');
  seedBokeh(); applyBg(); hud(); layout();
}

function popupFor(res) {
  if (res.boardClear) { toast('Board Clear!', true, 1200); setTimeout(() => toast('Perfect!', false, 900), 400); return; }
  const n = res.lines.n, c = res.combo;
  let word = null;
  if (n >= 5 || c >= 6) word = 'Unbelievable!';
  else if (n >= 4 || c >= 5) word = 'Amazing!';
  else if (n >= 3 || c >= 4) word = 'Excellent!';
  else if (n === 2 || c >= 3) word = 'Great!';
  else if (n === 1) word = 'Good!';
  if (word) toast(word, n >= 2 || c >= 3, 900);
  if (c >= 2) setTimeout(() => toast(`Combo x${c}!`, false, 800), 280);
}

function switchTheme(reason) {
  const next = (G.themeIndex + 1) % THEMES.length;
  prevTheme = THEMES[G.themeIndex];
  G.themeIndex = next;
  themeFade = 1;
  const th = THEMES[next];
  unlockTheme(th.id);
  seedBokeh(); applyBg(); hud();
  setTimeout(() => toast(`New look: ${th.name}`, false, 1400), 650);
  sfx.theme();
  void reason;
}

function maybeMilestone() {
  if (!autoTheme) return;
  const at = themeAtScore(G.score);
  if (at.index > G.themeIndex) {
    toasts = [];
    prevTheme = THEMES[G.themeIndex];
    G.themeIndex = at.index; themeFade = 1;
    unlockTheme(THEMES[at.index].id); seedBokeh(); applyBg(); hud();
    toast(`New look: ${THEMES[at.index].name}`, false, 1200); sfx.theme();
  }
}

function commitMove(slot, r, c) {
  const p = G.tray[slot]; if (!p) return false;
  const before = G.board;
  const res = E.resolveMove(G.board, p.cells, r, c, p.color, G.combo);
  if (!res) return false;
  const placedBoard = E.applyPlace(before, p.cells, r, c, p.color);
  G.board = res.board; G.combo = res.combo; G.score += res.score.total;
  if (G.score > save.best) { save.best = G.score; persist(); }
  THEMES.forEach((th) => { if (G.score >= th.at) unlockTheme(th.id); });
  G.tray[slot] = null;
  if (G.tray.every((x) => !x)) G.tray = E.fillTray(G.board);
  const t0 = performance.now();
  p.cells.forEach(([dr, dc]) => pops.push({ r: r + dr, c: c + dc, t0 }));
  sfx.place(); haptic(10);
  if (res.lines.n) {
    clearsAnim = { lines: res.lines, until: t0 + 420, pre: placedBoard, t0 };
    const br = boardCv.getBoundingClientRect();
    const colOf = (rr, cc) => {
      const v = placedBoard[rr][cc];
      const pal = themeNow().colors[(v - 1 + 6) % 6];
      return `hsl(${pal[0]},${pal[1]}%,${Math.min(80, pal[2] + 10)}%)`;
    };
    res.lines.rows.forEach((rr) => {
      for (let cc = 0; cc < SIZE; cc++) burst(br.left + pad + (cc + 0.5) * cell, br.top + pad + (rr + 0.5) * cell, colOf(rr, cc), 7);
    });
    res.lines.cols.forEach((cc) => {
      for (let rr = 0; rr < SIZE; rr++) burst(br.left + pad + (cc + 0.5) * cell, br.top + pad + (rr + 0.5) * cell, colOf(rr, cc), 7);
    });
    flash = res.lines.n >= 2 || res.boardClear ? 1 : 0.55;
    if (res.lines.n >= 2 || res.combo >= 2 || res.boardClear) shake = res.boardClear ? 14 : 8;
    if (res.combo >= 2) sfx.combo(res.combo); else sfx.clear();
    haptic(res.combo >= 2 ? [12, 40, 18] : 22);
    popupFor(res);
    toast(`+${res.score.total}`, false, 700);
  }
  if (res.boardClear) {
    G.clears = (G.clears || 0) + 1;
    sfx.perfect();
    const br = boardCv.getBoundingClientRect();
    burst(br.left + br.width / 2, br.top + br.height / 2, '#ffe27a', 80);
    burst(br.left + br.width / 2, br.top + br.height / 2, '#fff', 60);
    if (autoTheme) switchTheme('board-clear');
    else { const nxt = THEMES[(G.themeIndex + 1) % THEMES.length]; unlockTheme(nxt.id); }
  } else maybeMilestone();
  if (!E.anyTrayFits(G.board, G.tray)) endGame();
  hud(); return true;
}

function endGame() {
  G.over = true; sfx.over(); haptic([20, 40, 20, 40, 40]);
  if (G.score > 0) {
    save.scores = [{ score: G.score, at: Date.now() }, ...save.scores].sort((a, b) => b.score - a.score).slice(0, 10);
    if (G.score > save.best) save.best = G.score;
    persist();
  }
  $('#ovScore').textContent = G.score.toLocaleString('en-US');
  $('#ovBest').textContent = `Best ${save.best.toLocaleString('en-US')}`;
  $('#ovList').innerHTML = save.scores.map((s, i) => `<div><span>${i + 1}. ${s.score.toLocaleString('en-US')}</span><span>${new Date(s.at).toLocaleDateString()}</span></div>`).join('') || '<div>No scores yet</div>';
  $('#mOver').classList.add('on');
}

function boardCellAt(px, py) {
  const r = boardCv.getBoundingClientRect();
  const c = Math.floor((px - r.left - pad) / cell), row = Math.floor((py - r.top - pad) / cell);
  return { r: row, c, inside: row >= 0 && c >= 0 && row < SIZE && c < SIZE };
}
function trayHit(px, py) {
  const r = trayCv.getBoundingClientRect();
  if (px < r.left || px > r.right || py < r.top || py > r.bottom) return -1;
  const x = px - r.left;
  return trayLayout.findIndex((s) => Math.abs(x - s.cx) < s.slotW * 0.48);
}

function updateGhost(px, py) {
  if (!drag) return;
  const w = Math.max(...drag.cells.map((c) => c[1])) + 1, h = Math.max(...drag.cells.map((c) => c[0])) + 1;
  const br = boardCv.getBoundingClientRect();
  const gc = Math.round((drag.x - br.left - pad) / cell - w / 2);
  const gr = Math.round((drag.y - br.top - pad) / cell - h / 2);
  if (E.canPlace(G.board, drag.cells, gr, gc)) { drag.gr = gr; drag.gc = gc; drag.valid = true; }
  else { drag.gr = gr; drag.gc = gc; drag.valid = false; }
}

function onDown(e) {
  if (!G || G.over || $('#mGal').classList.contains('on') || $('#mOver').classList.contains('on') || $('#menu').classList.contains('on')) return;
  unlock();
  const t = e.changedTouches ? e.changedTouches[0] : e;
  const slot = trayHit(t.clientX, t.clientY); if (slot < 0 || !G.tray[slot]) return;
  e.preventDefault();
  const p = G.tray[slot]; if (!E.canFit(G.board, p.cells)) return;
  const sl = trayLayout[slot];
  const lift = e.pointerType === 'touch' || e.changedTouches ? 110 : 0;
  drag = { slot, cells: p.cells, color: p.color, s: sl.s, s0: sl.s, t0: performance.now(), x: t.clientX, y: t.clientY - lift, valid: false, gr: null, gc: null, lift, pointer: t.pointerId };
  if (e.pointerId != null && e.currentTarget.setPointerCapture) { try { trayCv.setPointerCapture(e.pointerId); boardCv.setPointerCapture(e.pointerId); } catch { } }
  haptic(8);
  updateGhost(drag.x, drag.y);
}
function onMove(e) {
  if (!drag) return; if (e.cancelable) e.preventDefault();
  const t = e.changedTouches ? e.changedTouches[0] : e;
  drag.x = t.clientX; drag.y = t.clientY - (drag.lift || 0);
  updateGhost(drag.x, drag.y);
}
function onUp(e) {
  if (!drag) return;
  if (drag.valid && drag.gr != null) commitMove(drag.slot, drag.gr, drag.gc);
  drag = null;
}

trayCv.addEventListener('pointerdown', onDown);
boardCv.addEventListener('pointerdown', onDown);
addEventListener('pointermove', onMove, { passive: false });
addEventListener('pointerup', onUp);
addEventListener('pointercancel', onUp);

const buzzClick = () => { unlock(); sfx.click(); haptic(8); };
$('#bPlay').onclick = () => { buzzClick(); startGame(); };
$('#bMenu').onclick = () => { buzzClick(); $('#menu').classList.add('on'); hud(); };
$('#ovRetry').onclick = () => { buzzClick(); startGame(); };
$('#ovMenu').onclick = () => { buzzClick(); $('#mOver').classList.remove('on'); $('#menu').classList.add('on'); hud(); };
$('#bMute').onclick = () => { setMuted(!isMuted()); unlock(); hud(); sfx.click(); haptic(8); };
$('#bThemes').onclick = $('#bPal').onclick = () => { buzzClick(); openGal(); };
$('#galClose').onclick = () => { buzzClick(); $('#mGal').classList.remove('on'); };
$('#galAuto').onclick = () => { autoTheme = true; save.themePref = 'auto'; persist(); buzzClick(); openGal(); applyBg(); hud(); };

function openGal() {
  toasts = [];
  const gal = $('#gal'); gal.innerHTML = '';
  THEMES.forEach((th) => {
    const open = save.unlocked.includes(th.id);
    const el = document.createElement('button');
    el.className = 'tcard' + (open ? '' : ' lock') + ((themeNow().id === th.id) ? ' on' : '');
    el.innerHTML = `<canvas width="160" height="80"></canvas><div class="tn">${th.name}</div>${open ? '' : `<span class="lk">🔒</span><div class="need">${th.at.toLocaleString('en-US')}</div>`}`;
    const c = el.querySelector('canvas').getContext('2d');
    c.fillStyle = th.board[0]; c.fillRect(0, 0, 160, 80);
    [1, 2, 3, 4, 5, 6].forEach((ci, i) => drawBlock(c, 6 + (i % 3) * 50, 8 + Math.floor(i / 3) * 36, 34, ci, th));
    if (open) el.onclick = () => { autoTheme = false; save.themePref = th.id; persist(); if (G) G.themeIndex = THEMES.indexOf(th); seedBokeh(); applyBg(); hud(); buzzClick(); openGal(); };
    gal.appendChild(el);
  });
  $('#mGal').classList.add('on');
}

document.addEventListener('pointerdown', () => unlock(), { once: true });
hud(); layout(); applyBg(); seedBokeh(); raf = requestAnimationFrame(loop);

window.__blast = {
  SIZE, themes: THEME_COUNT,
  state: () => G && ({ score: G.score, combo: G.combo, over: G.over, theme: themeNow().id, themeIndex: G.themeIndex, tray: G.tray.map((p) => p && p.name), filled: E.countFilled(G.board), boardClearReady: false }),
  board: () => G && G.board,
  start: () => startGame(),
  setBoard: (b) => { G.board = b; },
  setTray: (arr) => { G.tray = arr; },
  setScore: (n) => { G.score = n; THEMES.forEach((t) => { if (n >= t.at) unlockTheme(t.id); }); maybeMilestone(); hud(); },
  setAuto: (v) => { autoTheme = v; save.themePref = v ? 'auto' : save.themePref; },
  cellPoint: (r, c) => { const b = boardCv.getBoundingClientRect(); return { x: b.left + pad + (c + 0.5) * cell, y: b.top + pad + (r + 0.5) * cell }; },
  trayPoint: (i) => { const b = trayCv.getBoundingClientRect(); const s = trayLayout[i]; return { x: b.left + s.cx, y: b.top + s.cy }; },
  place: (slot, r, c) => commitMove(slot, r, c),
  endGame,
  openGal,
  save: () => save,
};
