// audio.js — tiny synthesized kitchen sounds. No audio files, no
// network: every blip is an oscillator shaped like a timer ding,
// a whisk whoosh or a tray clatter. Starts on first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'card': tone(520, 0.09, 'triangle', 0.06, 760); break;
    case 'hit': tone(180, 0.12, 'square', 0.05, 90); tone(90, 0.16, 'sine', 0.09, 55); break;
    case 'block': tone(340, 0.1, 'triangle', 0.07, 300); break;
    case 'hurt': tone(240, 0.16, 'sawtooth', 0.05, 130); break;
    case 'coin': tone(1180, 0.08, 'sine', 0.06); tone(1560, 0.12, 'sine', 0.06, null, 0.07); break;
    case 'heal': tone(660, 0.14, 'sine', 0.06, 880); tone(880, 0.18, 'sine', 0.05, 990, 0.1); break;
    case 'death': tone(420, 0.3, 'triangle', 0.08, 70); break;
    case 'turn': tone(440, 0.07, 'triangle', 0.04, 440); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, null, i * 0.12)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.07, null, i * 0.16)); break;
    case 'click': tone(700, 0.04, 'sine', 0.03); break;
    default: break;
  }
}
