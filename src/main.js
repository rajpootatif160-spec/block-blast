import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-700.css';
import './style.css';
import { Application, Container, Sprite, Texture, Rectangle, CanvasSource, Graphics } from 'pixi.js';
import gsap from 'gsap';
import * as E from './engine.js';
import { THEMES, themeAtScore, nextMilestone, themeById, THEME_COUNT } from './themes.js';
import { blockCanvas, whiteBlockCanvas, softDotCanvas, ringCanvas, starCanvas, streakCanvas, panelCanvas, textCanvas, BLOCK_FRAC } from './blocktex.js';
import { sfx, isMuted, setMuted, isMusic, setMusic, unlock } from './sound.js';
import { haptics } from './haptics.js';

const $ = (s, r = document) => r.querySelector(s);
const SIZE = E.SIZE;
const ICON = {
  pal: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4"/><circle cx="16" cy="8" r="4"/><circle cx="8" cy="16" r="4"/><circle cx="16" cy="16" r="4"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.2h-4l-.3 2.7a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.3 2.7h4l.3-2.7a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5A3.5 3.5 0 1 1 13 8.5a3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path fill="#ffd56a" stroke="#b9800c" stroke-width="1" d="M3.5 9.2 7.2 13 12 4.8 16.8 13l3.7-3.8V19H3.5z"/><rect x="4" y="18.2" width="16" height="2.2" rx="0.6" fill="#ffd56a"/></svg>',
};

const SAVE = 'blockbuster-v3';
const SAVE_V2 = 'blockbuster-v2';
const SAVE_V1 = 'blockbuster-v1';
function migrateScores(old, mul) {
  return {
    themePref: old.themePref || 'auto',
    unlocked: Array.isArray(old.unlocked) && old.unlocked.length ? old.unlocked : ['jewel'],
    best: (old.best || 0) * mul,
    scores: (old.scores || []).map((x) => ({ ...x, score: (x.score || 0) * mul })),
  };
}
function loadSave() {
  const fresh = { best: 0, scores: [], unlocked: ['jewel'], themePref: 'auto', ver: 3 };
  try {
    const raw3 = localStorage.getItem(SAVE);
    if (raw3) return Object.assign(fresh, JSON.parse(raw3));
    const raw2 = localStorage.getItem(SAVE_V2);
    if (raw2) return Object.assign(fresh, migrateScores(JSON.parse(raw2), 10));
    const raw1 = localStorage.getItem(SAVE_V1);
    if (raw1) return Object.assign(fresh, migrateScores(JSON.parse(raw1), 100));
  } catch { }
  return fresh;
}
let save = loadSave();
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { } };
const unlockTheme = (id) => { if (!save.unlocked.includes(id)) { save.unlocked.push(id); persist(); return true; } return false; };
THEMES.forEach((t) => { if (save.best >= t.at) unlockTheme(t.id); });

const app$ = $('#app');
app$.innerHTML = `
<div id="menu" class="on">
  <canvas id="menuArt" width="560" height="200"></canvas>
  <h1>Block Buster</h1>
  <p>Drag shapes. Clear lines. Unlock ${THEME_COUNT} looks.</p>
  <div class="bestpill">${ICON.crown}<span id="mBest">Best 0</span></div>
  <button class="btn play" id="bPlay">Play</button>
  <div class="row"><button class="btn alt sm" id="bThemes">Looks</button><button class="btn alt sm" id="bSet2">Settings</button></div>
  <div class="err" id="err" hidden></div>
</div>
<div class="hud">
  <div class="bestpill">${ICON.crown}<span id="best">0</span></div>
  <div class="hud-right">
    <button class="ibtn" id="bPal" aria-label="Looks">${ICON.pal}</button>
    <button class="ibtn" id="bSet" aria-label="Settings">${ICON.gear}</button>
    <button class="ibtn" id="bMenu" aria-label="Menu">${ICON.home}</button>
  </div>
</div>
<div id="scoreWrap"><div class="score" id="score">0</div><div class="combo" id="combo" hidden>COMBO x2</div></div>
<div class="livebest" id="liveBest" hidden><span>NEW BEST!</span></div>
<div id="dock">
  <div class="dock-l"><div class="dock-t" id="themeName">Jewel</div><div class="themebar"><i id="themeProg"></i></div><div class="dock-s" id="nextName"></div></div>
  <canvas id="nextPrev" width="168" height="64"></canvas>
</div>
<div class="modal" id="mOver"><div class="sheet">
  <h3>Game Over</h3>
  <div class="big" id="ovScore">0</div>
  <div class="newbest" id="ovNew" hidden>NEW BEST!</div>
  <div class="sub" id="ovBest"></div>
  <div class="scores" id="ovList"></div>
  <div class="row"><button class="btn" id="ovRetry">Play Again</button><button class="btn alt" id="ovMenu">Menu</button></div>
</div></div>
<div class="modal" id="mGal"><div class="sheet">
  <h3>Looks</h3>
  <div class="sub">Clear the whole board or raise your score to unlock more.</div>
  <div class="gallery" id="gal"></div>
  <div class="row"><button class="btn alt" id="galAuto">Auto</button><button class="btn" id="galClose">Close</button></div>
</div></div>
<div class="modal" id="mSet"><div class="sheet">
  <h3>Settings</h3>
  <div class="toggles">
    <button class="tgl" id="tSound"><span>Sound</span><i></i></button>
    <button class="tgl" id="tMusic"><span>Music</span><i></i></button>
    <button class="tgl" id="tHaptics"><span>Haptics</span><i></i></button>
  </div>
  <div class="row"><button class="btn" id="setClose">Done</button></div>
</div></div>
`;

// ---------- state ----------
let G = null, autoTheme = save.themePref === 'auto', inMenu = true;
let W = innerWidth, H = innerHeight, cell = 40, pad = 10, bw = 380, boardX = 0, boardY = 0, trayY = 0, trayH = 140, dockY = 0, dockH = 70, scoreY = 60;
let TEX_S = 128, blockScale = 1, DPR = Math.min(2.5, devicePixelRatio || 1);
let drag = null, prevTheme = null, shakeAmp = 0, frameTimes = [];
const cellTheme = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
const cellSq = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => ({ x: 1, y: 1 })));
const cellTint = Array.from({ length: SIZE }, () => Array(SIZE).fill(0xffffff));
let preview = null; // Set of "r,c" that would clear
const disp = { v: 0 };
const parts = [];

function themeNow() {
  if (!autoTheme && save.themePref && save.themePref !== 'auto') return themeById(save.themePref);
  return THEMES[G ? G.themeIndex : 0];
}
const hex = (h, s, l) => { s /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l); const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return (Math.round(f(0) * 255) << 16) | (Math.round(f(8) * 255) << 8) | Math.round(f(4) * 255); };
const themeHex = (t, i) => { const [h, s, l] = t.colors[i % t.colors.length]; return hex(h, s, Math.min(85, l + 8)); };

