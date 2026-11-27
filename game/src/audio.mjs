// audio.mjs — WebAudio synth: gobbles, chimes, stings. One job: sound.
// No audio files: every sound is synthesized. Muted until the first gesture
// creates the AudioContext (browsers block audio before interaction).
let ac = null;
let muted = false;

export function ensureAudio() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; }
  }
  if (ac && ac.state === 'suspended') ac.resume();
  return ac;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, when) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + (when || 0);
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, gain, freq) {
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = freq || 1200;
  const g = ac.createGain();
  g.gain.value = gain || 0.15;
  src.connect(f); f.connect(g); g.connect(ac.destination);
  src.start();
}

export const sfx = {
  gobble() { tone(420, 0.09, 'square', 0.08); tone(520, 0.09, 'square', 0.08, 0.09); tone(380, 0.14, 'square', 0.08, 0.18); },
  jump() { tone(300, 0.12, 'sine', 0.07); tone(520, 0.1, 'sine', 0.05, 0.05); },
  dash() { noiseBurst(0.16, 0.12, 2400); },
  corn() { tone(880, 0.08, 'triangle', 0.1); },
  key() { tone(660, 0.12, 'triangle', 0.12); tone(990, 0.2, 'triangle', 0.12, 0.1); },
  hit() { noiseBurst(0.2, 0.2, 700); tone(140, 0.25, 'sawtooth', 0.14); },
  caught() { tone(220, 0.3, 'sawtooth', 0.14); tone(165, 0.3, 'sawtooth', 0.14, 0.25); tone(110, 0.5, 'sawtooth', 0.14, 0.5); },
  escaped() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.13)); },
  stageClear() { [392, 523, 659].forEach((f, i) => tone(f, 0.16, 'triangle', 0.11, i * 0.1)); },
  suspicious() { tone(700, 0.1, 'square', 0.06); tone(700, 0.1, 'square', 0.06, 0.14); },
  chase() { tone(880, 0.08, 'square', 0.09); tone(1100, 0.08, 'square', 0.09, 0.09); },
};
