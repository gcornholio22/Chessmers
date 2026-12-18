// Online play: lobby creation / joining and the networked game.
// Transport: POST for actions, Server-Sent Events (EventSource) for live updates.
// The server is authoritative; clients only animate what the server broadcasts.
import { h, toast, confirmDialog } from '../ui.js';
import { mountGame, COLOR_NAME } from './game.js';
import { sfx } from '../audio.js';

const tokenKey = (id) => `chessmers.lobby.${id}`;
const getToken = (id) => { try { return localStorage.getItem(tokenKey(id)); } catch { return null; } };
const setToken = (id, t) => { try { localStorage.setItem(tokenKey(id), t); } catch { /* private mode */ } };
const clearToken = (id) => { try { localStorage.removeItem(tokenKey(id)); } catch { /* */ } };

async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let j = {};
  try { j = await r.json(); } catch { /* */ }
  if (!r.ok) { const e = new Error(j.error || `Request failed (${r.status})`); e.status = r.status; e.body = j; throw e; }
  return j;
}

export const lobbyUrl = (id) => `${location.origin}/lobby/${id}`;
export function parseLobbyId(text) {
  const m = String(text).trim().match(/(?:\/lobby\/)?([a-z0-9]{8})\/?(?:[?#].*)?$/i);
  return m ? m[1].toLowerCase() : null;
}

// ------------------------------------------------------------------ OnlineLobby
export function OnlineLobby(root, { go }) {
  const err = h('div', { class: 'form-err hidden' });
  const input = h('input', { class: 'input', placeholder: 'Paste a lobby link or code', 'aria-label': 'Lobby link or code', autocomplete: 'off', spellcheck: 'false' });
  const showErr = (m) => { err.textContent = m; err.classList.toggle('hidden', !m); };
  let busy = false;

  const create = async (btn) => {
    if (busy) return;
    busy = true; btn.disabled = true; showErr('');
    try {
      const r = await api('/api/lobbies', {});
      setToken(r.id, r.token);
      go(`/lobby/${r.id}`);
    } catch (e) { showErr(e.message); busy = false; btn.disabled = false; }
  };
  const join = async () => {
    const id = parseLobbyId(input.value);
    if (!id) return showErr('That does not look like a lobby link or code.');
    showErr('');
    go(`/lobby/${id}`);
  };
  const createBtn = h('button', { class: 'btn primary big', onclick: () => create(createBtn) }, 'Create Online Lobby');

  root.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'page-card' },
    h('h1', {}, 'Play Online'),
    h('p', { class: 'lead' }, 'Create a private lobby, send the link to a friend and play in real time. You will be White; whoever opens the link plays Black.'),
    createBtn,
    h('div', { class: 'or' }, h('span', {}, 'or join a friend')),
    h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); join(); } }, input, h('button', { class: 'btn', type: 'submit' }, 'Join')),
    err,
    h('div', { class: 'row end' }, h('button', { class: 'btn ghost', onclick: () => go('/') }, '‹ Back to menu')))));
  return { destroy() { root.innerHTML = ''; } };
}