// ---------- background (2D canvas, low-res: content is soft) ----------
const bgCv = document.createElement('canvas'); bgCv.id = 'bg'; document.body.prepend(bgCv);
let bgCtx = bgCv.getContext('2d');
let bgPrev = null; const bgK = { v: 1 };
let bokeh = [];
function seedBokeh() {
  bokeh = Array.from({ length: 20 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 14 + Math.random() * 36, vx: (Math.random() - 0.5) * 0.008, vy: -0.006 - Math.random() * 0.012, a: 0.1 + Math.random() * 0.14, ci: i % 6, ph: Math.random() * 6 }));
}
function paintBg(t, alpha, now) {
  const c = bgCtx; c.globalAlpha = alpha;
  const k = (Math.sin(now / 5000) + 1) / 2;
  const g = c.createLinearGradient(0, 0, W * 0.5, H);
  g.addColorStop(0, t.bg[1]); g.addColorStop(0.5 + k * 0.1, t.bg[0]); g.addColorStop(1, '#05040e');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  [[0, 0.12, 0.08], [2, 0.9, 0.4], [4, 0.2, 0.9]].forEach(([ci, fx0, fy0], i) => {
    const [hh, ss, ll] = t.colors[ci];
    const x = W * (fx0 + Math.sin(now / (5200 + i * 1300) + i) * 0.1), y = H * (fy0 + Math.cos(now / (6100 + i * 900)) * 0.06);
    const gg = c.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.6);
    gg.addColorStop(0, `hsla(${hh},${ss}%,${ll}%,.32)`); gg.addColorStop(1, `hsla(${hh},${ss}%,${ll}%,0)`);
    c.fillStyle = gg; c.fillRect(0, 0, W, H);
  });
  c.globalAlpha = 1;
}
const BG_K = 0.5; let bgFrame = 0; const bokehCache = new Map();
function bokehSprite(t, ci) {
  const key = t.id + ci; let c = bokehCache.get(key);
  if (!c) {
    const [hh, ss, ll] = t.colors[ci]; c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, `hsla(${hh},${ss}%,${Math.min(90, ll + 18)}%,1)`); rg.addColorStop(1, `hsla(${hh},${ss}%,${ll}%,0)`);
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64); bokehCache.set(key, c); if (bokehCache.size > 40) bokehCache.delete(bokehCache.keys().next().value);
  }
  return c;
}
const bgBase = document.createElement('canvas'), bgBaseCtx = bgBase.getContext('2d');
function drawBg(now, dt) {
  const w = Math.ceil(W * BG_K), h = Math.ceil(H * BG_K);
  if (bgBase.width !== w || bgBase.height !== h) { bgBase.width = w; bgBase.height = h; bgFrame = 0; }
  if (bgFrame++ % 3 === 0 || bgK.v < 1) {
    const real = bgCtx; bgCtx = bgBaseCtx; const sw = W, sh = H; W = w; H = h;
    bgCtx.setTransform(1, 0, 0, 1, 0, 0);
    if (bgPrev && bgK.v < 1) { paintBg(bgPrev, 1, now); paintBg(themeNow(), bgK.v, now); } else paintBg(themeNow(), 1, now);
    W = sw; H = sh; bgCtx = real;
  }
  bgCtx.setTransform(1, 0, 0, 1, 0, 0);
  bgCtx.drawImage(bgBase, 0, 0);
  const t = themeNow();
  for (const b of bokeh) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.ph += dt;
    if (b.y < -0.08) { b.y = 1.08; b.x = Math.random(); }
    if (b.x < -0.08) b.x = 1.08; if (b.x > 1.08) b.x = -0.08;
    const r = b.r * BG_K;
    bgCtx.globalAlpha = b.a * (0.7 + 0.3 * Math.sin(b.ph * 1.3));
    bgCtx.drawImage(bokehSprite(t, b.ci), b.x * w - r, b.y * h - r, r * 2, r * 2);
  }
  bgCtx.globalAlpha = 1;
}

// ---------- textures ----------
const toTex = (canvas, mip = true) => {
  try { return new Texture({ source: new CanvasSource({ resource: canvas, autoGenerateMipmaps: mip }) }); }
  catch { return Texture.from(canvas, true); }
};
const texCache = new Map();
function themeTex(th) {
  let e = texCache.get(th.id);
  if (!e) {
    e = { blocks: [null], shards: [null] };
    const B = TEX_S * BLOCK_FRAC, o = (TEX_S - B) / 2, q = B / 3;
    for (let ci = 1; ci <= 6; ci++) {
      const t = toTex(blockCanvas(th, ci, TEX_S)); e.blocks.push(t);
      const sh = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) sh.push(new Texture({ source: t.source, frame: new Rectangle(o + j * q, o + i * q, q, q) }));
      e.shards.push(sh);
    }
    texCache.set(th.id, e);
    if (texCache.size > 4) {
      const keep = new Set([th.id, themeNow().id, prevTheme && prevTheme.id]);
      for (const [k, v] of texCache) if (!keep.has(k) && texCache.size > 4) { texCache.delete(k); setTimeout(() => v.blocks.forEach((t) => t && t.destroy(true)), 4000); }
    }
  }
  return e;
}
let FX = {};
const textCache = new Map();
function textTex(str, opt) {
  const key = str + JSON.stringify(opt || {});
  let t = textCache.get(key);
  if (!t) { const { canvas, res } = textCanvas(str, opt); t = { tex: toTex(canvas, false), res }; textCache.set(key, t); if (textCache.size > 60) { const k = textCache.keys().next().value; const old = textCache.get(k); textCache.delete(k); setTimeout(() => old.tex.destroy(true), 3000); } }
  return t;
}

// ---------- Pixi ----------
let pixiReady = false;
let app, world, boardCont, panelLayer, blocksLayer, ghostLayer, previewLayer, trayLayer, fxLayer, dragShadowLayer, dragLayer, textLayer, flashSpr, panelSpr = null, panelMask = null;
const cellSpr = [];
const ghostSpr = [], prevSpr = [];
const slots = [0, 1, 2].map(() => ({ piece: null, cont: null, fly: false }));

function computeLayout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2.5, devicePixelRatio || 1);
  const hudH = 58, scoreH = 66, side = W < 500 ? 10 : 18, dockMin = 64, bot = 10;
  const padFor = (bo) => Math.max(7, Math.round(bo * 0.028));
  const cellFor = (bo) => Math.floor((bo - 2 * padFor(bo)) / SIZE);
  let bo = Math.min(W - side * 2, 560);
  let th = cellFor(bo) * 0.6 * 5 + 30;
  const avail = H - hudH - scoreH - th - dockMin - bot - 20;
  if (bo > avail) bo = Math.max(230, avail);
  pad = padFor(bo); cell = cellFor(bo); bw = cell * SIZE + pad * 2;
  trayH = Math.round(cell * 0.6 * 5 + 30);
  let spare = H - hudH - scoreH - bw - trayH - dockMin - bot;
  const te = Math.max(0, Math.min(spare * 0.4, cell * 1.5)); trayH += te; spare -= te;
  dockH = dockMin + Math.max(0, Math.min(spare * 0.3, 30)); spare -= dockH - dockMin;
  const gap = Math.max(2, spare / 4);
  scoreY = hudH + gap * 0.4;
  boardY = Math.round(scoreY + scoreH + gap * 0.9);
  boardX = Math.round((W - bw) / 2);
  trayY = boardY + bw + gap * 0.5;
  dockY = trayY + trayH + gap * 0.6;
  const want = Math.min(256, Math.max(128, 2 ** Math.ceil(Math.log2((cell * DPR) / BLOCK_FRAC))));
  if (want !== TEX_S) { TEX_S = want; for (const [, v] of texCache) setTimeout(() => v.blocks.forEach((t) => t && t.destroy(true)), 4000); texCache.clear(); }
  blockScale = (cell - 0.6) / (TEX_S * BLOCK_FRAC);
}

function applyLayout() {
  computeLayout();
  bgCv.width = Math.ceil(W * BG_K); bgCv.height = Math.ceil(H * BG_K);
  $('#scoreWrap').style.top = scoreY + 'px';
  const lb = $('#liveBest'); if (lb) lb.style.top = (scoreY + 58) + 'px';
  const dock = $('#dock'); dock.style.top = dockY + 'px'; dock.style.left = boardX + 'px'; dock.style.width = bw + 'px'; dock.style.height = dockH + 'px';
  if (!app || !pixiReady) return;
  boardCont.position.set(boardX, boardY);
  rebuildPanel();
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) cellSpr[r][c].position.set(pad + (c + 0.5) * cell, pad + (r + 0.5) * cell);
  flashSpr.width = W; flashSpr.height = H;
  slots.forEach((s) => { s.piece = undefined; });
}

function rebuildPanel(fromTheme) {
  const t = themeNow();
  const { canvas, margin } = panelCanvas(t, bw, cell, pad, DPR);
  const spr = new Sprite(toTex(canvas, false));
  spr.position.set(-margin, -margin); spr.scale.set(1 / DPR);
  const old = panelSpr; panelSpr = spr; panelLayer.addChild(spr);
  if (old && fromTheme) {
    // radial wipe of the new panel over the old one
    const m = new Graphics(); boardCont.addChild(m); spr.mask = m;
    const st = { r: 1 };
    gsap.to(st, { r: bw * 0.78, duration: 0.75, ease: 'expo.inOut', onUpdate: () => { m.clear().circle(bw / 2, bw / 2, st.r).fill(0xffffff); }, onComplete: () => { spr.mask = null; m.destroy(); old.destroy({ texture: true, textureSource: true }); } });
  } else if (old) old.destroy({ texture: true, textureSource: true });
}

