// Shared game layout used by both Local and Online play:
// board + player indicators + turn/status + move history + controls + end-of-game banner.
import { h, confirmDialog, openModal } from '../ui.js';
import { GameView } from '../board.js';
import { spriteHTML } from '../sprites.js';
import { settings, onSettings } from '../settings.js';
import { openSettings } from './settings.js';
import { sfx } from '../audio.js';

export const COLOR_NAME = { w: 'White', b: 'Black' };
const REASON = {
  checkmate: 'Checkmate', stalemate: 'Stalemate', insufficient: 'Draw by insufficient material',
  threefold: 'Draw by threefold repetition', fifty: 'Draw by the fifty-move rule', resign: 'Resignation',
};
const GLYPH = { p: 1, n: 3, b: 3, r: 5, q: 9 };

export function resultText(st) {
  if (!st?.over) return '';
  if (st.winner) return `${REASON[st.reason] || 'Game over'} · ${COLOR_NAME[st.winner]} wins`;
  return REASON[st.reason] || 'Draw';
}

/**
 * cfg: { title, players:{w:{name,tag?},b:{...}}, onUserMove(move), canPlay(color)->bool,
 *        actions(api)->[{label,cls,onclick,disabled}], onMenu(), onShown?(shown, plan),
 *        bannerButtons?(api)->nodes, statusExtra?(shown)->string|null }
 */
