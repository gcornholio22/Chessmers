// Tiny WebAudio synth: move/capture/check sfx and "voice-like" babble blips for
// character dialogue. No audio files, nothing to load, fully optional.
import { settings } from './settings.js';

let ctx = null;
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

// Browsers require a user gesture before audio can start.
export function unlockAudio() { if (settings.sound) ac(); }
if (typeof window !== 'undefined') window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });

function tone({ f = 440, t = 0.1, type = 'square', v = 0.05, slide = 0, delay = 0 }) {
  if (!settings.sound) return;
  const c = ac();
  if (!c) return;
  try {
    const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t0 + t);
    g.gain.setValueAtTime(v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + t + 0.03);
  } catch { /* audio must never break gameplay */ }
}

function noise({ t = 0.1, v = 0.06, delay = 0, lp = 1800 }) {
  if (!settings.sound) return;
  const c = ac();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * t);
    const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), t0 = c.currentTime + delay;
    f.type = 'lowpass'; f.frequency.value = lp;
    s.buffer = buf; g.gain.value = v;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(t0);
  } catch { /* ignore */ }
}

// Each character gets its own pitch so the babble is recognisable.
const VOICE = {
  p: 520, r: 330, b: 440, n: 400, k: 150, q: 220,
};
export const sfx = {
  click() { tone({ f: 660, t: 0.05, type: 'triangle', v: 0.04 }); },
  select() { tone({ f: 520, t: 0.05, type: 'triangle', v: 0.035 }); },
  move() { tone({ f: 200, t: 0.07, type: 'triangle', v: 0.08, slide: -60 }); noise({ t: 0.04, v: 0.04, lp: 900 }); },
  capture() { noise({ t: 0.16, v: 0.1, lp: 1400 }); tone({ f: 140, t: 0.16, type: 'sawtooth', v: 0.06, slide: -80 }); },
  hit() { noise({ t: 0.09, v: 0.09, lp: 2600 }); tone({ f: 300, t: 0.08, type: 'square', v: 0.05, slide: -200 }); },
  whoosh() { noise({ t: 0.25, v: 0.04, lp: 700 }); },
  check() { tone({ f: 880, t: 0.09, type: 'square', v: 0.045 }); tone({ f: 660, t: 0.12, type: 'square', v: 0.045, delay: 0.1 }); },
  promote() { [523, 659, 784, 1046].forEach((f, i) => tone({ f, t: 0.12, type: 'triangle', v: 0.06, delay: i * 0.07 })); },
  gameover() { [392, 330, 262].forEach((f, i) => tone({ f, t: 0.28, type: 'triangle', v: 0.07, delay: i * 0.18 })); },
  babble(text, key = 'wp') {
    if (!settings.sound || !text) return;
    const base = VOICE[key[1]] * (key[0] === 'b' ? 0.9 : 1.05);
    let i = 0;
    for (const ch of text) {
      if (ch === ' ') { i += 0.5; continue; }
      const f = base * (1 + (((ch.charCodeAt(0) * 7) % 9) - 4) * 0.07);
      tone({ f, t: 0.045, type: key[0] === 'b' ? 'sawtooth' : 'square', v: 0.03, delay: i * 0.052 });
      if (++i > 18) break;
    }
  },
};
