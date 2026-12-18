import { h, openModal, segmented, toggle, confirmDialog } from '../ui.js';
import { settings, setSetting } from '../settings.js';
import { sfx } from '../audio.js';

export function settingsPanel({ onRestart } = {}) {
  const row = (label, hint, control) => h('div', { class: 'set-row' }, h('div', { class: 'set-l' }, h('div', { class: 'set-name' }, label), hint ? h('div', { class: 'set-hint' }, hint) : null), control);
  const kids = [
    row('Sound', 'Master mute for effects and character voice blips. Dialogue text is always shown.',
      toggle(settings.sound, (v) => { setSetting('sound', v); if (v) sfx.click(); }, 'Sound')),
    row('Animation speed', '"Off" plays captures almost instantly.',
      segmented([['off', 'Off'], ['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], settings.animSpeed, (v) => setSetting('animSpeed', v))),
    row('Board orientation', 'Local games only. Online, you always play from your own side.',
      segmented([['white', 'White'], ['black', 'Black'], ['follow', 'Follow turn']], settings.orientation, (v) => setSetting('orientation', v))),
    row('Coordinate labels', 'Show a–h and 1–8 on the board.', toggle(settings.coords, (v) => setSetting('coords', v), 'Coordinates')),
    row('Legal move hints', 'Highlight where the selected piece can go.', toggle(settings.hints, (v) => setSetting('hints', v), 'Hints')),
  ];
  if (onRestart) {
    kids.push(row('Restart game', 'Start this game again from the beginning.', h('button', { class: 'btn danger small', onclick: onRestart }, 'Restart')));
  }
  return h('div', { class: 'settings' }, ...kids);
}

export function openSettings(opts = {}) {
  let m;
  const restart = opts.onRestart ? async () => { m.close(); await opts.onRestart(); } : null;
  m = openModal(h('div', {}, h('h2', {}, 'Settings'), settingsPanel({ onRestart: restart }),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done'))), { label: 'Settings' });
  return m;
}

export function SettingsScreen(root, { go }) {
  root.replaceChildren(h('div', { class: 'page' },
    h('div', { class: 'page-card' },
      h('h1', {}, 'Settings'), settingsPanel(),
      h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => go('/') }, '‹ Back to menu')))));
  return { destroy() { root.innerHTML = ''; } };
}
