// Haptics: Android via navigator.vibrate patterns; iOS 17.4+ Safari via the
// hidden <input type="checkbox" switch> trick (best effort, needs a user gesture).
let on = localStorage.getItem('bb-haptics') !== '0';
const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator;
let label = null;
function iosTick() {
  try {
    if (!label) {
      label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
      label.appendChild(i); document.body.appendChild(label);
    }
    label.click();
  } catch { }
}
function fire(pattern, ticks = 1) {
  if (!on) return;
  if (canVibrate) { try { navigator.vibrate(pattern); } catch { } return; }
  iosTick();
  for (let k = 1; k < ticks; k++) setTimeout(iosTick, k * 70);
}
export const haptics = {
  get on() { return on; },
  set(v) { on = !!v; localStorage.setItem('bb-haptics', on ? '1' : '0'); },
  tap: () => fire(6),
  pickup: () => fire(8),
  place: () => fire(15),
  invalid: () => fire([10, 40, 10], 2),
  clear: () => fire([20, 30, 40], 2),
  combo: (n) => fire([25, 30, 35, 30, 45 + n * 10], 3),
  boardClear: () => fire([40, 40, 40, 40, 80, 60, 140], 4),
  over: () => fire(450, 1),
};
