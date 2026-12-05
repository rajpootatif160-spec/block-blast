let ac = null, master = null, sfxBus = null, musicBus = null;
let muted = localStorage.getItem('blast-muted') === '1';
let musicOn = localStorage.getItem('bb-music') !== '0';
const bufs = {};
export const isMuted = () => muted;
export const setMuted = (m) => { muted = m; localStorage.setItem('blast-muted', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.9; };
export const isMusic = () => musicOn;
export const setMusic = (m) => { musicOn = m; localStorage.setItem('bb-music', m ? '1' : '0'); if (musicBus) musicBus.gain.setTargetAtTime(m ? 0.05 : 0, ac.currentTime, 0.3); if (m) startMusic(); };
const FILES = ['click', 'coin', 'break', 'jump', 'land', 'match', 'swap', 'place-a', 'place-b', 'place-c', 'place-d', 'remove-a', 'remove-c', 'tland'];
const ctx = () => {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = musicOn ? 0.05 : 0; musicBus.connect(master);
    FILES.forEach(async (n) => { try { const r = await fetch(`./sfx/${n}.ogg`); bufs[n] = await ac.decodeAudioData(await r.arrayBuffer()); } catch { } });
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
  return ac;
};
export const unlock = () => { ctx(); if (musicOn) startMusic(); };
function play(name, { vol = 1, rate = 1, at = 0 } = {}) {
  const a = ctx(); if (!a || muted || !bufs[name]) return false;
  const s = a.createBufferSource(); s.buffer = bufs[name]; s.playbackRate.value = rate;
  const g = a.createGain(); g.gain.value = vol; s.connect(g).connect(sfxBus); s.start(a.currentTime + at); return true;
}
function tone(f, t0, dur, type = 'sine', vol = 0.12, f2, bus) {
  const a = ctx(); if (!a || (muted && !bus)) return; const o = a.createOscillator(), g = a.createGain(); const t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
const semi = (n) => Math.pow(2, n / 12);
function bell(f, t0, dur, vol = 0.1) { tone(f, t0, dur, 'sine', vol); tone(f * 2, t0, dur * 0.6, 'sine', vol * 0.3); tone(f * 3, t0, dur * 0.3, 'sine', vol * 0.08); }
export const sfx = {
  click() { play('click', { vol: 0.6, rate: 1.25 }) || tone(700, 0, 0.05, 'sine', 0.07); },
  pickup() { play('click', { vol: 0.45, rate: 1.6 }); tone(520, 0, 0.07, 'sine', 0.05, 780); },
  place() { const v = ['place-a', 'place-b', 'place-c', 'place-d'][Math.floor(Math.random() * 4)]; play(v, { vol: 0.8, rate: 0.95 + Math.random() * 0.12 }) || play('land'); tone(180, 0, 0.09, 'sine', 0.09, 90); },
  invalid() { play('tland', { vol: 0.5, rate: 0.8 }); tone(220, 0, 0.12, 'triangle', 0.05, 160); },
  clear(lines = 1, combo = 1) {
    const up = Math.min(12, (combo - 1) * 2 + (lines - 1));
    play('match', { vol: 0.85, rate: semi(up) }); play('coin', { vol: 0.45, at: 0.05, rate: semi(up) });
    [0, 4, 7, 12].slice(0, 2 + Math.min(2, lines)).forEach((n, i) => bell(523 * semi(n + up), i * 0.055, 0.45, 0.075));
    tone(90, 0, 0.25, 'sine', 0.12, 45);
  },
  word(tier) { [0, 4, 7, 11, 14].slice(0, tier + 1).forEach((n, i) => bell(659 * semi(n), 0.12 + i * 0.05, 0.4, 0.05)); },
  combo(n = 2) { const up = Math.min(12, n * 2); play('coin', { vol: 0.8, rate: semi(up) }); [0, 4, 7, 12].forEach((s, i) => bell(784 * semi(s + up - 4), 0.08 + i * 0.06, 0.45, 0.07)); },
  fly() { tone(900, 0, 0.12, 'sine', 0.04, 1600); },
  tick(i = 0) { tone(880 * semi(Math.min(i, 24) / 2), 0, 0.05, 'triangle', 0.035); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.4, 'triangle', 0.1)); play('break', { vol: 0.5, rate: 0.7 }); },
  theme() { play('swap', { vol: 0.7 }); [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * 0.08, 0.5, 0.07)); },
  perfect() { play('match', { vol: 0.9 }); play('coin', { vol: 0.7, at: 0.08 }); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, 0.05 + i * 0.075, 0.6, 0.1)); tone(70, 0, 0.6, 'sine', 0.18, 40); },
  best() { [784, 988, 1175, 1568].forEach((f, i) => bell(f, i * 0.09, 0.5, 0.08)); },
};

// Gentle synthesized (CC0 by construction) ambient loop: soft pad + pentatonic plucks.
let musicTimer = 0, nextT = 0, step = 0;
const CHORDS = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
const PENTA = [523.3, 587.3, 659.3, 784, 880, 1046.5];
function startMusic() {
  const a = ctx(); if (!a || musicTimer) return;
  nextT = a.currentTime + 0.1;
  musicTimer = setInterval(() => {
    if (!musicOn) return;
    while (nextT < a.currentTime + 0.4) {
      const beat = 60 / 84 / 2;
      const bar = Math.floor(step / 16) % 4;
      if (step % 16 === 0) CHORDS[bar].forEach((f) => { padNote(f, nextT, beat * 16); });
      if (step % 2 === 0 && Math.random() < 0.55) pluck(PENTA[Math.floor(Math.random() * PENTA.length)], nextT);
      nextT += beat; step++;
    }
  }, 120);
}
function padNote(f, t, dur) {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f / 2; o2.frequency.value = f * 1.003;
  lp.type = 'lowpass'; lp.frequency.value = 900;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(lp); o2.connect(lp); lp.connect(g).connect(musicBus); o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
}
function pluck(f, t) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sine'; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g).connect(musicBus); o.start(t); o.stop(t + 1);
}
