// Synthesized WebAudio: pelog-tuned gongs, card swishes, thuds. No assets.
const TONE_FREQ = { 1: 261.6, 2: 293.7, 3: 329.6, 5: 392.0, 6: 440.0 };
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function partial(freq, gain, decay, type = 'sine') {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + decay);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + decay + 0.05);
}

export function playTone(tone, resonance = 1) {
  const base = TONE_FREQ[tone] || 261.6;
  partial(base, 0.16, 1.1);
  partial(base * 2.02, 0.07, 0.7);
  partial(base * 2.94, 0.04, 0.45);
  if (resonance >= 3) partial(base / 2, 0.12, 1.6); // the big gong wakes up
}

export function playGong(stacks = 1) {
  const base = 130.8;
  partial(base, 0.28, 2.6);
  partial(base * 1.5, 0.16, 2.0);
  partial(base * 2.76, 0.1, 1.4);
  partial(base * (1 + Math.min(stacks, 8) * 0.06), 0.08, 1.8, 'triangle');
}

export function playThud() { partial(82, 0.22, 0.28, 'triangle'); }
export function playCoin() { partial(1318, 0.08, 0.35); partial(1760, 0.06, 0.5); }
export function playSwish() {
  const ac = ensure();
  if (!ac || muted) return;
  const len = ac.sampleRate * 0.12;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1400;
  const g = ac.createGain();
  g.gain.value = 0.12;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}
