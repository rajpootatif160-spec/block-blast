let ac = null, master = null, muted = localStorage.getItem('blast-muted') === '1';
const bufs = {};
export const isMuted = () => muted;
export const setMuted = (m) => { muted = m; localStorage.setItem('blast-muted', m ? '1' : '0'); };
const FILES = ['click', 'coin', 'break', 'jump', 'land', 'match', 'swap', 'place-a', 'place-b', 'place-c', 'remove-a', 'remove-c'];
const ctx = () => {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    Promise.all(FILES.map(async (n) => { try { const r = await fetch(`./sfx/${n}.ogg`); bufs[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch { } }));
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
  return ac;
};
export const unlock = () => ctx();
function play(name, { vol = 1, rate = 1, at = 0 } = {}) {
  const a = ctx(); if (!a || muted || !bufs[name]) return false;
  const s = a.createBufferSource(); s.buffer = bufs[name]; s.playbackRate.value = rate;
  const g = a.createGain(); g.gain.value = vol; s.connect(g).connect(master); s.start(a.currentTime + at); return true;
}
function tone(f, t0, dur, type = 'sine', vol = 0.12, f2) {
  const a = ctx(); if (!a || muted) return; const o = a.createOscillator(), g = a.createGain(); const t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.03);
}
function bell(f, t0, dur, vol = 0.1) { tone(f, t0, dur, 'sine', vol); tone(f * 2, t0, dur * 0.6, 'sine', vol * 0.35); }
export const sfx = {
  click() { play('click', { vol: 0.7, rate: 1.2 }) || tone(660, 0, 0.05, 'sine', 0.08); },
  place() { play('place-a', { vol: 0.7, rate: 1.1 }) || play('land', { vol: 0.6 }); tone(420, 0, 0.08, 'triangle', 0.06, 600); },
  clear() { play('match', { vol: 0.8 }); play('coin', { vol: 0.5, at: 0.05 }); [523, 659, 784].forEach((f, i) => bell(f, i * 0.06, 0.35, 0.08)); },
  combo(n = 2) { play('coin', { vol: 0.8, rate: 0.9 + n * 0.1 }); [659, 784, 988, 1175].slice(0, n + 1).forEach((f, i) => bell(f, i * 0.07, 0.4, 0.09)); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.14, 0.35, 'triangle', 0.1)); play('break', { vol: 0.5, rate: 0.7 }); },
  theme() { play('swap', { vol: 0.7 }); [784, 988, 1175].forEach((f, i) => bell(f, i * 0.08, 0.45, 0.08)); },
  perfect() { play('match', { vol: 0.9 }); play('coin', { vol: 0.7, at: 0.08 }); [523, 659, 784, 1047, 1319].forEach((f, i) => bell(f, 0.05 + i * 0.08, 0.55, 0.11)); },
};
