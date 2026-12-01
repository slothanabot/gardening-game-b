// Tiny WebAudio synth for game sounds: no audio files, nothing fetched.
// Everything is an oscillator or filtered noise, made on first user gesture.
let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export function playClick() {
  tone(620, 0.06, 'triangle', 0.12);
}
export function playPlant() {
  tone(300, 0.09, 'sine', 0.15);
  tone(420, 0.1, 'sine', 0.12, 0.07);
}
export function playWater() {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * 0.25);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.25;
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  src.connect(filter).connect(ac.destination);
  src.start(t);
  tone(520, 0.12, 'sine', 0.08, 0.05);
}
export function playHarvest() {
  tone(520, 0.08, 'triangle', 0.14);
  tone(780, 0.12, 'triangle', 0.14, 0.08);
}
export function playCoin() {
  tone(880, 0.09, 'square', 0.08);
  tone(1320, 0.16, 'square', 0.08, 0.08);
}
export function playDay() {
  tone(392, 0.12, 'sine', 0.12);
  tone(523, 0.12, 'sine', 0.12, 0.1);
  tone(659, 0.18, 'sine', 0.12, 0.2);
}
export function playError() {
  tone(180, 0.14, 'sawtooth', 0.08);
}
