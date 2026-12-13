// audio.js — every sound is synthesized; the bell tolls in sine and noise.
let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  step: () => tone(180, 0.05, 'sine', 0.03, 120),
  swing: () => tone(900, 0.12, 'sawtooth', 0.03, 220),
  hit: () => { tone(140, 0.16, 'square', 0.07, 70); tone(420, 0.08, 'triangle', 0.05, 200); },
  miss: () => tone(500, 0.14, 'sine', 0.04, 900),
  heal: () => { tone(523, 0.18, 'sine', 0.05); setTimeout(() => tone(784, 0.22, 'sine', 0.05), 90); },
  bell: () => { tone(196, 1.4, 'sine', 0.12); tone(294, 1.1, 'sine', 0.06); tone(98, 1.6, 'sine', 0.1); },
  tide: () => tone(90, 0.9, 'sine', 0.09, 55),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.06), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.06), i * 160)),
};
