const KEY = 'chessmers.settings.v1';

const DEFAULTS = {
  sound: true,            // master mute for sfx + voice blips
  animSpeed: 'normal',    // off | slow | normal | fast
  orientation: 'white',   // white | black | follow (local play only)
  coords: true,           // show a-h / 1-8 labels
  hints: true,            // show legal-move dots
};

export const SPEEDS = { off: 3.5, slow: 0.65, normal: 1, fast: 1.7 };

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const out = { ...DEFAULTS };
    for (const k of Object.keys(DEFAULTS)) if (typeof raw[k] === typeof DEFAULTS[k]) out[k] = raw[k];
    if (!(out.animSpeed in SPEEDS)) out.animSpeed = 'normal';
    if (!['white', 'black', 'follow'].includes(out.orientation)) out.orientation = 'white';
    return out;
  } catch { return { ...DEFAULTS }; }
}

export const settings = load();
const listeners = new Set();

export function setSetting(k, v) {
  settings[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode */ }
  listeners.forEach((f) => f(k, v));
}
export function onSettings(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export const speedFactor = () => SPEEDS[settings.animSpeed] || 1;
