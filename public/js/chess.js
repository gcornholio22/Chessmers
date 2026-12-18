// CHESSMERS rules engine. Dependency-free ES module used by both the
// browser (move validation, highlights) and the Node server (authoritative state).
//
// Board: index = rank_row * 8 + file, row 0 = rank 8 (a8 = 0, h1 = 63).
// Pieces: FEN letters. Uppercase = white, lowercase = black.

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FILES = 'abcdefgh';

export const sqName = (i) => FILES[i & 7] + (8 - (i >> 3));
export const sqIndex = (n) => (8 - parseInt(n[1], 10)) * 8 + FILES.indexOf(n[0]);
const colorOf = (p) => (p === p.toUpperCase() ? 'w' : 'b');

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const OR = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Castling rights stripped when a piece moves from / to these squares.
const RIGHTS_MASK = { 60: 'KQ', 4: 'kq', 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };

export class Chess {
  constructor(fen = START_FEN) {
    this.load(fen);
  }

  load(fen) {
    const [pl, turn, cast, ep, half, full] = fen.trim().split(/\s+/);
    this.b = new Array(64).fill('');
    let i = 0;
    for (const ch of pl) {
      if (ch === '/') continue;
      if (/\d/.test(ch)) i += +ch;
      else this.b[i++] = ch;
    }
    this.turn = turn || 'w';
    this.castling = !cast || cast === '-' ? '' : cast;
    this.ep = !ep || ep === '-' ? -1 : sqIndex(ep);
    this.half = parseInt(half, 10) || 0;
    this.full = parseInt(full, 10) || 1;
    this.history = [];
    this.keys = [this.posKey()];
  }