function sprite(tex, x = 0, y = 0, parent = fxLayer) { const s = new Sprite(tex); s.anchor.set(0.5); s.position.set(x, y); parent.addChild(s); return s; }

async function boot() {
  computeLayout();
  app = new Application();
  await app.init({ resizeTo: window, backgroundAlpha: 0, antialias: true, resolution: DPR, autoDensity: true, preference: 'webgl', powerPreference: 'high-performance' });
  app.canvas.id = 'board'; document.body.appendChild(app.canvas);
  world = new Container(); app.stage.addChild(world);
  boardCont = new Container(); world.addChild(boardCont);
  panelLayer = new Container(); blocksLayer = new Container(); previewLayer = new Container(); ghostLayer = new Container();
  boardCont.addChild(panelLayer, ghostLayer, blocksLayer, previewLayer);
  trayLayer = new Container(); fxLayer = new Container(); dragShadowLayer = new Container(); dragLayer = new Container(); textLayer = new Container();
  world.addChild(trayLayer, fxLayer, dragShadowLayer, dragLayer, textLayer);
  FX = { white: toTex(whiteBlockCanvas(128)), dot: toTex(softDotCanvas(64)), ring: toTex(ringCanvas(256)), star: toTex(starCanvas(64)), streak: toTex(streakCanvas(256, 64)) };
  flashSpr = new Sprite(Texture.WHITE); flashSpr.alpha = 0; flashSpr.blendMode = 'add'; app.stage.addChild(flashSpr);
  for (let r = 0; r < SIZE; r++) { cellSpr.push([]); for (let c = 0; c < SIZE; c++) { const s = sprite(Texture.EMPTY, 0, 0, blocksLayer); s.visible = false; cellSpr[r].push(s); } }
  for (let i = 0; i < 9; i++) { const g = sprite(Texture.EMPTY, 0, 0, ghostLayer); g.visible = false; ghostSpr.push(g); }
  for (let i = 0; i < 2 * SIZE; i++) { const p = sprite(Texture.WHITE, 0, 0, previewLayer); p.blendMode = 'add'; p.visible = false; prevSpr.push(p); }
  slots.forEach((s) => { s.cont = new Container(); trayLayer.addChild(s.cont); });
  world.alpha = 0;
  pixiReady = true;
  applyLayout();
  app.ticker.add(tick);
  try { await document.fonts.load('700 40px Fredoka'); } catch { }
}

// ---------- per-frame ----------
let sparkleT = 0;
let workMs = [];
function tick(tk) {
  const t0w = performance.now();
  const dt = Math.min(0.05, tk.deltaMS / 1000), now = performance.now();
  frameTimes.push(tk.deltaMS); if (frameTimes.length > 240) frameTimes.shift();
  drawBg(now, dt);
  if (shakeAmp > 0.2) { world.position.set((Math.random() - 0.5) * shakeAmp, (Math.random() - 0.5) * shakeAmp); shakeAmp *= Math.exp(-dt * 9); } else { world.position.set(0, 0); shakeAmp = 0; }
  syncBoard(now);
  syncTray();
  syncDrag(dt);
  // particles
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.age += dt;
    if (p.age >= p.life || p.s.destroyed) { if (!p.s.destroyed) p.s.destroy(); parts.splice(i, 1); continue; }
    p.vy += p.g * dt; p.vx *= p.drag || 1;
    if (p.sway) p.s.x += Math.sin(p.age * p.sway + p.ph) * 40 * dt;
    p.s.x += p.vx * dt; p.s.y += p.vy * dt; p.s.rotation += p.vr * dt;
    const k = p.age / p.life;
    p.s.alpha = (p.a0 ?? 1) * (k > p.fade ? 1 - (k - p.fade) / (1 - p.fade) : 1);
    if (p.grow) p.s.scale.set(p.sc * (1 + p.grow * k)); else if (p.shrink) p.s.scale.set(p.sc * (1 - p.shrink * k));
    if (p.flip) p.s.scale.y = p.sc * Math.cos(p.age * p.flip);
  }
  // idle sparkle on blocks
  sparkleT += dt;
  if (G && !G.over && !inMenu && sparkleT > 0.35) {
    sparkleT = 0;
    const filled = []; for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (G.board[r][c]) filled.push([r, c]);
    if (filled.length) {
      const [r, c] = filled[Math.floor(Math.random() * filled.length)];
      const s = sprite(FX.star, boardX + pad + (c + 0.25 + Math.random() * 0.3) * cell, boardY + pad + (r + 0.2 + Math.random() * 0.3) * cell);
      s.blendMode = 'add'; s.scale.set(0);
      gsap.timeline({ onComplete: () => s.destroy() }).to(s.scale, { x: cell / 90, y: cell / 90, duration: 0.3, ease: 'back.out(2)' }).to(s, { rotation: 1.2, duration: 0.6, ease: 'none' }, 0).to(s.scale, { x: 0, y: 0, duration: 0.3, ease: 'power2.in' }, 0.3);
    }
  }
  workMs.push(performance.now() - t0w); if (workMs.length > 240) workMs.shift();
}

function syncBoard() {
  const t = themeNow(), tex = themeTex(t);
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const s = cellSpr[r][c], v = G ? G.board[r][c] : 0;
    if (!v) { s.visible = false; continue; }
    s.visible = true;
    const key = r + ',' + c;
    const th = cellTheme[r][c];
    s.texture = preview && preview.has(key) ? tex.blocks[drag.p.color] : (th ? themeTex(th) : tex).blocks[v];
    const q = cellSq[r][c]; s.scale.set(blockScale * q.x, blockScale * q.y);
    s.tint = cellTint[r][c];
  }
}

function pieceDims(cells) { return { w: Math.max(...cells.map((c) => c[1])) + 1, h: Math.max(...cells.map((c) => c[0])) + 1 }; }
const slotX = (i) => boardX + (bw / 3) * (i + 0.5);
const slotY = () => trayY + trayH / 2;
const TRAY_K = 0.6;

function buildPiece(cont, p, size, tex) {
  const { w, h } = pieceDims(p.cells);
  p.cells.forEach(([r, c]) => { const s = sprite(tex.blocks[p.color], (c - (w - 1) / 2) * size, (r - (h - 1) / 2) * size, cont); s.scale.set((size - 0.6) / (TEX_S * BLOCK_FRAC)); });
}

function syncTray() {
  const tex = themeTex(themeNow());
  let n = 0;
  slots.forEach((sl, i) => {
    const p = G ? G.tray[i] || null : null;
    if (p !== sl.piece) {
      const fresh = sl.piece !== undefined;
      sl.piece = p;
      sl.cont.removeChildren().forEach((c) => c.destroy());
      gsap.killTweensOf(sl.cont.scale);
      if (p) {
        buildPiece(sl.cont, p, cell, tex);
        if (fresh) { sl.cont.scale.set(0); gsap.to(sl.cont.scale, { x: TRAY_K, y: TRAY_K, duration: 0.6, delay: 0.05 + n * 0.09, ease: 'elastic.out(1,0.55)' }); n++; }
        else sl.cont.scale.set(TRAY_K);
      }
    }
    sl.cont.position.set(slotX(i), slotY());
    sl.cont.visible = !!p && !(drag && drag.slot === i) && !sl.fly && !inMenu;
    if (p) {
      const fits = E.canFit(G.board, p.cells);
      sl.cont.children.forEach((s) => { s.texture = tex.blocks[p.color]; s.tint = fits ? 0xffffff : 0x7d7d92; });
      sl.cont.alpha = fits ? 1 : 0.5;
    }
  });
}

