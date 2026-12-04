// audio.js — small WebAudio instruments: scan hum, discovery chime, tow bell.
// No audio files; every sound is synthesized, and nothing plays until the
// player first touches a key or the mouse (browser autoplay rules).

let ctx = null;
let scanOsc = null;
let scanGain = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  } catch (err) {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, when) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol || 0.08, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export function blipLaunch() {
  tone(220, 0.18, 'triangle', 0.1, 0);
  tone(330, 0.22, 'triangle', 0.1, 0.09);
  tone(440, 0.3, 'triangle', 0.09, 0.18);
}

export function blipDiscovery() {
  tone(523, 0.25, 'sine', 0.1, 0);
  tone(659, 0.25, 'sine', 0.1, 0.1);
  tone(784, 0.4, 'sine', 0.11, 0.2);
  tone(1046, 0.55, 'sine', 0.08, 0.3);
}

export function blipWarn() {
  tone(160, 0.2, 'square', 0.05, 0);
  tone(160, 0.2, 'square', 0.05, 0.28);
}

export function blipTow() {
  tone(392, 0.2, 'sine', 0.09, 0);
  tone(392, 0.2, 'sine', 0.09, 0.22);
  tone(587, 0.35, 'sine', 0.09, 0.44);
}

export function setScanHum(on) {
  try {
    if (!ctx) return;
    if (on && !scanOsc) {
      scanOsc = ctx.createOscillator();
      scanGain = ctx.createGain();
      scanOsc.type = 'sawtooth';
      scanOsc.frequency.value = 64;
      scanGain.gain.value = 0.015;
      scanOsc.connect(scanGain); scanGain.connect(ctx.destination);
      scanOsc.start();
    } else if (!on && scanOsc) {
      scanOsc.stop();
      scanOsc = null; scanGain = null;
    }
  } catch (err) {
    scanOsc = null; scanGain = null;
  }
}