export function mountGame(root, cfg) {
  root.innerHTML = '';
  const api = { override: null, presence: { w: null, b: null }, players: cfg.players };

  const top = h('div', { class: 'pl top' });
  const bottom = h('div', { class: 'pl bottom' });
  const boardHost = h('div', { class: 'board-host' });
  const status = h('div', { class: 'status', 'aria-live': 'polite' });
  const history = h('ol', { class: 'history' });
  const actions = h('div', { class: 'actions' });
  const notice = h('div', { class: 'notice hidden' });

  const el = h('div', { class: 'game' },
    h('header', { class: 'game-top' },
      h('button', { class: 'btn small ghost', onclick: () => cfg.onMenu() }, '‹ Menu'),
      h('div', { class: 'game-title' }, cfg.title),
      h('button', { class: 'btn small ghost', 'aria-label': 'Settings', onclick: () => openSettings({ onRestart: cfg.onRestartFromSettings }) }, '⚙ Settings')),
    notice,
    h('div', { class: 'game-main' },
      h('div', { class: 'board-col' }, top, boardHost, bottom),
      h('aside', { class: 'side' }, status, h('div', { class: 'hist-wrap' }, h('div', { class: 'side-h' }, 'Moves'), history), actions)));
  root.append(el);

  let lastShown = null;
  const effectiveStatus = (shown) => api.override || shown.status;
  const over = () => !!effectiveStatus(api.view.getShown())?.over;

  const view = new GameView(boardHost, {
    interactive: true,
    onUserMove: (m) => cfg.onUserMove(m, api),
    canControl: (color) => !over() && cfg.canPlay(color),
    onChange: (shown, plan) => { if (!api.view) return; render(shown); cfg.onShown?.(shown, plan, api); },
  });
  api.view = view;
  api.root = el;

  function capturedRow(color, shown) {
    // pieces captured by `color` are of the opposite colour
    const oc = color === 'w' ? 'b' : 'w';
    const list = [...shown.captured[color]].sort((a, b) => GLYPH[b] - GLYPH[a]);
    return h('div', { class: 'caps' }, list.map((t) => h('span', { class: 'thumb', html: spriteHTML(oc, t, t === 'n' && oc === 'w' ? 'x' : '') })));
  }
  function playerEl(color, shown) {
    const p = cfg.players[color] || { name: COLOR_NAME[color] };
    const st = effectiveStatus(shown);
    const active = !st.over && shown.turn === color;
    const pres = api.presence[color];
    return h('div', { class: `pl-card ${active ? 'active' : ''} ${color === 'w' ? 'cw' : 'cb'}` },
      h('div', { class: 'pl-av', html: spriteHTML(color, 'k', '') }),
      h('div', { class: 'pl-info' },
        h('div', { class: 'pl-name' }, p.name, p.tag ? h('span', { class: 'pl-tag' }, p.tag) : null,
          pres === false ? h('span', { class: 'pl-off' }, 'offline') : null),
        capturedRow(color, shown)),
      active ? h('div', { class: 'pl-turn' }, 'TURN') : null);
  }

  function render(shown) {
    lastShown = shown;
    const bottomColor = shown.orientation === 'b' ? 'b' : 'w';
    const topColor = bottomColor === 'w' ? 'b' : 'w';
    top.replaceChildren(playerEl(topColor, shown));
    bottom.replaceChildren(playerEl(bottomColor, shown));

    const st = effectiveStatus(shown);
    status.className = `status ${st.over ? 'over' : st.check ? 'check' : ''} t${shown.turn}`;
    status.replaceChildren(...statusNodes(shown, st));

    history.replaceChildren();
    const hs = shown.history;
    for (let i = 0; i < hs.length; i += 2) {
      history.appendChild(h('li', {}, h('span', { class: 'mn' }, `${i / 2 + 1}.`), h('span', { class: 'mv' }, hs[i].san),
        hs[i + 1] ? h('span', { class: 'mv' }, hs[i + 1].san) : h('span', { class: 'mv' })));
    }
    if (!hs.length) history.appendChild(h('li', { class: 'empty' }, 'No moves yet'));
    history.scrollTop = history.scrollHeight;

    renderActions(st);
    if (st.over) showEnd(st); else view.hideBanner();
  }

  function statusNodes(shown, st) {
    if (st.over) {
      return [h('div', { class: 'st-big' }, st.winner ? `${COLOR_NAME[st.winner]} wins!` : 'Draw'), h('div', { class: 'st-sub' }, REASON[st.reason] || 'Game over')];
    }
    const extra = cfg.statusExtra?.(shown);
    const main = extra || `${COLOR_NAME[shown.turn]} to move`;
    return [h('div', { class: 'st-big' }, st.check ? 'CHECK!' : main), h('div', { class: 'st-sub' }, st.check ? main : (shown.history.length ? '' : 'Click a piece to begin'))];
  }

  function renderActions(st) {
    actions.replaceChildren(...cfg.actions(api, st).map((a) => h('button', { class: `btn ${a.cls || ''}`, disabled: a.disabled, onclick: a.onclick }, a.label)));
  }

  function showEnd(st) {
    if (view.bannerDismissed === st.reason + st.result + view.chess.history.length) return;
    const key = st.reason + st.result + view.chess.history.length;
    const box = h('div', { class: `end-card ${st.winner ? 'win' : 'draw'}` },
      h('div', { class: 'end-title' }, st.reason === 'checkmate' ? 'CHECKMATE!' : st.reason === 'resign' ? 'RESIGNED' : st.reason === 'stalemate' ? 'STALEMATE' : 'DRAW'),
      h('div', { class: 'end-sub' }, st.winner ? `${COLOR_NAME[st.winner]} wins` : REASON[st.reason]),
      h('div', { class: 'end-sub2' }, st.winner ? REASON[st.reason] : ''),
      h('div', { class: 'row center wrap' },
        ...(cfg.bannerButtons?.(api) || []),
        h('button', { class: 'btn ghost', onclick: () => { view.bannerDismissed = key; view.hideBanner(); } }, 'View board')));
    view.showBanner(box);
  }

  api.setOverride = (st) => { api.override = st; if (lastShown) render(lastShown); };
  api.setPresence = (p) => { api.presence = p; if (lastShown) render(lastShown); };
  api.refresh = () => lastShown && render(lastShown);
  api.setNotice = (msg, kind = '') => {
    notice.className = `notice ${msg ? '' : 'hidden'} ${kind}`;
    notice.textContent = msg || '';
  };
  api.over = over;
  api.destroy = () => { view.destroy(); root.innerHTML = ''; };

  render(view.getShown());
  return api;
}
