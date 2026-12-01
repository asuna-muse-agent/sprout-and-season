// Tiny WebAudio synth sounds for Sprout & Season — no audio files, every
// sound is a few oscillators shaped in code. Created lazily on the first
// user gesture, so the game never needs an audio permission up front.

let ctx = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function audio() {
  if (muted) return null;
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** One short note: frequency slides from `from` to `to` over `seconds`. */
function blip(from, to, seconds, type = 'sine', volume = 0.12) {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sounds = {
  plant() { blip(520, 340, 0.12, 'triangle', 0.1); },
  water() {
    blip(900, 300, 0.25, 'sine', 0.08);
    setTimeout(() => blip(700, 260, 0.2, 'sine', 0.06), 90);
  },
  harvest() {
    blip(660, 660, 0.07, 'triangle', 0.1);
    setTimeout(() => blip(880, 880, 0.09, 'triangle', 0.1), 70);
  },
  coin() {
    blip(990, 990, 0.06, 'square', 0.05);
    setTimeout(() => blip(1320, 1320, 0.12, 'square', 0.05), 60);
  },
  till() { blip(180, 90, 0.12, 'sawtooth', 0.06); },
  error() { blip(220, 160, 0.15, 'square', 0.06); },
  sleep() {
    blip(392, 392, 0.15, 'sine', 0.08);
    setTimeout(() => blip(330, 330, 0.15, 'sine', 0.08), 140);
    setTimeout(() => blip(262, 262, 0.3, 'sine', 0.08), 280);
  },
  click() { blip(700, 700, 0.05, 'triangle', 0.07); },
};
