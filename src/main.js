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
};

const SAVE = 'blockbuster-v1';
let save = { best: 0, scores: [], unlocked: ['jewel'], themePref: 'auto', muted: false };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE) || '{}')); } catch { }
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { } };
const unlockTheme = (id) => { if (!save.unlocked.includes(id)) { save.unlocked.push(id); persist(); return true; } return false; };
THEMES.forEach((t) => { if (save.best >= t.at) unlockTheme(t.id); });

const app = $('#app');
app.innerHTML = `
<div id="menu" class="on">
  <h1>Block Buster</h1>
  <p>Drag shapes. Clear the 9×9 board. Unlock ${THEME_COUNT} looks.</p>
  <div class="best" id="mBest"></div>
  <button class="btn" id="bPlay">Play</button>
  <button class="btn alt" id="bThemes">Looks</button>
</div>
<div class="hud">
  <button class="ibtn" id="bMenu" aria-label="Menu">${ICON.menu}</button>
  <div class="mid"><div class="score" id="score">0</div><div class="best" id="best"></div></div>
  <div style="display:flex;gap:6px">
    <button class="ibtn" id="bPal" aria-label="Looks">${ICON.pal}</button>
    <button class="ibtn" id="bMute" aria-label="Mute"></button>
  </div>
</div>
<div class="themelabel" id="themeName"></div>
<div class="themebar"><i id="themeProg"></i></div>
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

let G = null, cell = 36, DPR = 2, pad = 10;
let trayLayout = []; // [{x,y,s,i}]
let drag = null; // {slot, cells, color, x, y, valid, gr, gc, touch}
let parts = [], toasts = [], clearsAnim = null, themeFade = 0, prevTheme = null;
let raf = 0, autoTheme = save.themePref === 'auto';

function themeNow() {
  if (!autoTheme && save.themePref && save.themePref !== 'auto') return themeById(save.themePref);
  return THEMES[G ? G.themeIndex : 0];
}

function applyBg() { app.style.background = cssBg(themeNow()); $('#themeName').textContent = themeNow().name; }

function hud() {
  $('#score').textContent = G ? G.score : 0;
  $('#best').textContent = `Best ${Math.max(save.best, G ? G.score : 0)}`;
  $('#mBest').textContent = save.best ? `Best ${save.best}` : '';
  $('#bMute').innerHTML = isMuted() ? ICON.mute : ICON.sound;
  $('#bMute').classList.toggle('off', isMuted());
  const nxt = nextMilestone(G ? G.score : 0);
  const cur = themeAtScore(G ? G.score : 0);
  const start = cur.theme.at, end = nxt ? nxt.at : start + 1;
  const p = nxt ? Math.min(1, ( (G ? G.score : 0) - start) / (end - start)) : 1;
  $('#themeProg').style.width = (p * 100).toFixed(1) + '%';
  $('#themeName').textContent = themeNow().name + (nxt && autoTheme ? `  ·  next ${nxt.name} at ${nxt.at}` : '');
}

function toast(text, big = true, ms = 900) { toasts.push({ text, big, t0: performance.now(), ms }); }
function burst(x, y, col, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, sp = 80 + Math.random() * 280;
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.5, age: 0, r: 2 + Math.random() * 3, col, g: 500 });
  }
}

function layout() {
  const w = Math.min(innerWidth, 520), trayH = Math.max(120, Math.min(170, innerHeight * 0.2));
  const avail = innerHeight - 96 - trayH - 24 - 20;
  cell = Math.max(22, Math.floor(Math.min((w - 24) / SIZE, avail / SIZE)));
  pad = Math.max(8, Math.round(cell * 0.22));
  DPR = Math.min(2.5, devicePixelRatio || 1);
  const bw = pad * 2 + cell * SIZE, bh = bw;
  boardCv.style.width = bw + 'px'; boardCv.style.height = bh + 'px';
  boardCv.width = Math.round(bw * DPR); boardCv.height = Math.round(bh * DPR);
  const tw = w, th = trayH;
  trayCv.style.width = tw + 'px'; trayCv.style.height = th + 'px';
  trayCv.width = Math.round(tw * DPR); trayCv.height = Math.round(th * DPR);
  fx.width = innerWidth * DPR; fx.height = innerHeight * DPR;
  const slotW = tw / 3;
  trayLayout = [0, 1, 2].map((i) => ({ i, cx: slotW * (i + 0.5), cy: th / 2, slotW, th }));
}

function drawBoard(now) {
  const t = themeNow(), ctx = boardCtx, W = boardCv.width / DPR, H = boardCv.height / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  if (!G) return;
  // board card
  ctx.save(); ctx.shadowColor = '#0008'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.board[1]); g.addColorStop(1, t.board[0]);
  ctx.fillStyle = g; roundRect(ctx, 0, 0, W, H, 16); ctx.fill(); ctx.restore();
  // faint grid dots / stars for galaxy
  if (t.id === 'galaxy') {
    ctx.fillStyle = 'rgba(220,200,255,.35)';
    for (let i = 0; i < 28; i++) { const sx = ((i * 47) % (W - 20)) + 10, sy = ((i * 83) % (H - 20)) + 10; ctx.beginPath(); ctx.arc(sx, sy, 0.8 + (i % 3) * 0.4, 0, 7); ctx.fill(); }
  }
  const a = themeFade > 0 && prevTheme ? themeFade : 0;
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const x = pad + c * cell, y = pad + r * cell;
    ctx.fillStyle = t.grid; roundRect(ctx, x + cell * 0.08, y + cell * 0.08, cell * 0.84, cell * 0.84, 6); ctx.fill();
    const v = G.board[r][c];
    if (v) {
      const dying = clearsAnim && ((clearsAnim.lines.rows.includes(r) || clearsAnim.lines.cols.includes(c)) && performance.now() < clearsAnim.until);
      if (dying) { const k = 1 - (clearsAnim.until - performance.now()) / 280; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k); ctx.translate(x + cell / 2, y + cell / 2); ctx.scale(1 + k * 0.3, 1 + k * 0.3); ctx.translate(-cell / 2, -cell / 2); drawBlock(ctx, 0, 0, cell, v, t); ctx.restore(); }
      else {
        if (a) { ctx.save(); ctx.globalAlpha = a; drawBlock(ctx, x, y, cell, v, prevTheme); ctx.restore(); ctx.save(); ctx.globalAlpha = 1 - a; drawBlock(ctx, x, y, cell, v, t); ctx.restore(); }
        else drawBlock(ctx, x, y, cell, v, t);
      }
    }
  }
  // ghost
  if (drag && drag.gr != null) {
    for (const [dr, dc] of drag.cells) drawBlock(ctx, pad + (drag.gc + dc) * cell, pad + (drag.gr + dr) * cell, cell, drag.color, t, { ghost: true, invalid: !drag.valid });
  }
}

function fitPiece(cells, maxS) {
  const w = Math.max(...cells.map((c) => c[1])) + 1, h = Math.max(...cells.map((c) => c[0])) + 1;
  return Math.min(maxS / w, maxS / h);
}

function drawTray() {
  const t = themeNow(), ctx = trayCtx, W = trayCv.width / DPR, H = trayCv.height / DPR;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, H);
  if (!G) return;
  trayLayout.forEach((sl, i) => {
    const p = G.tray[i];
    ctx.fillStyle = '#ffffff10'; roundRect(ctx, sl.cx - sl.slotW * 0.44, 8, sl.slotW * 0.88, H - 16, 16); ctx.fill();
    if (!p || (drag && drag.slot === i)) return;
    const fits = E.canFit(G.board, p.cells);
    const s = fitPiece(p.cells, Math.min(sl.slotW * 0.7, H - 28));
    const pw = (Math.max(...p.cells.map((c) => c[1])) + 1) * s, ph = (Math.max(...p.cells.map((c) => c[0])) + 1) * s;
    const ox = sl.cx - pw / 2, oy = sl.cy - ph / 2;
    sl.s = s; sl.ox = ox; sl.oy = oy;
    p.cells.forEach(([r, c]) => drawBlock(ctx, ox + c * s, oy + r * s, s, p.color, t, { gray: !fits }));
  });
}

function drawDrag() {
  if (!drag) return;
  const t = themeNow(), ctx = fxCtx;
  const s = drag.s, pw = (Math.max(...drag.cells.map((c) => c[1])) + 1) * s, ph = (Math.max(...drag.cells.map((c) => c[0])) + 1) * s;
  drag.cells.forEach(([r, c]) => drawBlock(ctx, drag.x - pw / 2 + c * s, drag.y - ph / 2 + r * s, s, drag.color, t));
}

function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

function loop(now) {
  raf = requestAnimationFrame(loop);
  if (themeFade > 0) themeFade = Math.max(0, themeFade - 0.04);
  drawBoard(now); drawTray();
  const ctx = fxCtx; ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => (p.age += 0.016) < p.life);
  for (const p of parts) { p.vy += p.g * 0.016; p.x += p.vx * 0.016; p.y += p.vy * 0.016; ctx.globalAlpha = Math.max(0, 1 - p.age / p.life); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
  const overlayOn = document.querySelector('.modal.on, #menu.on');
  toasts = toasts.filter((t) => now - t.t0 < t.ms);
  if (!overlayOn) {
    toasts.forEach((t, i) => {
      const k = (now - t.t0) / t.ms;
      ctx.save();
      ctx.translate(innerWidth / 2, innerHeight * 0.32 - k * 36 - i * 50);
      ctx.globalAlpha = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
      ctx.font = `700 ${t.big ? 40 : 24}px Fredoka, system-ui`;
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#0008'; ctx.shadowBlur = 12;
      ctx.fillText(t.text, 0, 0); ctx.restore();
    });
  }
  drawDrag();
  if (clearsAnim && now > clearsAnim.until) clearsAnim = null;
}
addEventListener('resize', () => { layout(); });

function startGame() {
  G = E.newGame(); G.best = save.best; G.themeIndex = 0;
  if (!autoTheme && save.themePref !== 'auto') G.themeIndex = Math.max(0, THEMES.findIndex((t) => t.id === save.themePref));
  $('#menu').classList.remove('on'); $('#mOver').classList.remove('on');
  applyBg(); hud(); layout();
}

function popupFor(res) {
  if (res.boardClear) { toast('Board Clear!', true, 1200); setTimeout(() => toast('Perfect!', false, 900), 400); return; }
  if (res.combo >= 2) toast(`Combo x${res.combo}!`, true);
  else if (res.lines.n >= 3) toast('Amazing!', true);
  else if (res.lines.n === 2) toast('Great!', true);
  else if (res.lines.n === 1) toast('Nice!', false);
}

function switchTheme(reason) {
  const next = (G.themeIndex + 1) % THEMES.length;
  prevTheme = THEMES[G.themeIndex];
  G.themeIndex = next;
  themeFade = 1;
  const th = THEMES[next];
  unlockTheme(th.id);
  applyBg(); hud();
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
    unlockTheme(THEMES[at.index].id); applyBg(); hud();
    toast(`New look: ${THEMES[at.index].name}`, false, 1200); sfx.theme();
  }
}

function commitMove(slot, r, c) {
  const p = G.tray[slot]; if (!p) return false;
  const res = E.resolveMove(G.board, p.cells, r, c, p.color, G.combo);
  if (!res) return false;
  G.board = res.board; G.combo = res.combo; G.score += res.score.total;
  if (G.score > save.best) { save.best = G.score; persist(); }
  THEMES.forEach((t) => { if (G.score >= t.at) unlockTheme(t.id); });
  G.tray[slot] = null;
  if (G.tray.every((x) => !x)) G.tray = E.fillTray(G.board);
  sfx.place();
  if (res.lines.n) {
    clearsAnim = { lines: res.lines, until: performance.now() + 280 };
    const br = boardCv.getBoundingClientRect();
    res.lines.rows.forEach((rr) => burst(br.left + br.width / 2, br.top + pad + (rr + 0.5) * cell, '#fff', 22));
    res.lines.cols.forEach((cc) => burst(br.left + pad + (cc + 0.5) * cell, br.top + br.height / 2, '#fff', 22));
    if (res.combo >= 2) sfx.combo(res.combo); else sfx.clear();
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
  G.over = true; sfx.over();
  if (G.score > 0) {
    save.scores = [{ score: G.score, at: Date.now() }, ...save.scores].sort((a, b) => b.score - a.score).slice(0, 10);
    if (G.score > save.best) save.best = G.score;
    persist();
  }
  $('#ovScore').textContent = G.score;
  $('#ovBest').textContent = `Best ${save.best}`;
  $('#ovList').innerHTML = save.scores.map((s, i) => `<div><span>${i + 1}. ${s.score}</span><span>${new Date(s.at).toLocaleDateString()}</span></div>`).join('') || '<div>No scores yet</div>';
  $('#mOver').classList.add('on');
}

function boardCellAt(px, py) {
  const r = boardCv.getBoundingClientRect();
  const c = Math.floor((px - r.left - pad) / cell), row = Math.floor((py - r.top - pad) / cell);
  return { r: row, c, inside: row >= 0 && c >= 0 && row < SIZE && c < SIZE };
}

function trayHit(px, py) {
  const r = trayCv.getBoundingClientRect();
  if (py < r.top || py > r.bottom || px < r.left || px > r.right) return -1;
  const x = px - r.left;
  return trayLayout.findIndex((s) => Math.abs(x - s.cx) < s.slotW * 0.45);
}

function updateGhost(px, py) {
  if (!drag) return;
  // anchor: use the top-left of the piece in screen space, snapped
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
  drag = { slot, cells: p.cells, color: p.color, s: Math.max(cell * 0.95, sl.s || cell * 0.7), x: t.clientX, y: t.clientY - lift, valid: false, gr: null, gc: null, lift, pointer: t.pointerId };
  if (e.pointerId != null && e.currentTarget.setPointerCapture) { try { trayCv.setPointerCapture(e.pointerId); boardCv.setPointerCapture(e.pointerId); } catch { } }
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


$('#bPlay').onclick = () => { unlock(); sfx.click(); startGame(); };
$('#bMenu').onclick = () => { sfx.click(); $('#menu').classList.add('on'); };
$('#ovRetry').onclick = () => { sfx.click(); startGame(); };
$('#ovMenu').onclick = () => { sfx.click(); $('#mOver').classList.remove('on'); $('#menu').classList.add('on'); hud(); };
$('#bMute').onclick = () => { setMuted(!isMuted()); unlock(); hud(); sfx.click(); };
$('#bThemes').onclick = $('#bPal').onclick = () => { sfx.click(); openGal(); };
$('#galClose').onclick = () => { sfx.click(); $('#mGal').classList.remove('on'); };
$('#galAuto').onclick = () => { autoTheme = true; save.themePref = 'auto'; persist(); sfx.click(); openGal(); applyBg(); hud(); };

function openGal() {
  toasts = [];
  const gal = $('#gal'); gal.innerHTML = '';
  THEMES.forEach((th) => {
    const open = save.unlocked.includes(th.id);
    const el = document.createElement('button');
    el.className = 'tcard' + (open ? '' : ' lock') + ((themeNow().id === th.id) ? ' on' : '');
    el.innerHTML = `<canvas width="160" height="80"></canvas><div class="tn">${th.name}</div>${open ? '' : `<span class="lk">🔒</span><div class="need">${th.at.toLocaleString('en-US')}</div>`}`;
    const c = el.querySelector('canvas').getContext('2d');
    // mini preview
    c.fillStyle = th.board[0]; c.fillRect(0, 0, 160, 80);
    [1, 2, 3, 4, 5, 6].forEach((ci, i) => drawBlock(c, 6 + (i % 3) * 50, 8 + Math.floor(i / 3) * 36, 34, ci, th));
    if (open) el.onclick = () => { autoTheme = false; save.themePref = th.id; persist(); if (G) G.themeIndex = THEMES.indexOf(th); applyBg(); hud(); sfx.click(); openGal(); };
    gal.appendChild(el);
  });
  $('#mGal').classList.add('on');
}

document.addEventListener('pointerdown', () => unlock(), { once: true });
hud(); layout(); applyBg(); raf = requestAnimationFrame(loop);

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
