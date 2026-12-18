import { confirmDialog } from '../ui.js';
import { mountGame } from './game.js';
import { settings, onSettings } from '../settings.js';

export function LocalGame(root, { go }) {
  let api;

  const applyOrientation = (shown) => {
    const o = settings.orientation === 'follow' ? (shown?.turn || 'w') : settings.orientation === 'black' ? 'b' : 'w';
    api?.view.setOrientation(o);
  };

  const active = () => {
    const s = api.view.getShown();
    return s.history.length > 0 && !api.over();
  };
  const restart = async () => {
    if (active() && !(await confirmDialog({ title: 'Restart game?', message: 'The current game is still in progress. Restarting will discard it.', ok: 'Restart', danger: true }))) return;
    api.view.reset();
    applyOrientation({ turn: 'w' });
  };
  const toMenu = async () => {
    if (active() && !(await confirmDialog({ title: 'Leave game?', message: 'Your game is still in progress and will be lost.', ok: 'Leave', cancel: 'Keep playing', danger: true }))) return;
    go('/');
  };

  api = mountGame(root, {
    title: 'Local game',
    players: { w: { name: 'White' }, b: { name: 'Black' } },
    canPlay: () => true,
    onUserMove: (m) => api.view.playMove(m),
    onMenu: toMenu,
    onRestartFromSettings: restart,
    onShown: (shown) => applyOrientation(shown),
    actions: (a, st) => [
      { label: st.over ? 'Play again' : 'Restart', cls: st.over ? 'primary' : 'ghost', onclick: restart },
      { label: 'Main menu', cls: 'ghost', onclick: toMenu },
    ],
    bannerButtons: () => [
      Object.assign(document.createElement('button'), { className: 'btn primary', textContent: 'Play again', onclick: restart }),
    ],
  });
  applyOrientation({ turn: 'w' });
  const unsub = onSettings((k) => { if (k === 'orientation') applyOrientation(api.view.getShown()); });
  // warn before closing the tab mid-game
  const beforeUnload = (e) => { if (active()) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', beforeUnload);

  return { destroy() { unsub(); window.removeEventListener('beforeunload', beforeUnload); api.destroy(); }, api };
}