  fen() {
    let s = '';
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 8 + f];
        if (!p) empty++;
        else {
          if (empty) { s += empty; empty = 0; }
          s += p;
        }
      }
      if (empty) s += empty;
      if (r < 7) s += '/';
    }
    const order = 'KQkq';
    const c = [...order].filter((x) => this.castling.includes(x)).join('') || '-';
    return `${s} ${this.turn} ${c} ${this.ep < 0 ? '-' : sqName(this.ep)} ${this.half} ${this.full}`;
  }

  // Key for repetition detection: placement, side, castling and a *capturable* ep square.
  posKey() {
    const parts = this.fen().split(' ');
    let ep = '-';
    if (this.ep >= 0) {
      const d = this.turn === 'w' ? 1 : -1; // pawns that could capture sit one row behind ep
      const r = (this.ep >> 3) + d, f = this.ep & 7;
      const pawn = this.turn === 'w' ? 'P' : 'p';
      for (const df of [-1, 1]) {
        const nf = f + df;
        if (nf >= 0 && nf < 8 && r >= 0 && r < 8 && this.b[r * 8 + nf] === pawn) ep = sqName(this.ep);
      }
    }
    return `${parts[0]} ${parts[1]} ${parts[2]} ${ep}`;
  }

  get(name) { return this.b[sqIndex(name)] || null; }

  pieces() {
    const out = [];
    for (let i = 0; i < 64; i++) if (this.b[i]) out.push({ square: sqName(i), piece: this.b[i], color: colorOf(this.b[i]), type: this.b[i].toLowerCase() });
    return out;
  }

  isAttacked(sq, by) {
    const b = this.b, r = sq >> 3, f = sq & 7;
    // pawns
    const pr = by === 'w' ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) {
      const pawn = by === 'w' ? 'P' : 'p';
      if (f > 0 && b[pr * 8 + f - 1] === pawn) return true;
      if (f < 7 && b[pr * 8 + f + 1] === pawn) return true;
    }
    const kn = by === 'w' ? 'N' : 'n', kg = by === 'w' ? 'K' : 'k';
    for (const [dr, df] of KN) {
      const nr = r + dr, nf = f + df;
      if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && b[nr * 8 + nf] === kn) return true;
    }
    for (const [dr, df] of KG) {
      const nr = r + dr, nf = f + df;
      if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && b[nr * 8 + nf] === kg) return true;
    }
    const q = by === 'w' ? 'Q' : 'q', rk = by === 'w' ? 'R' : 'r', bs = by === 'w' ? 'B' : 'b';
    for (const [dr, df] of DG) {
      let nr = r + dr, nf = f + df;
      while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
        const p = b[nr * 8 + nf];
        if (p) { if (p === q || p === bs) return true; break; }
        nr += dr; nf += df;
      }
    }
    for (const [dr, df] of OR) {
      let nr = r + dr, nf = f + df;
      while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
        const p = b[nr * 8 + nf];
        if (p) { if (p === q || p === rk) return true; break; }
        nr += dr; nf += df;
      }
    }
    return false;
  }

  kingSq(color) {
    const k = color === 'w' ? 'K' : 'k';
    for (let i = 0; i < 64; i++) if (this.b[i] === k) return i;
    return -1;
  }

  inCheck(color = this.turn) {
    const k = this.kingSq(color);
    return k >= 0 && this.isAttacked(k, color === 'w' ? 'b' : 'w');
  }

  // ---- move generation -------------------------------------------------
  pseudo() {
    const us = this.turn, them = us === 'w' ? 'b' : 'w', b = this.b, out = [];
    for (let s = 0; s < 64; s++) {
      const p = b[s];
      if (!p || colorOf(p) !== us) continue;
      const t = p.toLowerCase(), r = s >> 3, f = s & 7;
      if (t === 'p') {
        const d = us === 'w' ? -1 : 1, start = us === 'w' ? 6 : 1, promoRow = us === 'w' ? 0 : 7, r1 = r + d;
        if (r1 < 0 || r1 > 7) continue;
        const s1 = r1 * 8 + f;
        if (!b[s1]) {
          this.addPawn(out, s, s1, p, r1 === promoRow, '', '');
          if (r === start && !b[s1 + d * 8]) out.push({ from: s, to: s1 + d * 8, piece: p, flags: 'b', captured: '', promotion: '' });
        }
        for (const df of [-1, 1]) {
          const nf = f + df;
          if (nf < 0 || nf > 7) continue;
          const t2 = r1 * 8 + nf;
          if (b[t2] && colorOf(b[t2]) === them) this.addPawn(out, s, t2, p, r1 === promoRow, 'c', b[t2]);
          else if (t2 === this.ep && !b[t2]) out.push({ from: s, to: t2, piece: p, flags: 'e', captured: us === 'w' ? 'p' : 'P', promotion: '' });
        }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, df] of t === 'n' ? KN : KG) {
          const nr = r + dr, nf = f + df;
          if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
          const to = nr * 8 + nf, tp = b[to];
          if (!tp) out.push({ from: s, to, piece: p, flags: '', captured: '', promotion: '' });
          else if (colorOf(tp) === them) out.push({ from: s, to, piece: p, flags: 'c', captured: tp, promotion: '' });
        }
        if (t === 'k') this.addCastles(out, s, p, us, them);
      } else {
        const dirs = t === 'b' ? DG : t === 'r' ? OR : [...DG, ...OR];
        for (const [dr, df] of dirs) {
          let nr = r + dr, nf = f + df;
          while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
            const to = nr * 8 + nf, tp = b[to];
            if (!tp) out.push({ from: s, to, piece: p, flags: '', captured: '', promotion: '' });
            else {
              if (colorOf(tp) === them) out.push({ from: s, to, piece: p, flags: 'c', captured: tp, promotion: '' });
              break;
            }
            nr += dr; nf += df;
          }
        }
      }
    }
    return out;
  }

  addPawn(out, from, to, piece, promo, flags, captured) {
    if (promo) for (const pr of ['q', 'r', 'b', 'n']) out.push({ from, to, piece, flags, captured, promotion: pr });
    else out.push({ from, to, piece, flags, captured, promotion: '' });
  }

  addCastles(out, s, p, us, them) {
    const b = this.b;
    const home = us === 'w' ? 60 : 4;
    if (s !== home) return;
    const ks = us === 'w' ? 'K' : 'k', qs = us === 'w' ? 'Q' : 'q', rook = us === 'w' ? 'R' : 'r';
    if (this.castling.includes(ks) && b[home + 3] === rook && !b[home + 1] && !b[home + 2]
      && !this.isAttacked(home, them) && !this.isAttacked(home + 1, them) && !this.isAttacked(home + 2, them)) {
      out.push({ from: s, to: home + 2, piece: p, flags: 'k', captured: '', promotion: '' });
    }
    if (this.castling.includes(qs) && b[home - 4] === rook && !b[home - 1] && !b[home - 2] && !b[home - 3]
      && !this.isAttacked(home, them) && !this.isAttacked(home - 1, them) && !this.isAttacked(home - 2, them)) {
      out.push({ from: s, to: home - 2, piece: p, flags: 'q', captured: '', promotion: '' });
    }
  }

  make(m) {
    const us = this.turn, b = this.b;
    const u = { m, castling: this.castling, ep: this.ep, half: this.half, full: this.full, capSq: -1, capPiece: '' };
    b[m.from] = '';
    let placed = m.piece;
    if (m.promotion) placed = us === 'w' ? m.promotion.toUpperCase() : m.promotion;
    if (m.flags === 'e') {
      u.capSq = m.to + (us === 'w' ? 8 : -8);
      u.capPiece = b[u.capSq];
      b[u.capSq] = '';
    } else if (b[m.to]) {
      u.capSq = m.to;
      u.capPiece = b[m.to];
    }
    b[m.to] = placed;
    if (m.flags === 'k') { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = ''; }
    else if (m.flags === 'q') { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = ''; }
    for (const sq of [m.from, m.to]) {
      const mask = RIGHTS_MASK[sq];
      if (mask) for (const ch of mask) this.castling = this.castling.replace(ch, '');
    }
    this.ep = m.flags === 'b' ? (m.from + m.to) / 2 : -1;
    this.half = m.piece.toLowerCase() === 'p' || u.capSq >= 0 ? 0 : this.half + 1;
    if (us === 'b') this.full++;
    this.turn = us === 'w' ? 'b' : 'w';
    return u;
  }

  unmake(u) {
    const m = u.m, b = this.b;
    this.turn = this.turn === 'w' ? 'b' : 'w';
    const us = this.turn;
    this.castling = u.castling; this.ep = u.ep; this.half = u.half; this.full = u.full;
    b[m.from] = m.piece;
    b[m.to] = '';
    if (m.flags === 'k') { b[m.to + 1] = b[m.to - 1]; b[m.to - 1] = ''; }
    else if (m.flags === 'q') { b[m.to - 2] = b[m.to + 1]; b[m.to + 1] = ''; }
    if (u.capSq >= 0) b[u.capSq] = u.capPiece;
    void us;
  }

  legal() {
    const us = this.turn, out = [];
    for (const m of this.pseudo()) {
      const u = this.make(m);
      const k = m.piece.toLowerCase() === 'k' ? m.to : this.kingSq(us);
      const ok = k >= 0 && !this.isAttacked(k, this.turn);
      this.unmake(u);
      if (ok) out.push(m);
    }
    return out;
  }

  /** Legal moves as {from,to,promotion?,san?} using algebraic square names. */
  moves({ square } = {}) {
    let l = this.legal();
    if (square) { const s = sqIndex(square); l = l.filter((m) => m.from === s); }
    return l.map((m) => ({ from: sqName(m.from), to: sqName(m.to), promotion: m.promotion || undefined, flags: m.flags, captured: m.captured || undefined }));
  }

  sanOf(m, legal) {
    let s;
    if (m.flags === 'k') s = 'O-O';
    else if (m.flags === 'q') s = 'O-O-O';
    else {
      const t = m.piece.toUpperCase();
      s = '';
      if (t !== 'P') {
        s = t;
        const others = legal.filter((o) => o !== m && o.piece === m.piece && o.to === m.to);
        if (others.length) {
          const sameFile = others.some((o) => (o.from & 7) === (m.from & 7));
          const sameRank = others.some((o) => (o.from >> 3) === (m.from >> 3));
          if (!sameFile) s += FILES[m.from & 7];
          else if (!sameRank) s += 8 - (m.from >> 3);
          else s += sqName(m.from);
        }
      }
      if (m.captured) { if (t === 'P') s += FILES[m.from & 7]; s += 'x'; }
      s += sqName(m.to);
      if (m.promotion) s += '=' + m.promotion.toUpperCase();
    }
    const u = this.make(m);
    const chk = this.inCheck();
    const any = chk ? this.legal().length > 0 : false;
    this.unmake(u);
    if (chk) s += any ? '+' : '#';
    return s;
  }

  /**
   * Play a move. Returns a rich result object or null when illegal.
   * A promotion move without a valid `promotion` letter is rejected.
   */
  move({ from, to, promotion } = {}) {
    if (typeof from !== 'string' || typeof to !== 'string') return null;
    if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) return null;
    const f = sqIndex(from), t = sqIndex(to);
    const legal = this.legal();
    const cands = legal.filter((m) => m.from === f && m.to === t);
    if (!cands.length) return null;
    let m;
    if (cands[0].promotion) {
      const pr = String(promotion || '').toLowerCase();
      m = cands.find((c) => c.promotion === pr);
      if (!m) return null;
    } else m = cands[0];
    const san = this.sanOf(m, legal);
    const color = this.turn;
    this.make(m);
    this.keys.push(this.posKey());
    const res = {
      from, to, san, color,
      piece: m.piece.toLowerCase(),
      captured: m.captured ? m.captured.toLowerCase() : null,
      capturedSquare: m.captured ? (m.flags === 'e' ? sqName(m.to + (color === 'w' ? 8 : -8)) : to) : null,
      enPassant: m.flags === 'e',
      castle: m.flags === 'k' || m.flags === 'q' ? m.flags : null,
      promotion: m.promotion || null,
      double: m.flags === 'b',
      rook: null,
    };
    if (res.castle === 'k') res.rook = { from: sqName(m.to + 1), to: sqName(m.to - 1) };
    if (res.castle === 'q') res.rook = { from: sqName(m.to - 2), to: sqName(m.to + 1) };
    this.history.push(res);
    return res;
  }

  // ---- game status -----------------------------------------------------
  isInsufficientMaterial() {
    const minors = [];
    for (let i = 0; i < 64; i++) {
      const p = this.b[i];
      if (!p) continue;
      const t = p.toLowerCase();
      if (t === 'k') continue;
      if (t === 'p' || t === 'r' || t === 'q') return false;
      minors.push({ t, c: colorOf(p), sq: ((i >> 3) + (i & 7)) & 1 });
    }
    if (minors.length <= 1) return true;
    if (minors.every((x) => x.t === 'b') && minors.every((x) => x.sq === minors[0].sq)) return true; // same-colour bishops only
    return false;
  }

  isThreefold() {
    const k = this.keys[this.keys.length - 1];
    let n = 0;
    for (const x of this.keys) if (x === k) n++;
    return n >= 3;
  }

  status() {
    const check = this.inCheck();
    const legal = this.legal();
    if (!legal.length) {
      if (check) return { over: true, check: true, reason: 'checkmate', result: this.turn === 'w' ? '0-1' : '1-0', winner: this.turn === 'w' ? 'b' : 'w' };
      return { over: true, check: false, reason: 'stalemate', result: '1/2-1/2', winner: null };
    }
    if (this.isInsufficientMaterial()) return { over: true, check, reason: 'insufficient', result: '1/2-1/2', winner: null };
    if (this.isThreefold()) return { over: true, check, reason: 'threefold', result: '1/2-1/2', winner: null };
    if (this.half >= 100) return { over: true, check, reason: 'fifty', result: '1/2-1/2', winner: null };
    return { over: false, check, reason: null, result: '*', winner: null };
  }

  perft(depth) {
    if (depth === 0) return 1;
    let n = 0;
    for (const m of this.pseudo()) {
      const us = this.turn;
      const u = this.make(m);
      const k = m.piece.toLowerCase() === 'k' ? m.to : this.kingSq(us);
      if (!this.isAttacked(k, this.turn)) n += depth === 1 ? 1 : this.perft(depth - 1);
      this.unmake(u);
    }
    return n;
  }
}
