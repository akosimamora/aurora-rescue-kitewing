// Synthesised audio only — no files, no network. Engine hum follows throttle,
// a whistle follows each falling pod, chimes/splashes/thunder mark events.
let ctx = null, engine = null, engineGain = null, muted = false;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(lp); lp.connect(engineGain); engineGain.connect(ctx.destination);
    engine.start();
  } catch (e) { ctx = null; }
}
export function setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; }
export function isMuted() { return muted; }
export function engineSound(throttle, speed, flying) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(52 + throttle * 88 + speed * 0.35, t, 0.08);
  engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.1);
}
function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t);
}
export const sfx = {
  drop() { tone(880, 0.7, 'sine', 0.05, 240); },
  bullseye() { tone(880, 0.16, 'sine', 0.09); setTimeout(() => tone(1318, 0.28, 'sine', 0.09), 90); },
  good() { tone(659, 0.22, 'sine', 0.08); },
  splash() { noise(0.35, 0.10, 900); },
  pickup() { tone(1046, 0.14, 'triangle', 0.08); setTimeout(() => tone(1568, 0.2, 'triangle', 0.07), 80); },
  hit() { noise(0.3, 0.16, 500); tone(90, 0.3, 'square', 0.06, 45); },
  thunder() { noise(0.9, 0.07, 220); },
  stall() { tone(440, 0.18, 'square', 0.035); },
  land() { noise(0.6, 0.08, 700); tone(392, 0.4, 'sine', 0.07); },
  click() { tone(700, 0.06, 'triangle', 0.05); },
};
