// GameView: the chessboard component.
//  - owns a Chess engine instance (rules, legal-move highlighting)
//  - tracks piece identity (so MELT/X knights keep their labels all game long)
//  - plays every move through an animation queue; chess state updates logically at once,
//    the screen catches up as animations resolve, and input is blocked while it does.
import { Chess, sqName, sqIndex, START_FEN } from './chess.js';
import { spriteHTML } from './sprites.js';
import { settings, onSettings, speedFactor } from './settings.js';
import { sfx } from './audio.js';
import { Stage, playCapture } from './capture.js';
import { h } from './ui.js';

const tr = (p) => `translate(${p.c * 100}%, ${p.r * 100}%)`;
const FILES = 'abcdefgh';

export class GameView {
  /**
   * @param {HTMLElement} host
   * @param {{interactive?:boolean,onUserMove?:(m:{from:string,to:string,promotion?:string})=>void,
   *          canControl?:(color:string)=>boolean,onChange?:(shown:any,plan?:any)=>void}} opts
   */
  constructor(host, opts = {}) {
    this.opts = { interactive: true, onUserMove: null, canControl: () => true, onChange: null, ...opts };
    this.gen = 0;
    this.orientation = 'w';
    this.queue = [];
    this.running = false;
    this.locked = false;
    this.sel = null;
    this.legalFrom = [];
    this.promoOpen = false;
    this.pendingOrientation = null;
    this.nid = 0;
    this.build(host);
    this.loadFen(START_FEN);
    this.unsub = onSettings((k) => {
      if (k === 'coords') this.boardEl.classList.toggle('no-coords', !settings.coords);
      if (k === 'hints') this.renderHighlights();
    });
  }

  // ---- DOM ------------------------------------------------------------------
  build(host) {
    this.root = h('div', { class: 'board-wrap' });
    this.boardEl = h('div', { class: `board ${settings.coords ? '' : 'no-coords'}`, role: 'application', 'aria-label': 'Chess board' });
    this.gridEl = h('div', { class: 'grid' });
    this.pieceLayer = h('div', { class: 'pieces' });
    this.fxLayer = h('div', { class: 'fx-layer' });
    this.promoEl = h('div', { class: 'promo hidden' });
    this.bannerEl = h('div', { class: 'board-banner hidden' });
    this.boardEl.append(this.gridEl, this.pieceLayer, this.fxLayer, this.promoEl, this.bannerEl);
    this.root.append(this.boardEl);
    host.append(this.root);
    this.boardEl.addEventListener('click', (e) => this.onClick(e));
    this.renderGrid();
  }

  dispOf(name) {
    const i = sqIndex(name);
    let c = i & 7, r = i >> 3;
    if (this.orientation === 'b') { c = 7 - c; r = 7 - r; }
    return { c, r };
  }
  nameAt(c, r) {
    if (this.orientation === 'b') { c = 7 - c; r = 7 - r; }
    return sqName(r * 8 + c);
  }