// ------------------------------------------------------------------ OnlineGame
export function OnlineGame(root, { go, id }) {
  let dead = false, es = null, ui = null, me = null, token = null, gen = -1, connected = false;
  let rematchVotes = [], presence = { w: false, b: false, hasBlack: false };

  const msg = (title, text, buttons) => root.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'page-card center' },
    h('h1', {}, title), h('p', { class: 'lead' }, text), h('div', { class: 'row center' }, ...buttons))));
  const loading = () => root.replaceChildren(h('div', { class: 'page' }, h('div', { class: 'page-card center' }, h('div', { class: 'spinner' }), h('p', { class: 'lead' }, 'Joining lobby…'))));

  async function start() {
    loading();
    let r;
    try {
      r = await api(`/api/lobbies/${id}/join`, { token: getToken(id) || undefined });
    } catch (e) {
      if (dead) return;
      if (e.status === 409) return msg('Lobby is full', 'This lobby already has two players.', [h('button', { class: 'btn primary', onclick: () => go('/online') }, 'Create your own lobby'), h('button', { class: 'btn ghost', onclick: () => go('/') }, 'Main menu')]);
      if (e.status === 404) { clearToken(id); return msg('Lobby not found', 'This lobby does not exist or has expired. Ask your friend for a fresh link.', [h('button', { class: 'btn primary', onclick: () => go('/online') }, 'Play online'), h('button', { class: 'btn ghost', onclick: () => go('/') }, 'Main menu')]); }
      return msg('Could not join', e.message, [h('button', { class: 'btn primary', onclick: start }, 'Try again'), h('button', { class: 'btn ghost', onclick: () => go('/') }, 'Main menu')]);
    }
    if (dead) return;
    token = r.token; me = r.color; setToken(id, token);
    buildUI();
    connect();
  }

  function buildUI() {
    ui = mountGame(root, {
      title: `Online lobby · ${id}`,
      players: { w: { name: 'White', tag: me === 'w' ? 'You' : '' }, b: { name: 'Black', tag: me === 'b' ? 'You' : '' } },
      canPlay: (color) => color === me && presence.hasBlack && connected,
      onUserMove: sendMove,
      onMenu: leave,
      onRestartFromSettings: null,
      statusExtra: (shown) => {
        if (!presence.hasBlack) return 'Waiting for opponent…';
        if (shown.status?.over) return '';
        return shown.turn === me ? 'Your move' : "Opponent's move";
      },
      actions: (a, st) => {
        const list = [];
        if (st.over) {
          const voted = rematchVotes.includes(me);
          list.push({ label: voted ? 'Waiting for opponent…' : rematchVotes.length ? 'Accept rematch' : 'Rematch', cls: 'primary', disabled: voted, onclick: rematch });
        } else if (presence.hasBlack && ui.view.getShown().history.length > 0) {
          list.push({ label: 'Resign', cls: 'danger', onclick: resign });
        }
        list.push({ label: 'Copy invite link', cls: 'ghost', onclick: copyLink });
        list.push({ label: 'Leave', cls: 'ghost', onclick: leave });
        return list;
      },
      bannerButtons: () => {
        const voted = rematchVotes.includes(me);
        return [h('button', { class: 'btn primary', disabled: voted, onclick: rematch }, voted ? 'Waiting for opponent…' : rematchVotes.length ? 'Accept rematch' : 'Rematch')];
      },
    });
    ui.view.setOrientation(me);
    renderInvite();
  }

  // Invite panel shown while waiting for an opponent.
  function renderInvite() {
    const old = ui.root.querySelector('.invite');
    old?.remove();
    if (presence.hasBlack || me !== 'w') return;
    const url = lobbyUrl(id);
    const card = h('div', { class: 'invite' },
      h('div', { class: 'invite-t' }, 'Invite a friend'),
      h('div', { class: 'invite-s' }, 'Send them this link. They will join as Black automatically.'),
      h('div', { class: 'row' }, h('input', { class: 'input', readonly: true, value: url, 'aria-label': 'Invite link', onfocus: (e) => e.target.select() }),
        h('button', { class: 'btn primary', onclick: copyLink }, 'Copy link')));
    ui.root.querySelector('.game-top').after(card);
  }

  async function copyLink() {
    const url = lobbyUrl(id);
    try { await navigator.clipboard.writeText(url); toast('Invite link copied!', 'ok'); }
    catch {
      const t = h('input', { value: url, style: { position: 'fixed', opacity: 0 } });
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); toast('Invite link copied!', 'ok'); } catch { toast(url); }
      t.remove();
    }
  }

  // ---- networking ------------------------------------------------------
  function connect() {
    if (dead) return;
    es?.close();
    es = new EventSource(`/api/lobbies/${id}/events?token=${encodeURIComponent(token)}`);
    es.onopen = () => { connected = true; ui?.setNotice(''); ui?.refresh(); };
    es.onerror = () => {
      connected = false;
      ui?.setNotice('Connection lost. Reconnecting…', 'warn');
      ui?.refresh();
      // EventSource retries by itself; if the server closed for good, recreate.
      if (es.readyState === EventSource.CLOSED) setTimeout(connect, 1500);
    };
    es.addEventListener('state', (e) => onState(JSON.parse(e.data)));
    es.addEventListener('move', (e) => onMove(JSON.parse(e.data)));
    es.addEventListener('presence', (e) => onPresence(JSON.parse(e.data)));
    es.addEventListener('resign', (e) => onResign(JSON.parse(e.data)));
    es.addEventListener('rematch', (e) => { rematchVotes = JSON.parse(e.data).votes; ui.refresh(); });
  }

  function onState(s) {
    me = s.you; gen = s.gen; rematchVotes = s.rematch || [];
    ui.players.w.tag = me === 'w' ? 'You' : ''; ui.players.b.tag = me === 'b' ? 'You' : '';
    presence = s.presence;
    ui.setOverride(null);
    const v = ui.view;
    const same = v.chess.history.length === s.ply && v.chess.fen() === s.fen;
    if (!same) v.loadMoves(s.moves);
    v.setOrientation(me);
    if (s.status.over && s.status.reason === 'resign') ui.setOverride(s.status);
    ui.setPresence({ w: s.presence.hasBlack ? s.presence.w : (me === 'w' ? true : null), b: s.presence.hasBlack ? s.presence.b : null });
    renderInvite();
    ui.refresh();
  }

  function onMove(ev) {
    const v = ui.view;
    const have = v.chess.history.length;
    if (ev.ply <= have) return;                       // duplicate
    if (ev.ply !== have + 1) { connect(); return; }   // gap: resync via fresh state
    const res = v.playMove(ev.move);
    if (!res) connect();                              // diverged: resync
  }

  function onPresence(p) {
    const hadBlack = presence.hasBlack;
    presence = p;
    if (!hadBlack && p.hasBlack) { toast('Opponent joined. Game on!', 'ok'); sfx.promote(); }
    ui.setPresence({ w: p.hasBlack ? p.w : (me === 'w' ? true : null), b: p.hasBlack ? p.b : null });
    const opp = me === 'w' ? 'b' : 'w';
    if (p.hasBlack && !p[opp]) ui.setNotice('Opponent disconnected. Waiting for them to come back…', 'warn');
    else if (!connected) ui.setNotice('Connection lost. Reconnecting…', 'warn');
    else ui.setNotice('');
    renderInvite();
    ui.refresh();
  }

  function onResign(ev) {
    const apply = () => {
      if (ui.view.busy) return setTimeout(apply, 120);
      ui.setOverride(ev.status);
      sfx.gameover();
    };
    apply();
  }

  async function sendMove(m) {
    const v = ui.view;
    try {
      await api(`/api/lobbies/${id}/move`, { token, from: m.from, to: m.to, promotion: m.promotion, ply: v.chess.history.length });
    } catch (e) {
      toast(e.message, 'err');
      if (e.body?.stale) connect();
    }
  }
  async function resign() {
    if (!(await confirmDialog({ title: 'Resign?', message: 'You will lose this game.', ok: 'Resign', danger: true }))) return;
    try { await api(`/api/lobbies/${id}/resign`, { token }); } catch (e) { toast(e.message, 'err'); }
  }
  async function rematch() {
    try { await api(`/api/lobbies/${id}/rematch`, { token }); } catch (e) { toast(e.message, 'err'); }
  }
  async function leave() {
    const st = ui?.view.getShown();
    const inGame = presence.hasBlack && st && st.history.length > 0 && !ui.over();
    if (inGame && !(await confirmDialog({ title: 'Leave game?', message: 'You can rejoin from the same link on this device, but your clock is not paused. The game stays open for your opponent.', ok: 'Leave', cancel: 'Stay', danger: true }))) return;
    go('/');
  }

  start();
  return {
    get api() { return ui; },
    destroy() {
      dead = true; es?.close();
      ui?.destroy();
      root.innerHTML = '';
    },
  };
}