function syncDrag(dt) {
  ghostSpr.forEach((g) => { g.visible = false; });
  prevSpr.forEach((p) => { p.visible = false; });
  preview = null;
  if (!drag) return;
  const k = Math.min(1, dt * 24);
  const c = drag.cont;
  const dx = drag.tx - c.x;
  c.x += dx * k; c.y += (drag.ty - c.y) * k;
  const rot = Math.max(-0.2, Math.min(0.2, dx * 0.004));
  c.rotation += (rot - c.rotation) * Math.min(1, dt * 14);
  drag.shadow.position.set(c.x + cell * 0.12, c.y + cell * 0.32); drag.shadow.rotation = c.rotation; drag.shadow.scale.copyFrom(c.scale);
  if (drag.gr == null) return;
  const tex = themeTex(themeNow());
  const { cells } = drag.p;
  cells.forEach(([dr, dc], i) => {
    const r = drag.gr + dr, cc = drag.gc + dc; if (r < 0 || cc < 0 || r >= SIZE || cc >= SIZE) return;
    const g = ghostSpr[i]; g.visible = true; g.texture = tex.blocks[drag.p.color];
    g.position.set(pad + (cc + 0.5) * cell, pad + (r + 0.5) * cell); g.scale.set(blockScale);
    g.alpha = drag.valid ? 0.42 : 0.18; g.tint = drag.valid ? 0xffffff : 0xff5a5a;
  });
  if (drag.valid) {
    const b = E.applyPlace(G.board, cells, drag.gr, drag.gc, drag.p.color);
    const ln = E.findLines(b);
    if (ln.n) {
      preview = new Set();
      ln.rows.forEach((r) => { for (let q = 0; q < SIZE; q++) preview.add(r + ',' + q); });
      ln.cols.forEach((q) => { for (let r = 0; r < SIZE; r++) preview.add(r + ',' + q); });
      const pulse = 0.12 + 0.08 * Math.sin(performance.now() / 110);
      let i = 0;
      ln.rows.forEach((r) => { const p = prevSpr[i++]; p.visible = true; p.alpha = pulse; p.position.set(pad + cell * 4.5, pad + (r + 0.5) * cell); p.width = cell * 9; p.height = cell; });
      ln.cols.forEach((q) => { const p = prevSpr[i++]; p.visible = true; p.alpha = pulse; p.position.set(pad + (q + 0.5) * cell, pad + cell * 4.5); p.width = cell; p.height = cell * 9; });
    }
  }
}

// ---------- HUD ----------
function nextPreview() {
  const nxt = nextMilestone(G ? G.score : save.best ? 0 : 0) || THEMES[(themeNow() === THEMES.at(-1) ? 0 : THEMES.indexOf(themeNow()) + 1)];
  const cv = $('#nextPrev'), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  const t = autoTheme ? (nextMilestone(G ? G.score : 0) || THEMES[0]) : themeNow();
  [1, 2, 3].forEach((ci, i) => c.drawImage(blockCanvas(t, ci, 64), 4 + i * 54, 2, 60, 60));
  void nxt;
}
let lastPrevKey = '';
function hud() {
  $('#best').textContent = Math.max(save.best, G ? G.score : 0).toLocaleString('en-US');
  $('#mBest').textContent = `Best ${save.best.toLocaleString('en-US')}`;
  const sc = disp.v;
  const nxt = nextMilestone(sc), cur = themeAtScore(sc);
  const p = nxt ? Math.min(1, (sc - cur.theme.at) / Math.max(1, nxt.at - cur.theme.at)) : 1;
  $('#themeProg').style.width = (p * 100).toFixed(1) + '%';
  $('#themeName').textContent = themeNow().name;
  $('#nextName').textContent = autoTheme ? (nxt ? `Next: ${nxt.name} at ${nxt.at.toLocaleString('en-US')} · or clear the board` : 'All looks unlocked') : 'Look locked (Auto off)';
  const key = (autoTheme ? (nxt && nxt.id) : themeNow().id) + TEX_S;
  if (key !== lastPrevKey) { lastPrevKey = key; nextPreview(); }
  const badge = $('#combo');
  if (G && G.combo >= 2 && !G.over) { if (badge.hidden || badge.dataset.n !== String(G.combo)) { badge.hidden = false; badge.dataset.n = G.combo; badge.textContent = `COMBO x${G.combo}`; gsap.fromTo(badge, { scale: 0.4 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.5)' }); } }
  else badge.hidden = true;
}
function syncProgFromDisp() {
  const sc = disp.v;
  const nxt = nextMilestone(sc), cur = themeAtScore(sc);
  const p = nxt ? Math.min(1, (sc - cur.theme.at) / Math.max(1, nxt.at - cur.theme.at)) : 1;
  $('#themeProg').style.width = (p * 100).toFixed(1) + '%';
}
function rollScore() {
  const el = $('#score');
  const target = G ? G.score : 0;
  const gained = Math.max(0, target - disp.v);
  const dur = Math.min(0.6, Math.max(0.25, 0.22 + gained / 50000));
  gsap.killTweensOf(disp);
  gsap.killTweensOf(el);
  let lastShown = Math.round(disp.v);
  let lastTick = 0;
  let ticks = 0;
  gsap.to(disp, {
    v: target,
    duration: dur,
    ease: 'power3.out',
    onUpdate: () => {
      const n = Math.round(disp.v);
      el.textContent = n.toLocaleString('en-US');
      syncProgFromDisp();
      if (n !== lastShown) {
        lastShown = n;
        const now = performance.now();
        if (now - lastTick > 28) { lastTick = now; sfx.tick(ticks++); }
      }
    },
    onComplete: () => {
      el.textContent = target.toLocaleString('en-US');
      disp.v = target;
      syncProgFromDisp();
      const pop = gained >= 10000 ? 1.42 : gained >= 3000 ? 1.28 : 1.16;
      gsap.fromTo(el, { scale: pop }, { scale: 1, duration: gained >= 10000 ? 0.45 : 0.32, ease: 'back.out(3)' });
      if (gained >= 10000) {
        gsap.fromTo(el, { x: -7 }, { x: 0, duration: 0.28, ease: 'elastic.out(1,0.4)' });
      }
    },
  });
  el.classList.remove('flash');
  void el.offsetWidth;
  el.classList.add('flash');
}
let beatBestThisGame = false;
function showLiveBest() {
  const el = $('#liveBest');
  if (!el) return;
  const pill = el.querySelector('span') || el;
  el.hidden = false;
  el.style.opacity = '1';
  gsap.killTweensOf(el); gsap.killTweensOf(pill);
  gsap.fromTo(pill, { scale: 0.4, y: 8 }, { scale: 1, y: 0, duration: 0.65, ease: 'elastic.out(1,0.5)' });
  gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 });
  sfx.best();
  gsap.delayedCall(2.4, () => {
    gsap.to(el, { opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: () => { el.hidden = true; el.style.opacity = ''; } });
  });
}
function applyBgTheme(prev) {
  const t = themeNow();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg[0]);
  if (prev && prev !== t) { bgPrev = prev; bgK.v = 0; gsap.to(bgK, { v: 1, duration: 1.1, ease: 'power2.inOut' }); }
  drawMenuArt();
}

// ---------- effects ----------
function addPart(s, o) { parts.push(Object.assign({ s, vx: 0, vy: 0, vr: 0, g: 0, age: 0, life: 1, fade: 0.6, sc: s.scale.x }, o)); }
const cx = (c) => boardX + pad + (c + 0.5) * cell, cy = (r) => boardY + pad + (r + 0.5) * cell;

function popText(str, x, y, opt, { scale = 1, hold = 0.8, delay = 0, rise = 46, wobble = true } = {}) {
  const { tex, res } = textTex(str, opt);
  const s = sprite(tex, x, y, textLayer); s.scale.set(0); s.alpha = 1;
  const sc = scale / res;
  const tl = gsap.timeline({ delay, onComplete: () => s.destroy() });
  tl.to(s.scale, { x: sc, y: sc, duration: 0.7, ease: 'elastic.out(1,0.45)' });
  if (wobble) tl.fromTo(s, { rotation: -0.14 }, { rotation: 0, duration: 0.9, ease: 'elastic.out(1.2,0.3)' }, 0);
  tl.to(s, { y: y - rise, alpha: 0, duration: 0.4, ease: 'power2.in' }, hold);
  tl.to(s.scale, { x: sc * 1.15, y: sc * 1.15, duration: 0.4, ease: 'power1.out' }, hold);
  return s;
}

