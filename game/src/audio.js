// Synthesized WebAudio sound effects — no audio files, no network.
// Starts lazily after the first user gesture; silent in shot mode.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
}
export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noiseBurst(0.12, 0.06); tone(520, 0.1, 'triangle', 0.05, 880); },
  hit() { noiseBurst(0.16, 0.14); tone(140, 0.18, 'sine', 0.16, 60); },
  block() { tone(300, 0.14, 'square', 0.05, 210); noiseBurst(0.08, 0.05); },
  burn() { noiseBurst(0.3, 0.08); tone(220, 0.3, 'sawtooth', 0.04, 90); },
  coin() { tone(1180, 0.09, 'square', 0.05); tone(1560, 0.14, 'square', 0.05, null, 0.07); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.1); },
  power() { tone(392, 0.2, 'triangle', 0.09); tone(587, 0.28, 'triangle', 0.09, null, 0.09); },
  death() { tone(330, 0.5, 'sawtooth', 0.07, 55); noiseBurst(0.4, 0.08); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)); },
  click() { tone(700, 0.05, 'triangle', 0.04); },
  turn() { tone(440, 0.1, 'triangle', 0.06, 660); },
};