  renderGrid() {
    this.gridEl.innerHTML = '';
    this.sqEls = new Map();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const name = this.nameAt(c, r);
        const f = FILES.indexOf(name[0]), rank = +name[1];
        const el = h('div', { class: `sq ${(f + rank) % 2 === 1 ? 'light' : 'dark'}`, 'data-sq': name });
        if (c === 0) el.appendChild(h('span', { class: 'co rk' }, String(rank)));
        if (r === 7) el.appendChild(h('span', { class: 'co fl' }, name[0]));
        this.gridEl.appendChild(el);
        this.sqEls.set(name, el);
      }
    }
    this.renderHighlights();
  }

  // ---- state loading -------------------------------------------------------------
  interrupt() {
    this.gen++;
    this.queue.length = 0;
    try { this.boardEl.getAnimations({ subtree: true }).forEach((a) => a.cancel()); } catch { /* */ }
    this.fxLayer.innerHTML = '';
    this.closePromo();
  }

  loadFen(fen = START_FEN) {
    this.interrupt();
    this.chess = new Chess(fen);
    this.at = new Map();
    this.pieceLayer.innerHTML = '';
    for (const p of this.chess.pieces()) {
      const rec = { id: ++this.nid, color: p.color, type: p.type, variant: p.color === 'w' && p.type === 'n' ? (p.square[0] <= 'd' ? 'x' : 'melt') : '' };
      this.at.set(p.square, rec);
      this.mountPiece(rec, p.square);
    }
    this.shown = { history: [], turn: this.chess.turn, status: this.chess.status(), last: null, checkSq: null };
    if (this.shown.status.check) this.shown.checkSq = sqName(this.chess.kingSq(this.chess.turn));
    this.clearSel();
    this.hideBanner();
    this.renderHighlights();
    this.opts.onChange?.(this.getShown());
  }
  reset() { this.loadFen(START_FEN); }

  /** Replay a list of {from,to,promotion} instantly (used for reconnects). */
  loadMoves(moves, fen = START_FEN) {
    const onChange = this.opts.onChange;
    this.opts.onChange = null;
    this.loadFen(fen);
    for (const m of moves) this.playMove(m, { animate: false });
    this.opts.onChange = onChange;
    this.renderHighlights();
    this.opts.onChange?.(this.getShown());
  }

  mountPiece(rec, name) {
    const el = h('div', { class: `piece ${rec.color === 'w' ? 'pw' : 'pb'}`, 'data-id': rec.id, 'data-type': rec.color + rec.type },
      h('div', { class: 'sprite', html: spriteHTML(rec.color, rec.type, rec.variant) }));
    el._pos = this.dispOf(name);
    el.style.transform = tr(el._pos);
    rec.el = el;
    this.pieceLayer.appendChild(el);
    return el;
  }
  setPos(el, pos) {
    el._pos = pos;
    try { el.getAnimations().forEach((a) => a.cancel()); } catch { /* */ }
    el.style.transform = tr(pos);
  }

  getShown() {
    const captured = { w: [], b: [] }; // pieces captured BY that colour
    for (const m of this.shown.history) if (m.captured) captured[m.color].push(m.captured);
    return { ...this.shown, captured, orientation: this.orientation };
  }

  setStatusOverride(status) {
    this.shown.status = status;
    this.renderHighlights();
    this.opts.onChange?.(this.getShown());
  }

  get busy() { return this.running || this.queue.length > 0; }
  speed() { return speedFactor(); }
  setLocked(v) { this.locked = v; if (v) this.clearSel(); }

  // ---- orientation ------------------------------------------------------------------
  setOrientation(o) {
    if (o === this.orientation && !this.pendingOrientation) return;
    if (this.busy) { this.pendingOrientation = o; return; }
    this.pendingOrientation = null;
    if (o === this.orientation) return;
    this.orientation = o;
    this.renderGrid();
    this.pieceLayer.classList.add('flipping');
    for (const [name, rec] of this.at) if (rec.el) this.setPos(rec.el, this.dispOf(name));
    setTimeout(() => this.pieceLayer.classList.remove('flipping'), 520);
    this.opts.onChange?.(this.getShown());
  }

  // ---- input ------------------------------------------------------------------------
  onClick(e) {
    if (!this.opts.interactive || this.locked || this.busy || this.promoOpen) return;
    if (e.target.closest('.board-banner')) return;
    const rect = this.boardEl.getBoundingClientRect();
    const c = Math.floor(((e.clientX - rect.left) / rect.width) * 8);
    const r = Math.floor(((e.clientY - rect.top) / rect.height) * 8);
    if (c < 0 || c > 7 || r < 0 || r > 7) return;
    this.clickSquare(this.nameAt(c, r));
  }

  clickSquare(sq) {
    const turn = this.chess.turn;
    if (this.chess.status().over) return;
    if (this.sel) {
      const opts = this.legalFrom.filter((m) => m.to === sq);
      if (opts.length) {
        if (opts[0].promotion) return this.openPromo(this.sel, sq, turn);
        return this.submit({ from: this.sel, to: sq });
      }
    }
    const p = this.chess.get(sq);
    if (p && (p === p.toUpperCase() ? 'w' : 'b') === turn && this.opts.canControl(turn)) {
      if (this.sel === sq) { this.clearSel(); return; }
      this.sel = sq;
      this.legalFrom = this.chess.moves({ square: sq });
      sfx.select();
      this.renderHighlights();
    } else this.clearSel();
  }

  clearSel() { this.sel = null; this.legalFrom = []; this.renderHighlights?.(); }

  submit(move) {
    this.clearSel();
    this.opts.onUserMove?.(move);
  }

  openPromo(from, to, color) {
    this.promoOpen = true;
    this.promoEl.innerHTML = '';
    this.promoEl.classList.remove('hidden');
    const card = h('div', { class: 'promo-card' }, h('div', { class: 'promo-title' }, 'Promote to…'),
      h('div', { class: 'promo-row' }, ['q', 'r', 'b', 'n'].map((t) => h('button', {
        class: `promo-btn ${color === 'w' ? 'pw' : 'pb'}`, 'aria-label': { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[t],
        onclick: (ev) => { ev.stopPropagation(); this.closePromo(); this.submit({ from, to, promotion: t }); },
      }, h('div', { html: spriteHTML(color, t, 'x') }), h('span', {}, { q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[t])))));
    this.promoEl.append(card);
    this.promoEl.onclick = (ev) => { if (ev.target === this.promoEl) { this.closePromo(); this.clearSel(); } };
  }
  closePromo() { this.promoOpen = false; this.promoEl?.classList.add('hidden'); if (this.promoEl) this.promoEl.innerHTML = ''; }

  // ---- highlights -----------------------------------------------------------------------
  renderHighlights() {
    if (!this.sqEls) return;
    for (const el of this.sqEls.values()) el.classList.remove('sel', 'last', 'check', 'target', 'cap');
    const s = this.shown;
    if (s?.last) { this.sqEls.get(s.last.from)?.classList.add('last'); this.sqEls.get(s.last.to)?.classList.add('last'); }
    if (s?.checkSq && !(s.status?.over && s.status.reason !== 'checkmate')) this.sqEls.get(s.checkSq)?.classList.add('check');
    if (this.sel) {
      this.sqEls.get(this.sel)?.classList.add('sel');
      if (settings.hints) {
        for (const m of this.legalFrom) {
          const el = this.sqEls.get(m.to);
          el?.classList.add('target');
          if (m.captured) el?.classList.add('cap');
        }
      }
    }
  }

  // ---- banner -------------------------------------------------------------------------------
  showBanner(node) { this.bannerEl.innerHTML = ''; this.bannerEl.append(node); this.bannerEl.classList.remove('hidden'); }
  hideBanner() { this.bannerEl.classList.add('hidden'); this.bannerEl.innerHTML = ''; }

  // ---- playing moves ----------------------------------------------------------------------------
  /** Apply a move. Returns the engine result, or null if illegal. */
  playMove(move, { animate = true } = {}) {
    const res = this.chess.move(move);
    if (!res) return null;
    this.clearSel();
    const plan = this.track(res);
    if (!animate) {
      this.settle(plan);
      this.commit(plan);
    } else {
      this.queue.push(plan);
      this.pump();
    }
    return res;
  }

  track(res) {
    const mover = this.at.get(res.from);
    this.at.delete(res.from);
    let victim = null;
    if (res.captured) { victim = this.at.get(res.capturedSquare); this.at.delete(res.capturedSquare); }
    this.at.set(res.to, mover);
    let rook = null;
    if (res.rook) { rook = this.at.get(res.rook.from); this.at.delete(res.rook.from); this.at.set(res.rook.to, rook); }
    const plan = { res, mover, victim, rook, turnAfter: this.chess.turn, status: this.chess.status(), checkSq: null };
    if (plan.status.check) plan.checkSq = sqName(this.chess.kingSq(this.chess.turn));
    if (res.promotion) { mover.type = res.promotion; mover.variant = ''; }
    return plan;
  }

  async pump() {
    if (this.running) return;
    this.running = true;
    try {
      while (this.queue.length) {
        const plan = this.queue.shift();
        const g = this.gen;
        try { await this.animate(plan); } catch (err) { console.error('animation error', err); }
        this.settle(plan);
        if (g === this.gen) this.after(plan);
      }
    } finally {
      this.running = false;
      if (this.pendingOrientation) this.setOrientation(this.pendingOrientation);
    }
  }

  async animate(plan) {
    const { res, mover, victim, rook } = plan;
    if (!mover?.el) return;
    const A0 = this.dispOf(res.from), D = this.dispOf(res.to);
    mover.el.style.zIndex = 30;
    if (victim?.el) {
      sfx.capture();
      const stage = new Stage(this, { a: mover, v: victim, A0, V: this.dispOf(res.capturedSquare), D, key: res.color + res.piece, plan });
      await playCapture(stage);
    } else {
      sfx.move();
      const stage = new Stage(this, { a: mover, v: null, A0, V: D, D, key: res.color + res.piece, plan });
      const dist = Math.hypot(D.c - A0.c, D.r - A0.r);
      const ms = 190 + dist * 38;
      const jobs = [stage.moveTo(mover, D, ms, { lift: res.piece === 'n' ? 0.45 : 0, easing: 'cubic-bezier(.35,.7,.3,1)' })];
      if (rook?.el) {
        const rs = new Stage(this, { a: rook, v: null, A0: this.dispOf(res.rook.from), V: this.dispOf(res.rook.to), D: this.dispOf(res.rook.to), key: res.color + 'r', plan });
        rook.el.style.zIndex = 29;
        jobs.push(rs.moveTo(rook, this.dispOf(res.rook.to), ms, { lift: 0.12 }));
      }
      await Promise.all(jobs);
    }
    if (res.promotion && mover.el && this.gen) {
      sfx.promote();
      this.applyPromotionSprite(mover);
      const sp = mover.el.querySelector('.sprite');
      sp.animate([{ transform: 'scale(.3) rotate(-120deg)', filter: 'brightness(2.4)' }, { transform: 'scale(1.3) rotate(10deg)', filter: 'brightness(1.5)', offset: 0.6 }, { transform: 'scale(1) rotate(0)', filter: 'none' }], { duration: 520 / this.speed(), easing: 'ease-out' });
      await new Promise((r) => setTimeout(r, 420 / this.speed()));
    }
  }

  applyPromotionSprite(rec) {
    if (!rec.el) return;
    const sp = rec.el.querySelector('.sprite');
    if (rec.el.dataset.type !== rec.color + rec.type) {
      sp.innerHTML = spriteHTML(rec.color, rec.type, '');
      rec.el.dataset.type = rec.color + rec.type;
    }
  }

  /** Make the DOM match the plan's end state no matter how the animation ended. */
  settle(plan) {
    const { res, mover, victim, rook } = plan;
    if (mover?.el) { this.setPos(mover.el, this.dispOf(res.to)); mover.el.style.zIndex = ''; this.applyPromotionSprite(mover); }
    if (victim?.el) { victim.el.remove(); victim.el = null; }
    if (rook?.el) { this.setPos(rook.el, this.dispOf(res.rook.to)); rook.el.style.zIndex = ''; }
    if (!this.queue.length) this.fxLayer.innerHTML = '';
  }

  commit(plan) {
    const s = this.shown;
    s.history.push(plan.res);
    s.turn = plan.turnAfter;
    s.status = plan.status;
    s.last = { from: plan.res.from, to: plan.res.to };
    s.checkSq = plan.checkSq;
    this.renderHighlights();
  }

  after(plan) {
    this.commit(plan);
    if (plan.status.over) sfx.gameover();
    else if (plan.status.check) sfx.check();
    this.opts.onChange?.(this.getShown(), plan);
  }

  destroy() {
    this.interrupt();
    this.unsub?.();
    this.root.remove();
  }
}

export const squareName = sqName;