function fxPlace(p, r, c, after) {
  const now = 0;
  const set = new Set(p.cells.map(([dr, dc]) => (r + dr) + ',' + (c + dc)));
  p.cells.forEach(([dr, dc], i) => {
    const q = cellSq[r + dr][c + dc];
    gsap.killTweensOf(q);
    q.x = 1.22; q.y = 0.78;
    gsap.to(q, { x: 1, y: 1, duration: 0.55, delay: i * 0.012, ease: 'elastic.out(1.1,0.35)' });
    // dust puff under cells with nothing below inside the piece
    if (!set.has((r + dr + 1) + ',' + (c + dc))) {
      for (let k = 0; k < 3; k++) {
        const s = sprite(FX.dot, cx(c + dc) + (Math.random() - 0.5) * cell * 0.8, cy(r + dr) + cell * 0.45);
        s.tint = 0xe8e4ff; s.scale.set(cell / 160);
        addPart(s, { vx: (Math.random() - 0.5) * 110, vy: -20 - Math.random() * 40, life: 0.45, fade: 0.2, grow: 1.6, a0: 0.45, drag: 0.96 });
      }
    }
  });
  // neighbour wobble
  const seen = new Set();
  p.cells.forEach(([dr, dc]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => {
    const rr = r + dr + a, cc = c + dc + b, k = rr + ',' + cc;
    if (rr < 0 || cc < 0 || rr >= SIZE || cc >= SIZE || set.has(k) || seen.has(k) || !after[rr][cc]) return;
    seen.add(k); const q = cellSq[rr][cc]; gsap.killTweensOf(q); q.x = q.y = 1;
    gsap.fromTo(q, { x: 0.9, y: 0.9 }, { x: 1, y: 1, duration: 0.5, delay: 0.04, ease: 'elastic.out(1.2,0.3)' });
  }));
  void now;
}

function shatter(x, y, shards, color) {
  shards.forEach((st, i) => {
    const gi = Math.floor(i / 3), gj = i % 3;
    const s = sprite(st, x + (gj - 1) * cell / 3, y + (gi - 1) * cell / 3);
    s.scale.set(blockScale);
    addPart(s, { vx: (gj - 1) * 150 + (Math.random() - 0.5) * 200, vy: -260 - Math.random() * 280 + (gi - 1) * 70, vr: (Math.random() - 0.5) * 14, g: 1500, life: 0.75 + Math.random() * 0.35, fade: 0.55, shrink: 0.5 });
  });
  for (let k = 0; k < 3; k++) {
    const s = sprite(FX.star, x, y); s.blendMode = 'add'; s.tint = color; s.scale.set(cell / 70);
    addPart(s, { vx: (Math.random() - 0.5) * 420, vy: (Math.random() - 0.5) * 420 - 80, vr: 6, life: 0.5, fade: 0.3, shrink: 0.9, drag: 0.94 });
  }
}

function flash(strength) {
  gsap.killTweensOf(flashSpr);
  flashSpr.alpha = 0.32 * strength;
  gsap.to(flashSpr, { alpha: 0, duration: 0.4, ease: 'power2.out' });
  const g = sprite(FX.dot, boardX + bw / 2, boardY + bw / 2); g.blendMode = 'add'; g.tint = themeHex(themeNow(), 0);
  g.scale.set(bw / 50); g.alpha = 0.55 * strength;
  gsap.to(g, { alpha: 0, duration: 0.6, ease: 'power2.out', onComplete: () => g.destroy() });
  gsap.to(g.scale, { x: bw / 36, y: bw / 36, duration: 0.6, ease: 'expo.out' });
}

const TIERS = [
  ['Good!', ['#ffffff', '#9fe3ff'], '#1b3f86'],
  ['Great!', ['#fffbd0', '#ffc53d'], '#7a3d00'],
  ['Excellent!', ['#ffe0f8', '#ff5fd1'], '#5c0a55'],
  ['Amazing!', ['#e4ffc4', '#3fdc74'], '#0b4d24'],
  ['Unbelievable!', ['#ffffff', '#ffd23f', '#ff7a1a'], '#6b1200'],
];

function fxClear(res, placed, pr, pc, p) {
  const { w, h } = pieceDims(p.cells);
  const ccol = pc + (w - 1) / 2, crow = pr + (h - 1) / 2;
  const m = new Map();
  res.lines.rows.forEach((r) => { for (let c = 0; c < SIZE; c++) { const k = r + ',' + c, seq = Math.abs(c - ccol); if (!m.has(k) || m.get(k).seq > seq) m.set(k, { r, c, seq }); } });
  res.lines.cols.forEach((c) => { for (let r = 0; r < SIZE; r++) { const k = r + ',' + c, seq = Math.abs(r - crow); if (!m.has(k) || m.get(k).seq > seq) m.set(k, { r, c, seq }); } });
  let sx = 0, sy = 0;
  for (const { r, c, seq } of m.values()) {
    const v = placed[r][c]; if (!v) continue;
    const th = cellTheme[r][c] || themeNow(), tex = themeTex(th);
    const x = cx(c), y = cy(r); sx += x; sy += y;
    const b = sprite(tex.blocks[v], x, y); b.scale.set(blockScale);
    const wh = sprite(FX.white, x, y); wh.scale.set(cell / (128 * BLOCK_FRAC)); wh.alpha = 0; wh.blendMode = 'add';
    const d = seq * 0.03;
    gsap.to(wh, { alpha: 1, duration: 0.09, delay: d, ease: 'power2.out' });
    gsap.to(b.scale, { x: blockScale * 1.14, y: blockScale * 1.14, duration: 0.11, delay: d, ease: 'back.out(3)' });
    const col = themeHex(th, v - 1);
    gsap.delayedCall(d + 0.14, () => { shatter(x, y, tex.shards[v], col); b.destroy(); wh.destroy(); });
  }
  const n = m.size || 1; sx /= n; sy /= n;
  // light streaks
  res.lines.rows.forEach((r) => { const s = sprite(FX.streak, boardX + pad - cell * 2, cy(r)); s.blendMode = 'add'; s.width = cell * 4; s.height = cell * 1.8; gsap.to(s, { x: boardX + pad + cell * 11, duration: 0.42, ease: 'power2.inOut', onComplete: () => s.destroy() }); });
  res.lines.cols.forEach((c) => { const s = sprite(FX.streak, cx(c), boardY + pad - cell * 2); s.blendMode = 'add'; s.rotation = Math.PI / 2; s.width = cell * 4; s.height = cell * 1.8; gsap.to(s, { y: boardY + pad + cell * 11, duration: 0.42, ease: 'power2.inOut', onComplete: () => s.destroy() }); });
  shakeAmp = Math.min(20, 3 + res.lines.n * 3.5 + (res.combo - 1) * 2.5);
  flash(Math.min(1.4, 0.55 + res.lines.n * 0.25));
  // words
  const nL = res.lines.n, cb = res.combo;
  let tier = nL >= 5 || cb >= 6 ? 4 : nL >= 4 || cb >= 5 ? 3 : nL >= 3 || cb >= 4 ? 2 : nL === 2 || cb >= 3 ? 1 : 0;
  const wy = sy < boardY + bw * 0.55 ? boardY + bw * 0.66 : boardY + bw * 0.3;
  if (!res.boardClear) {
    const [word, fill, stroke] = TIERS[tier];
    popText(word, boardX + bw / 2, wy, { size: 58, fill, stroke }, { scale: Math.min(1, (bw * 0.82) / (word.length * 34)) * (1 + tier * 0.06) });
    sfx.word(tier);
    if (cb >= 2) popText(`COMBO x${cb}`, boardX + bw / 2, wy + 56, { size: 36, fill: ['#fff3c4', '#ff9a1f'], stroke: '#5a1e00' }, { delay: 0.12, hold: 0.85 });
  }
  if (nL >= 2) {
    const labels = { 2: 'DOUBLE!', 3: 'TRIPLE!', 4: 'QUAD!', 5: 'PENTA!' };
    const label = labels[nL] || `${nL} LINES!`;
    const my = res.boardClear ? boardY + bw * 0.38 + 112 : wy + (cb >= 2 ? 100 : 56);
    popText(label, boardX + bw / 2, my, { size: 32, fill: ['#e8f6ff', '#7ad7ff'], stroke: '#123a6a' }, { delay: 0.08, hold: 0.8, wobble: false });
  }
  return { x: sx, y: sy };
}

