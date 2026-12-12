// Synthesised sound: soft garden pad plus small chimes, all WebAudio, no files.
// Starts on the first user gesture; the mute button silences everything.
let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startPad();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, at, dur, type = 'sine', gain = 0.16, slideTo = null) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(gain, at + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(env); env.connect(master);
  osc.start(at); osc.stop(at + dur + 0.05);
}

function startPad() {
  // Two slow detuned triangles under a gentle filter: night air in the garden.
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 520;
  const padGain = ctx.createGain(); padGain.gain.value = 0.045;
  filter.connect(padGain); padGain.connect(master);
  for (const freq of [196, 294, 392]) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = freq;
    osc.detune.value = (freq % 7) - 3;
    osc.connect(filter); osc.start();
  }
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07; lfoGain.gain.value = 160;
  lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
}

export function playEvent(name) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  if (name === 'ember') { tone(1318, t, 0.22, 'sine', 0.14); tone(1975, t + 0.06, 0.3, 'sine', 0.1); }
  else if (name === 'key') { tone(880, t, 0.16, 'triangle', 0.18); tone(1174, t + 0.09, 0.24, 'triangle', 0.18); tone(1568, t + 0.18, 0.34, 'sine', 0.14); }
  else if (name === 'gate') { tone(196, t, 0.4, 'square', 0.05, 147); tone(1046, t + 0.16, 0.3, 'sine', 0.12); }
  else if (name === 'locked') { tone(220, t, 0.14, 'square', 0.06); tone(208, t + 0.12, 0.18, 'square', 0.06); }
  else if (name === 'oil') { tone(659, t, 0.25, 'sine', 0.12, 988); }
  else if (name === 'caught') { tone(392, t, 0.35, 'sawtooth', 0.1, 131); }
  else if (name === 'bump') { tone(98, t, 0.07, 'sine', 0.05); }
  else if (name === 'chalk') { tone(1568, t, 0.08, 'sine', 0.05); }
  else if (name === 'win') {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * 0.13, 0.5, 'triangle', 0.16));
  } else if (name === 'level') {
    [392, 523, 659].forEach((f, i) => tone(f, t + i * 0.11, 0.4, 'triangle', 0.15));
  }
}
