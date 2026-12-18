// App shell + tiny history-API router.
import { loadOverrides } from './sprites.js';
import { MainMenu } from './screens/menu.js';
import { LocalGame } from './screens/local.js';
import { OnlineLobby, OnlineGame } from './screens/online.js';
import { HowToPlay } from './screens/howto.js';
import { SettingsScreen } from './screens/settings.js';

const root = document.getElementById('app');
let current = null;

export function go(path, { replace = false } = {}) {
  if (replace) history.replaceState({}, '', path); else if (path !== location.pathname) history.pushState({}, '', path);
  render();
}

function render() {
  try { current?.destroy?.(); } catch (e) { console.error(e); }
  current = null;
  window.scrollTo(0, 0);
  const p = location.pathname.replace(/\/+$/, '') || '/';
  const lobby = p.match(/^\/lobby\/([a-z0-9]{4,16})$/i);
  document.body.dataset.screen = lobby ? 'online-game' : p === '/' ? 'menu' : p.slice(1);
  const ctx = { go };
  if (lobby) current = OnlineGame(root, { ...ctx, id: lobby[1].toLowerCase() });
  else if (p === '/local') current = LocalGame(root, ctx);
  else if (p === '/online') current = OnlineLobby(root, ctx);
  else if (p === '/how') current = HowToPlay(root, ctx);
  else if (p === '/settings') current = SettingsScreen(root, ctx);
  else current = MainMenu(root, ctx);
}

window.addEventListener('popstate', render);
window.__chessmers = { go, get screen() { return current; } };

await loadOverrides();
render();