function flyScore(gained, x, y, big) {
  const { tex, res } = textTex(`+${gained.toLocaleString('en-US')}`, { size: big ? 48 : 36, fill: ['#ffffff', '#ffe27a'], stroke: '#3b1d6e' });
  const s = sprite(tex, x, y, textLayer); s.scale.set(0);
  const target = $('#score').getBoundingClientRect();
  const tx = target.left + target.width / 2, ty = target.top + target.height / 2;
  const mx = (x + tx) / 2 + (tx - x) * 0.08, my = Math.min(y, ty) - Math.max(36, Math.abs(ty - y) * 0.18);
  rollScore();
  sfx.fly();
  gsap.timeline({ onComplete: () => s.destroy() })
    .to(s.scale, { x: 1 / res, y: 1 / res, duration: 0.12, ease: 'back.out(2.5)' })
    .to(s, { x: mx, y: my, duration: 0.14, ease: 'power2.out' }, 0)
    .to(s, { x: tx, y: ty, duration: 0.21, ease: 'power3.in' }, 0.14)
    .to(s.scale, { x: 0.4 / res, y: 0.4 / res, duration: 0.21, ease: 'power2.in' }, 0.14);
}

function fxBoardClear(gainedBonus) {
  const t = themeNow();
  gsap.delayedCall(0.3, () => {
    sfx.perfect(); haptics.boardClear();
    shakeAmp = 22; flash(1.8);
    const ring = sprite(FX.ring, boardX + bw / 2, boardY + bw / 2); ring.blendMode = 'add'; ring.scale.set(0.2); ring.tint = 0xfff1b0;
    gsap.to(ring.scale, { x: (bw * 2.2) / 256, y: (bw * 2.2) / 256, duration: 0.9, ease: 'expo.out' });
    gsap.to(ring, { alpha: 0, duration: 0.9, ease: 'power2.in', onComplete: () => ring.destroy() });
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, s = sprite(FX.star, boardX + bw / 2, boardY + bw / 2); s.blendMode = 'add'; s.tint = themeHex(t, i); s.scale.set(cell / 55);
      addPart(s, { vx: Math.cos(a) * (400 + Math.random() * 300), vy: Math.sin(a) * (400 + Math.random() * 300), vr: 5, life: 0.9, fade: 0.4, shrink: 0.8, drag: 0.93 });
    }
    for (let i = 0; i < 170; i++) {
      const s = sprite(Texture.WHITE, Math.random() * W, -20 - Math.random() * H * 0.5);
      s.width = 7 + Math.random() * 5; s.height = 11 + Math.random() * 7; s.tint = themeHex(t, i) ^ (i % 5 === 0 ? 0x202020 : 0);
      addPart(s, { vx: (Math.random() - 0.5) * 80, vy: 160 + Math.random() * 260, vr: (Math.random() - 0.5) * 9, g: 120, life: 2.6 + Math.random() * 1.2, fade: 0.8, sway: 3 + Math.random() * 3, ph: Math.random() * 6, flip: 6 + Math.random() * 6 });
      parts.at(-1).sc = s.scale.y;
    }
    popText('BOARD CLEAR!', boardX + bw / 2, boardY + bw * 0.38, { size: 64, fill: ['#ffffff', '#ffe066', '#ff8ad8'], stroke: '#4b1a8f' }, { scale: Math.min(1, (bw * 0.9) / 470), hold: 1.3 });
    popText(`PERFECT +${gainedBonus}`, boardX + bw / 2, boardY + bw * 0.38 + 66, { size: 38, fill: ['#fff7d6', '#ffb02e'], stroke: '#5a1e00' }, { delay: 0.2, hold: 1.2 });
  });
}

