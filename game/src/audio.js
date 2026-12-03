// Synthesised sound, no audio files: a WebAudio engine hum that follows the
// car's speed, plus beeps for the start lights and a little fanfare at the flag.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch {
    ctx = null;
  }
}

export function setMuted(m) {
  muted = m;
  if (engineGain && ctx) engineGain.gain.value = m ? 0 : 0.05;
}

export function isMuted() { return muted; }

export function updateEngine(speed, racing) {
  if (!ctx || !engineOsc || !engineGain) return;
  const target = muted || !racing ? 0 : 0.04 + Math.min(0.05, Math.abs(speed) / 560 * 0.05);
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
  engineOsc.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.35, ctx.currentTime, 0.08);
}

export function beep(freq, seconds, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export function countdownBeeps(step) {
  if (step === 0) { beep(880, 0.5); return; }
  beep(440, 0.18);
}

export function finishFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.35, i * 0.14));
}