function themeTransition(prev) {
  const nowT = themeNow();
  if (!prev || prev === nowT) return;
  applyBgTheme(prev);
  rebuildPanel(true);
  const ring = sprite(FX.ring, boardX + bw / 2, boardY + bw / 2); ring.blendMode = 'add'; ring.scale.set(0.1); ring.tint = themeHex(nowT, 0);
  gsap.to(ring.scale, { x: (bw * 1.7) / 256, y: (bw * 1.7) / 256, duration: 0.8, ease: 'expo.inOut' });
  gsap.to(ring, { alpha: 0, duration: 0.8, ease: 'power2.in', onComplete: () => ring.destroy() });
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (!G || !G.board[r][c]) continue;
    cellTheme[r][c] = prev;
    const d = (Math.hypot(r - 4, c - 4) / 5.7) * 0.6;
    gsap.delayedCall(d, () => { cellTheme[r][c] = null; const q = cellSq[r][c]; gsap.killTweensOf(q); gsap.fromTo(q, { x: 1.25, y: 1.25 }, { x: 1, y: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' }); });
  }
  slots.forEach((s) => { if (s.cont) gsap.fromTo(s.cont.scale, { x: TRAY_K * 1.25, y: TRAY_K * 1.25 }, { x: TRAY_K, y: TRAY_K, duration: 0.6, delay: 0.4, ease: 'elastic.out(1,0.5)' }); });
  const nt = nowT;
  setTimeout(() => popText(`New look: ${nt.name}`, boardX + bw / 2, boardY + bw * 0.62, { size: 30, fill: ['#ffffff', '#d9ceff'], stroke: '#2a1660' }, { hold: 1.1, wobble: false }), 900);
  sfx.theme();
}

function switchTheme() {
  const prev = THEMES[G.themeIndex];
  G.themeIndex = (G.themeIndex + 1) % THEMES.length;
  prevTheme = prev; unlockTheme(THEMES[G.themeIndex].id);
  setTimeout(() => themeTransition(prev), 700);
  hud();
}
function maybeMilestone() {
  if (!autoTheme) return;
  const at = themeAtScore(G.score);
  if (at.index > G.themeIndex) {
    const prev = THEMES[G.themeIndex];
    G.themeIndex = at.index; prevTheme = prev; unlockTheme(THEMES[at.index].id);
    themeTransition(prev); hud();
  }
}

// ---------- game flow ----------
function commitMove(slot, r, c) {
  const p = G && G.tray[slot]; if (!p || G.over) return false;
  const res = E.resolveMove(G.board, p.cells, r, c, p.color, G.combo);
  if (!res) return false;
  const placed = E.applyPlace(G.board, p.cells, r, c, p.color);
  G.board = res.board; G.combo = res.combo;
  const gained = res.score.total; G.score += gained;
  G.piecesPlaced = (G.piecesPlaced || 0) + 1;
  const prevBest = save.best;
  if (G.score > save.best) { save.best = G.score; persist(); }
  if (!beatBestThisGame && prevBest > 0 && G.score > prevBest) { beatBestThisGame = true; showLiveBest(); }
  THEMES.forEach((th) => { if (G.score >= th.at) unlockTheme(th.id); });
  G.tray[slot] = null;
  if (G.tray.every((x) => !x)) {
    G.traysDealt = (G.traysDealt || 1) + 1;
    G.tray = E.fillTray(G.board, Math.random, [null, null, null], { traysDealt: G.traysDealt, score: G.score, piecesPlaced: G.piecesPlaced });
  }
  fxPlace(p, r, c, res.board);
  sfx.place(); haptics.place();
  if (res.lines.n) {
    const ctr = fxClear(res, placed, r, c, p);
    sfx.clear(res.lines.n, res.combo);
    if (res.combo >= 2) { sfx.combo(res.combo); haptics.combo(res.combo); } else haptics.clear();
    flyScore(gained, ctr.x, ctr.y, res.lines.n >= 2 || res.boardClear);
  } else rollScore();
  if (res.boardClear) {
    G.clears = (G.clears || 0) + 1;
    fxBoardClear(res.score.bonus || gained);
    if (autoTheme) switchTheme(); else unlockTheme(THEMES[(G.themeIndex + 1) % THEMES.length].id);
  } else maybeMilestone();
  if (!E.anyTrayFits(G.board, G.tray)) setTimeout(() => { if (G && !G.over && !E.anyTrayFits(G.board, G.tray)) endGame(); }, 900);
  hud(); return true;
}

function resetBoardFx() {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { cellTheme[r][c] = null; cellTint[r][c] = 0xffffff; const q = cellSq[r][c]; gsap.killTweensOf(q); q.x = q.y = 1; }
}

function startGame() {
  const wasMenu = inMenu;
  G = E.newGame(); G.best = save.best; G.themeIndex = 0;
  if (!autoTheme && save.themePref !== 'auto') G.themeIndex = Math.max(0, THEMES.findIndex((th) => th.id === save.themePref));
  resetBoardFx();
  beatBestThisGame = false;
  const lb = $('#liveBest'); if (lb) { gsap.killTweensOf(lb); lb.hidden = true; }
  gsap.killTweensOf(disp);
  disp.v = 0; $('#score').textContent = '0'; $('#score').classList.remove('flash');
  slots.forEach((s) => { s.piece = null; s.fly = false; });
  hideModal($('#mOver'));
  if (wasMenu) hideMenu();
  prevTheme = null; bgPrev = null; rebuildPanel(); applyBgTheme(); seedBokeh();
  gsap.killTweensOf(world); gsap.to(world, { alpha: 1, duration: 0.35, ease: 'power2.out' });
  boardCont.y = boardY - 40; boardCont.alpha = 0;
  gsap.to(boardCont, { y: boardY, alpha: 1, duration: 0.6, ease: 'back.out(1.6)' });
  hud();
}

function endGame() {
  if (!G || G.over) return;
  G.over = true; sfx.over(); haptics.over();
  const isBest = G.score > 0 && G.score >= save.best;
  if (G.score > 0) {
    save.scores = [{ score: G.score, at: Date.now() }, ...save.scores].sort((a, b) => b.score - a.score).slice(0, 10);
    if (G.score > save.best) save.best = G.score;
    persist();
  }
  let i = 0;
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (G.board[r][c]) { const rr = r, cc = c; gsap.delayedCall(i++ * 0.008, () => { cellTint[rr][cc] = 0x5d5d72; const q = cellSq[rr][cc]; gsap.fromTo(q, { x: 0.86, y: 0.86 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(2)' }); }); }
  $('#ovBest').textContent = `Best ${save.best.toLocaleString('en-US')}`;
  $('#ovList').innerHTML = save.scores.slice(0, 5).map((s, k) => `<div><span>${k + 1}. ${s.score.toLocaleString('en-US')}</span><span>${new Date(s.at).toLocaleDateString()}</span></div>`).join('') || '<div>No scores yet</div>';
  $('#ovNew').hidden = true;
  const final = G.score;
  setTimeout(() => {
    showModal($('#mOver'));
    const el = $('#ovScore'), o = { v: 0 }; let lastTick = 0, ticks = 0;
    el.textContent = '0';
    gsap.to(o, { v: final, duration: Math.min(1.2, 0.35 + final / 80000), delay: 0.25, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString('en-US'); const n = performance.now(); if (n - lastTick > 55) { lastTick = n; sfx.tick(ticks++); } }, onComplete: () => { gsap.fromTo(el, { scale: 1.3 }, { scale: 1, duration: 0.5, ease: 'elastic.out(1,0.4)' }); if (isBest) { const nb = $('#ovNew'); nb.hidden = false; gsap.fromTo(nb, { scale: 0, rotation: -12 }, { scale: 1, rotation: -4, duration: 0.7, ease: 'elastic.out(1,0.45)' }); sfx.best(); } } });
  }, 850);
}

function showModal(el) {
  el.classList.add('on'); gsap.killTweensOf(el);
  gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out' });
  gsap.fromTo(el.querySelector('.sheet'), { y: 70, scale: 0.86, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: 'back.out(1.5)' });
}
function hideModal(el) {
  if (!el.classList.contains('on')) return;
  gsap.to(el.querySelector('.sheet'), { y: 40, scale: 0.94, opacity: 0, duration: 0.2, ease: 'power2.in' });
  gsap.to(el, { opacity: 0, duration: 0.22, ease: 'power1.in', onComplete: () => { el.classList.remove('on'); el.style.opacity = ''; } });
}
function showMenu() {
  inMenu = true; const m = $('#menu'); m.classList.add('on'); m.style.pointerEvents = '';
  gsap.killTweensOf(m); gsap.set(m, { opacity: 1, scale: 1 });
  gsap.from(m.children, { y: 30, opacity: 0, duration: 0.55, stagger: 0.06, ease: 'back.out(1.7)' });
  if (world) gsap.to(world, { alpha: 0, duration: 0.3, ease: 'power1.out' });
  $('#mBest').textContent = `Best ${save.best.toLocaleString('en-US')}`;
  document.body.classList.add('menu');
}
function hideMenu() {
  inMenu = false; const m = $('#menu'); m.style.pointerEvents = 'none'; document.body.classList.remove('menu');
  gsap.to(m, { opacity: 0, scale: 1.08, duration: 0.35, ease: 'power2.in', onComplete: () => { m.classList.remove('on'); gsap.set(m, { opacity: 1, scale: 1 }); m.style.pointerEvents = ''; } });
}

function drawMenuArt() {
  const cv = $('#menuArt'); if (!cv) return; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  const t = themeNow(), s = 66;
  const L = [[1, 0, 1], [2, 0, 2], [2, 1, 3], [3, 1, 4], [4, 1, 5], [4, 0, 6], [5, 0, 1], [6, 1, 2], [0, 1, 3]];
  const ox = (cv.width - 7 * s) / 2, oy = (cv.height - 2 * s) / 2;
  L.forEach(([x, y, ci]) => c.drawImage(blockCanvas(t, ci, 128), ox + x * s - s * 0.125, oy + y * s - s * 0.125, s * 1.25, s * 1.25));
}

// ---------- input ----------
function trayHit(px, py) {
  if (py < trayY - 10 || py > trayY + trayH + 10) return -1;
  for (let i = 0; i < 3; i++) if (Math.abs(px - slotX(i)) < (bw / 3) * 0.5) return i;
  return -1;
}
function updateGhost() {
  if (!drag) return;
  const { w, h } = pieceDims(drag.p.cells);
  const gc = Math.round((drag.tx - boardX - pad) / cell - w / 2);
  const gr = Math.round((drag.ty - boardY - pad) / cell - h / 2);
  drag.gr = gr; drag.gc = gc; drag.valid = E.canPlace(G.board, drag.p.cells, gr, gc);
  if (gr < -h || gc < -w || gr > SIZE || gc > SIZE) drag.gr = null;
}
function onDown(e) {
  if (!G || G.over || inMenu || drag || document.querySelector('.modal.on')) return;
  const slot = trayHit(e.clientX, e.clientY); if (slot < 0 || !G.tray[slot] || slots[slot].fly) return;
  const p = G.tray[slot]; if (!E.canFit(G.board, p.cells)) { haptics.invalid(); gsap.fromTo(slots[slot].cont, { x: slotX(slot) - 6 }, { x: slotX(slot), duration: 0.4, ease: 'elastic.out(1.2,0.3)' }); return; }
  if (e.cancelable) e.preventDefault();
  unlock();
  const lift = e.pointerType === 'touch' ? 110 : 0;
  const tex = themeTex(themeNow());
  const cont = new Container(), shadow = new Container();
  buildPiece(cont, p, cell, tex); buildPiece(shadow, p, cell, tex);
  shadow.children.forEach((s) => { s.tint = 0x000000; }); shadow.alpha = 0.28;
  cont.position.set(slotX(slot), slotY()); cont.scale.set(TRAY_K); shadow.scale.set(TRAY_K);
  dragLayer.addChild(cont); dragShadowLayer.addChild(shadow);
  gsap.to(cont.scale, { x: 1, y: 1, duration: 0.3, ease: 'back.out(2.4)' });
  drag = { slot, p, cont, shadow, tx: e.clientX, ty: e.clientY - lift, lift, gr: null, gc: null, valid: false };
  updateGhost();
  sfx.pickup(); haptics.pickup();
}
function onMove(e) {
  if (!drag) return; if (e.cancelable) e.preventDefault();
  drag.tx = e.clientX; drag.ty = e.clientY - drag.lift;
  updateGhost();
}
function onUp() {
  if (!drag) return;
  const d = drag; drag = null; preview = null;
  if (d.valid && d.gr != null && commitMove(d.slot, d.gr, d.gc)) { d.cont.destroy({ children: true }); d.shadow.destroy({ children: true }); return; }
  // fly back along an arc
  const sl = slots[d.slot]; sl.fly = true;
  const x0 = d.cont.x, y0 = d.cont.y, x1 = slotX(d.slot), y1 = slotY();
  const cxp = (x0 + x1) / 2, cyp = Math.min(y0, y1) - 90;
  const o = { t: 0 };
  d.shadow.destroy({ children: true });
  sfx.invalid(); haptics.invalid();
  gsap.to(o, { t: 1, duration: 0.42, ease: 'power2.inOut', onUpdate: () => { const t = o.t, u = 1 - t; d.cont.x = u * u * x0 + 2 * u * t * cxp + t * t * x1; d.cont.y = u * u * y0 + 2 * u * t * cyp + t * t * y1; d.cont.rotation *= 0.85; }, onComplete: () => { d.cont.destroy({ children: true }); sl.fly = false; if (sl.cont) gsap.fromTo(sl.cont.scale, { x: TRAY_K * 0.85, y: TRAY_K * 1.15 }, { x: TRAY_K, y: TRAY_K, duration: 0.5, ease: 'elastic.out(1.2,0.4)' }); } });
  gsap.to(d.cont.scale, { x: TRAY_K, y: TRAY_K, duration: 0.42, ease: 'power2.inOut' });
}
addEventListener('pointerdown', onDown, { passive: false });
addEventListener('pointermove', onMove, { passive: false });
addEventListener('pointerup', onUp);
addEventListener('pointercancel', onUp);
addEventListener('resize', () => { applyLayout(); hud(); });

// ---------- buttons ----------
const tap = () => { unlock(); sfx.click(); haptics.tap(); };
document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('button'); if (b) gsap.fromTo(b, { scale: 0.88 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1.2,0.4)' }); });
$('#bPlay').onclick = () => { tap(); startGame(); };
$('#bMenu').onclick = () => { tap(); showMenu(); };
$('#ovRetry').onclick = () => { tap(); startGame(); };
$('#ovMenu').onclick = () => { tap(); hideModal($('#mOver')); showMenu(); };
$('#bThemes').onclick = $('#bPal').onclick = () => { tap(); openGal(); };
$('#galClose').onclick = () => { tap(); hideModal($('#mGal')); };
$('#galAuto').onclick = () => { autoTheme = true; save.themePref = 'auto'; persist(); tap(); const prev = themeNow(); if (G) G.themeIndex = themeAtScore(G.score).index; themeTransition(prev); openGal(true); hud(); };
$('#bSet').onclick = $('#bSet2').onclick = () => { tap(); syncToggles(); showModal($('#mSet')); };
$('#setClose').onclick = () => { tap(); hideModal($('#mSet')); };
function syncToggles() { $('#tSound').classList.toggle('on', !isMuted()); $('#tMusic').classList.toggle('on', isMusic()); $('#tHaptics').classList.toggle('on', haptics.on); }
$('#tSound').onclick = () => { setMuted(!isMuted()); unlock(); syncToggles(); sfx.click(); };
$('#tMusic').onclick = () => { unlock(); setMusic(!isMusic()); syncToggles(); sfx.click(); };
$('#tHaptics').onclick = () => { haptics.set(!haptics.on); syncToggles(); haptics.tap(); sfx.click(); };

const galPrevCache = new Map();
function openGal(refresh) {
  const gal = $('#gal'); gal.innerHTML = '';
  THEMES.forEach((th) => {
    const open = save.unlocked.includes(th.id);
    const el = document.createElement('button');
    el.className = 'tcard' + (open ? '' : ' lock') + ((themeNow().id === th.id) ? ' on' : '');
    el.innerHTML = `<canvas width="168" height="72"></canvas><div class="tn">${th.name}</div>${open ? '' : `<span class="lk">🔒</span><div class="need">${th.at.toLocaleString('en-US')}</div>`}`;
    const c = el.querySelector('canvas').getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, 72); bg.addColorStop(0, th.board[1]); bg.addColorStop(1, th.board[0]); c.fillStyle = bg; c.fillRect(0, 0, 168, 72);
    let prevs = galPrevCache.get(th.id); if (!prevs) { prevs = [1, 2, 3, 4, 5, 6].map((ci) => blockCanvas(th, ci, 64)); galPrevCache.set(th.id, prevs); }
    prevs.forEach((cv, i) => c.drawImage(cv, 4 + (i % 3) * 54, 2 + Math.floor(i / 3) * 34, 40, 40));
    if (open) el.onclick = () => { const prev = themeNow(); autoTheme = false; save.themePref = th.id; persist(); if (G) G.themeIndex = THEMES.indexOf(th); tap(); themeTransition(prev); hud(); openGal(true); };
    gal.appendChild(el);
  });
  if (!refresh || !$('#mGal').classList.contains('on')) showModal($('#mGal'));
}

// ---------- start ----------
hud();
document.addEventListener('pointerdown', () => unlock(), { once: true });
boot().then(() => {
  drawMenuArt(); seedBokeh(); showMenu(); hud();
}).catch((err) => {
  const e = $('#err'); e.hidden = false; e.textContent = 'Graphics could not start on this device (WebGL needed). ' + (err && err.message ? err.message : '');
  console.warn(err);
});

window.__blast = {
  SIZE, themes: THEME_COUNT,
  state: () => G && ({ score: G.score, combo: G.combo, over: G.over, theme: themeNow().id, themeIndex: G.themeIndex, tray: G.tray.map((p) => p && p.name), filled: E.countFilled(G.board), boardClearReady: false }),
  board: () => G && G.board,
  start: () => startGame(),
  setBoard: (b) => { G.board = b; resetBoardFx(); },
  setTray: (arr) => { G.tray = arr; },
  setScore: (n) => { G.score = n; disp.v = n; $('#score').textContent = n.toLocaleString('en-US'); THEMES.forEach((t) => { if (n >= t.at) unlockTheme(t.id); }); maybeMilestone(); hud(); },
  setBest: (n) => { save.best = n; beatBestThisGame = false; persist(); hud(); },
  setStage: (st) => { if (!G) return; if (st.traysDealt != null) G.traysDealt = st.traysDealt; if (st.score != null) G.score = st.score; if (st.piecesPlaced != null) G.piecesPlaced = st.piecesPlaced; },
  refill: () => { if (!G) return; G.tray = E.fillTray(G.board, Math.random, [null, null, null], { traysDealt: G.traysDealt || 1, score: G.score, piecesPlaced: G.piecesPlaced || 0 }); },
  setAuto: (v) => { autoTheme = v; save.themePref = v ? 'auto' : save.themePref; },
  cellPoint: (r, c) => ({ x: cx(c), y: cy(r) }),
  trayPoint: (i) => ({ x: slotX(i), y: slotY() }),
  place: (slot, r, c) => commitMove(slot, r, c),
  endGame,
  openGal,
  save: () => save,
  fps: () => { const a = frameTimes.slice(-120); const avg = a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); return { avgMs: +avg.toFixed(2), fps: +(1000 / avg).toFixed(1), worstMs: +Math.max(...a).toFixed(1), n: a.length }; },
  ready: () => !!app,
  work: () => { const a = workMs.slice(-120); return +(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(2); },
};
