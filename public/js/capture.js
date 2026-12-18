// Capture animations. One choreography per character (12 total), all built on the
// small `Stage` toolkit below. A choreography is an async function that receives a Stage
// and must leave the attacker on its destination square when it returns.
//
// Timeline numbers are milliseconds at "normal" speed; Stage.t() scales them by the
// player's animation-speed setting. Every await is abort-safe: if the view is reset or
// destroyed mid-animation the stage goes "dead", all waits resolve instantly and the
// board is re-synchronised by GameView.settle().
import { DIALOGUE } from './dialogue.js';
import { sfx } from './audio.js';

const tr = (p) => `translate(${p.c * 100}%, ${p.r * 100}%)`;

export const FX = {
  syringe: `<svg viewBox="0 0 100 100"><g stroke="#2a1810" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><line x1="66" y1="50" x2="97" y2="50" stroke="#dfe6ea" stroke-width="3"/><rect x="28" y="41" width="38" height="18" rx="3" fill="#eaf6fb"/><rect x="31" y="44.5" width="25" height="11" fill="#ff5a7a" stroke="none"/><path d="M38 41v5M46 41v5" stroke-width="1.4"/><rect x="14" y="47.5" width="14" height="5" fill="#9aa7ad"/><rect x="8" y="39" width="6" height="22" rx="3" fill="#cfd8dc"/></g></svg>`,
  tack: `<svg viewBox="0 0 100 100"><g stroke="#2a1810" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"><polygon points="46,47 96,50 46,53" fill="#dfe6ea"/><rect x="32" y="41" width="15" height="18" rx="2.5" fill="#c62828"/><ellipse cx="26" cy="50" rx="7" ry="22" fill="#e53935"/><path d="M23 38q-2 8 0 14" stroke="#ffb3b0" stroke-width="2.4" fill="none"/></g></svg>`,
  prop: `<svg viewBox="0 0 100 60" overflow="visible"><g stroke="#2a1810" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M30 56 Q50 36 70 56Z" fill="#e53935"/><rect x="47" y="30" width="6" height="14" fill="#555"/><circle cx="50" cy="45" r="0" /></g><g class="blades"><ellipse cx="50" cy="28" rx="44" ry="5.5" fill="#f2c94c" stroke="#2a1810" stroke-width="2.2"/></g><circle cx="50" cy="28" r="3.4" fill="#2a1810"/></svg>`,
  pow: `<svg viewBox="0 0 100 100"><polygon points="50,2 61,30 92,20 72,45 98,62 66,64 70,96 50,74 30,96 34,64 2,62 28,45 8,20 39,30" fill="#ffd93b" stroke="#2a1810" stroke-width="3" stroke-linejoin="round"/><text x="50" y="58" font-family="Impact,Arial Black,sans-serif" font-size="25" text-anchor="middle" fill="#d1352b" stroke="#2a1810" stroke-width="1.6" paint-order="stroke">POW!</text></svg>`,
  slash: `<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round"><g stroke="#2a1810" stroke-width="9"><path d="M20 8 L58 92"/><path d="M42 4 L80 88"/><path d="M64 2 L98 80"/></g><g stroke="#a6ff3c" stroke-width="5"><path d="M20 8 L58 92"/><path d="M42 4 L80 88"/><path d="M64 2 L98 80"/></g></g></svg>`,
  star: `<svg viewBox="0 0 100 100"><path d="M50 4 L61 38 L96 38 L68 59 L79 94 L50 73 L21 94 L32 59 L4 38 L39 38Z" fill="#fff4a8" stroke="#e0a800" stroke-width="5" stroke-linejoin="round"/></svg>`,
  goo: `<svg viewBox="0 0 100 100"><path d="M50 14 C74 14 90 38 84 62 C80 82 62 92 50 90 C34 92 18 80 16 60 C14 36 28 14 50 14Z" fill="#a6ff3c" stroke="#2a1810" stroke-width="4"/><ellipse cx="38" cy="38" rx="9" ry="6" fill="#e6ffb4" opacity=".8"/></svg>`,
};

export class Stage {
  constructor(view, o) {
    Object.assign(this, o); // a, v (piece records {el, ...}), A0, V, D (board coords {c,r}), key, plan
    this.view = view;
    this.gen = view.gen;
    this.speed = view.speed();
    this.layer = view.fxLayer;
    this.fxEls = [];
    this.loops = [];
    this.dx = this.V.c - this.A0.c;
    this.dy = this.V.r - this.A0.r;
    const L = Math.hypot(this.dx, this.dy) || 1;
    this.ux = this.dx / L; this.uy = this.dy / L;
    this.angle = (Math.atan2(this.dy, this.dx) * 180) / Math.PI;
  }
  get dead() { return this.view.gen !== this.gen; }
  t(ms) { return Math.max(24, ms / this.speed); }
  wait(ms) { return new Promise((r) => { if (this.dead) return r(); setTimeout(r, this.t(ms)); }); }
  at(f) { return { c: this.A0.c + this.dx * f, r: this.A0.r + this.dy * f }; }
  cur(piece) { return piece.el._pos; }
  spr(piece) { return piece.el.querySelector('.sprite'); }

  async A(el, frames, ms, { easing = 'ease-out', fill = 'none', iterations = 1 } = {}) {
    if (this.dead || !el?.isConnected) return null;
    const a = el.animate(frames, { duration: this.t(ms), easing, fill, iterations });
    try { await a.finished; } catch { /* cancelled */ }
    return a;
  }
  loop(el, frames, ms) {
    if (this.dead || !el) return null;
    const a = el.animate(frames, { duration: this.t(ms), iterations: Infinity, easing: 'linear' });
    this.loops.push(a);
    return a;
  }

  /** Slide a piece element to board position `to`. Optionally hop (lift) / spin the sprite. */
  async moveTo(piece, to, ms, { easing = 'cubic-bezier(.3,.7,.3,1)', lift = 0, spin = 0, squash = false } = {}) {
    const el = piece.el;
    if (this.dead) return;
    const from = el._pos;
    const anims = [];
    anims.push(el.animate([{ transform: tr(from) }, { transform: tr(to) }], { duration: this.t(ms), easing, fill: 'forwards' }));
    const sp = this.spr(piece);
    if (lift || spin || squash) {
      const f = [
        { transform: 'translateY(0) rotate(0deg) scale(1,1)' },
        { transform: `translateY(${-lift * 100}%) rotate(${spin / 2}deg) scale(${squash ? '.9,1.15' : '1,1'})`, offset: 0.5 },
        { transform: `translateY(0) rotate(${spin}deg) scale(${squash ? '1.15,.85' : '1,1'})`, offset: 0.92 },
        { transform: `translateY(0) rotate(${spin}deg) scale(1,1)` },
      ];
      anims.push(sp.animate(f, { duration: this.t(ms), easing: 'ease-in-out' }));
    }
    try { await anims[0].finished; } catch { /* cancelled */ }
    if (this.dead) return;
    el._pos = to;
    el.style.transform = tr(to);
    anims.forEach((x) => { try { x.cancel(); } catch { /* */ } });
  }
  finish(ms, opts) { return this.moveTo(this.a, this.D, ms, opts); }

  fx(html, pos, { size = 1, cls = '' } = {}) {
    const d = document.createElement('div');
    d.className = `fx-item ${cls}`;
    d.innerHTML = html;
    d.style.cssText = `left:${(pos.c + 0.5 - size / 2) * 12.5}%;top:${(pos.r + 0.5 - size / 2) * 12.5}%;width:${size * 12.5}%;height:${size * 12.5}%`;
    this.layer.appendChild(d);
    this.fxEls.push(d);
    return d;
  }
  attach(piece, html, cls = '') {
    const d = document.createElement('div');
    d.className = `attach ${cls}`;
    d.innerHTML = html;
    this.spr(piece).appendChild(d);
    this.fxEls.push(d);
    return d;
  }
  fadeOut(el, ms = 140) { return this.A(el, [{ opacity: 1 }, { opacity: 0 }], ms, { fill: 'forwards' }); }

  burst(pos, { colors = ['#fff', '#ffd93b', '#ff7a59'], n = 9, dist = 0.7, size = 0.14, ms = 380 } = {}) {
    for (let i = 0; i < n; i++) {
      const p = this.fx('', pos, { size, cls: 'particle' });
      p.style.background = colors[i % colors.length];
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = dist * (0.7 + Math.random() * 0.6);
      this.A(p, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * d * 100 / size}%, ${Math.sin(ang) * d * 100 / size}%) scale(.2)`, opacity: 0 }], ms, { fill: 'forwards' });
    }
  }
  ring(pos, colors, ms = 520) {
    colors.forEach((c, i) => {
      const r = this.fx('', pos, { size: 1, cls: 'ring' });
      r.style.borderColor = c;
      setTimeout(() => this.A(r, [{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(2.3)', opacity: 0 }], ms, { fill: 'forwards' }), this.t(i * 90));
    });
  }
  hit(pos = this.V, colors) { this.burst(pos, colors ? { colors } : undefined); sfx.hit(); }
  shake(px = 5, ms = 260) {
    this.A(this.view.boardEl, [{ transform: 'translate(0,0)' }, { transform: `translate(${px}px,${-px}px)` }, { transform: `translate(${-px}px,${px * 0.6}px)` }, { transform: `translate(${px * 0.6}px,${px * 0.4}px)` }, { transform: 'translate(0,0)' }], ms, { easing: 'linear' });
  }

  say(text, { big = false } = {}) {
    if (!text) return null;
    const b = document.createElement('div');
    b.className = `bubble${big ? ' big' : ''}`;
    b.textContent = text;
    b.setAttribute('role', 'status');
    this.layer.appendChild(b);
    const bw = this.layer.clientWidth, sq = bw / 8, p = this.cur(this.a);
    const below = p.r < 1.1;
    let x = (p.c + 0.5) * sq;
    const y = below ? (p.r + 1) * sq : p.r * sq;
    const w = b.offsetWidth;
    const cx = Math.min(Math.max(x, w / 2 + 4), bw - w / 2 - 4);
    b.classList.toggle('below', below);
    b.style.left = `${cx}px`;
    b.style.top = `${y}px`;
    b.style.setProperty('--tail', `${x - cx}px`);
    this.fxEls.push(b);
    b._t0 = performance.now();
    b.animate([{ transform: `translate(-50%, ${below ? '0' : '-100%'}) scale(.4)`, opacity: 0 }, { transform: `translate(-50%, ${below ? '0' : '-100%'}) scale(1.12)`, opacity: 1, offset: 0.7 }, { transform: `translate(-50%, ${below ? '0' : '-100%'}) scale(1)`, opacity: 1 }], { duration: this.t(220), easing: 'ease-out', fill: 'backwards' });
    sfx.babble(text, this.key);
    return b;
  }

  async defeat(kind, ms = 300) {
    const v = this.v;
    if (!v || this.dead) return;
    const sp = this.spr(v);
    const dx = this.ux * 100, dy = this.uy * 100;
    const K = {
      deflate: [{ transform: 'scale(1,1)', opacity: 1 }, { transform: 'scale(1.25,.8)', offset: 0.3 }, { transform: 'scale(.12,.12) rotate(25deg)', opacity: 0 }],
      pop: [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg) scale(1.05)', offset: 0.2 }, { transform: 'rotate(10deg) scale(1.1)', offset: 0.4 }, { transform: 'rotate(-8deg) scale(1.25)', offset: 0.65 }, { transform: 'scale(1.8)', opacity: 0 }],
      stomp: [{ transform: 'scale(1,1)' }, { transform: 'scale(1.3,.2)', offset: 0.35 }, { transform: 'scale(1.6,.04)', opacity: 0 }],
      launch: [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 2.4}%,${dy * 2.4 - 70}%) rotate(560deg) scale(.5)`, opacity: 0 }],
      bowl: [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 1.5}%,${dy * 1.5}%) rotate(420deg) scale(.8)`, opacity: 0 }],
      gulp: [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${-dx * 0.55}%,${-dy * 0.55}%) scale(.08)`, opacity: 0 }],
      melt: [{ transform: 'scale(1,1)', filter: 'none' }, { transform: 'scale(1.1,.6)', filter: 'hue-rotate(85deg) saturate(2.4)', offset: 0.4 }, { transform: 'scale(1.5,.04)', filter: 'hue-rotate(85deg) saturate(2.4)', opacity: 0 }],
      sparkle: [{ transform: 'rotate(0) scale(1)', opacity: 1 }, { transform: 'rotate(320deg) scale(.08)', opacity: 0 }],
      poof: [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 0 }],
    };
    await this.A(sp, K[kind] || K.poof, ms, { fill: 'forwards', easing: kind === 'launch' || kind === 'bowl' ? 'ease-in' : 'ease-out' });
    if (v.el) v.el.style.visibility = 'hidden';
  }

  cleanup() {
    this.loops.forEach((l) => { try { l.cancel(); } catch { /* */ } });
    this.fxEls.forEach((e) => e.remove());
    this.fxEls = [];
  }
  async clearBubbles() {
    // dialogue must always be readable, even at the fastest animation speeds
    const first = this.fxEls.find((e) => e.classList.contains('bubble'));
    if (first && !this.dead) {
      const left = 850 - (performance.now() - first._t0);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
    }
    await Promise.all(this.fxEls.filter((e) => e.classList.contains('bubble')).map((b) => this.A(b, [{ opacity: 1 }, { opacity: 0 }], 160, { fill: 'forwards' })));
  }
}

// transform helper: translate(%) rotate(deg) scale
const T = (x = 0, y = 0, rot = 0, sc = 1) => `translate(${x}%,${y}%) rotate(${rot}deg) scale(${sc})`;

export const CAPTURE = {
  // WHITE PAWN: approach, raise syringe sword, jab, victim deflates, step in.
  async wp(s) {
    await s.moveTo(s.a, s.at(0.5), 250, { lift: 0.08 });
    const p = s.cur(s.a);
    const syr = s.fx(FX.syringe, p, { size: 1.5, cls: 'syr' });
    const base = [s.ux * 30, s.uy * 30];
    syr.style.transform = T(base[0], base[1], -70, 0.5);
    sfx.whoosh();
    await s.A(syr, [{ transform: T(base[0], base[1], -70, 0.5), opacity: 0 }, { transform: T(base[0], base[1], -115, 1.05), opacity: 1 }], 150, { fill: 'forwards' });
    await s.wait(60);
    await s.A(syr, [{ transform: T(base[0], base[1], -115, 1.05) }, { transform: T(base[0] + s.ux * 22, base[1] + s.uy * 22, s.angle, 1.05) }], 100, { easing: 'ease-in', fill: 'forwards' });
    s.hit(s.V, ['#ff5a7a', '#fff', '#ffd93b']);
    await s.defeat('deflate', 300);
    s.fadeOut(syr, 120);
    await s.finish(210);
  },

  // WHITE ROOK: "JURKE TIME!", produce a thumb tack, poke, victim pops.
  async wr(s) {
    s.say(DIALOGUE.wr);
    await s.wait(520);
    await s.moveTo(s.a, s.at(0.55), 200, { lift: 0.06 });
    const p = s.cur(s.a);
    const tack = s.fx(FX.tack, p, { size: 1 });
    const off = [s.ux * 28, s.uy * 28];
    await s.A(tack, [{ transform: T(off[0], off[1], s.angle, 0.1), opacity: 0 }, { transform: T(off[0], off[1], s.angle, 1.15), opacity: 1 }], 130, { fill: 'forwards' });
    await s.A(tack, [{ transform: T(off[0], off[1], s.angle, 1.15) }, { transform: T(off[0] + s.ux * 26, off[1] + s.uy * 26, s.angle, 1.15) }], 90, { easing: 'ease-in', fill: 'forwards' });
    s.hit(s.V, ['#fff', '#6cb4ff', '#ffd93b']);
    await s.defeat('pop', 240);
    s.fadeOut(tack, 100);
    await s.finish(170);
  },

  // WHITE BISHOP: "8/10", spinning dash, victim vanishes in sparkles.
  async wb(s) {
    s.say(DIALOGUE.wb);
    await s.wait(420);
    const trail = () => s.burst(s.cur(s.a), { colors: ['#ffd93b', '#20a99b', '#fff'], n: 5, dist: 0.35, size: 0.1, ms: 300 });
    trail();
    const mv = s.moveTo(s.a, s.D, 380, { spin: 540, easing: 'ease-in-out' });
    await s.wait(250);
    s.hit(s.V, ['#fff4a8', '#ffd93b', '#20a99b']);
    s.defeat('sparkle', 260);
    for (let i = 0; i < 3; i++) {
      const st = s.fx(FX.star, { c: s.V.c + (i - 1) * 0.35, r: s.V.r - 0.2 - i * 0.1 }, { size: 0.35 });
      s.A(st, [{ transform: 'scale(.2) rotate(0)', opacity: 1 }, { transform: 'scale(1) rotate(120deg)', opacity: 0 }], 420, { fill: 'forwards' });
    }
    await mv;
  },

  // WHITE KNIGHT: "FARM 12", farmer hops onto the square and stomps.
  async wn(s) {
    s.say(DIALOGUE.wn);
    await s.wait(430);
    const mv = s.moveTo(s.a, s.D, 400, { lift: 0.7, squash: true, easing: 'ease-in-out' });
    await s.wait(300);
    s.hit(s.V, ['#c9a36a', '#8a5a2b', '#fff']);
    s.defeat('stomp', 260);
    await mv;
    s.burst(s.D, { colors: ['#d9c8a0', '#bfa878'], n: 6, dist: 0.5, size: 0.16, ms: 320 });
  },

  // WHITE KING: huge "CZECHMATE!" bubble, flex pose, flag-coloured shockwave, victim blasted away.
  async wk(s) {
    s.say(DIALOGUE.wk, { big: true });
    const sp = s.spr(s.a);
    s.ring(s.cur(s.a), ['#ffffff', '#11457e', '#d7141a']);
    await s.A(sp, [{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.3 }, { transform: 'scale(1)', offset: 0.55 }, { transform: 'scale(1.18)', offset: 0.8 }, { transform: 'scale(1)' }], 620);
    await s.wait(180);
    const mv = s.moveTo(s.a, s.D, 250, { easing: 'ease-in' });
    await s.wait(190);
    s.hit(s.V, ['#fff', '#11457e', '#d7141a']);
    s.shake(5);
    s.defeat('launch', 320);
    await mv;
  },

  // WHITE QUEEN: "I WILL KNOCK YOU OUT!", wind-up, punch with POW, victim launched.
  async wq(s) {
    s.say(DIALOGUE.wq);
    await s.wait(620);
    await s.moveTo(s.a, s.at(0.6), 180, { lift: 0.05 });
    const sp = s.spr(s.a);
    await s.A(sp, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${-s.ux * 14}%,${-s.uy * 14}%) rotate(${-14 * Math.sign(s.ux || 1)}deg)` }], 130, { fill: 'forwards' });
    s.A(sp, [{ transform: `translate(${-s.ux * 14}%,${-s.uy * 14}%) rotate(${-14 * Math.sign(s.ux || 1)}deg)` }, { transform: `translate(${s.ux * 16}%,${s.uy * 16}%) rotate(${10 * Math.sign(s.ux || 1)}deg)`, offset: 0.4 }, { transform: 'translate(0,0) rotate(0)' }], 300);
    await s.wait(100);
    const pow = s.fx(FX.pow, { c: s.V.c, r: s.V.r - 0.15 }, { size: 1.25 });
    s.hit(s.V, ['#ffd93b', '#fff', '#ef3340']);
    s.shake(6, 220);
    s.A(pow, [{ transform: 'scale(.3) rotate(-12deg)', opacity: 1 }, { transform: 'scale(1) rotate(6deg)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.15) rotate(6deg)', opacity: 0 }], 460, { fill: 'forwards' });
    s.defeat('launch', 340);
    await s.wait(120);
    await s.finish(170);
  },

  // BLACK PAWN: propeller pops up, spins, pawn lifts off, flies over, victim vanishes, gentle landing.
  async bp(s) {
    const prop = s.attach(s.a, FX.prop, 'prop');
    const blades = prop.querySelector('.blades');
    s.A(prop, [{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 160, { fill: 'forwards' });
    sfx.whoosh();
    s.loop(blades, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12)' }, { transform: 'scaleX(1)' }], 110);
    s.loop(blades, [{ transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }], 60);
    await s.wait(220);
    const sp = s.spr(s.a);
    await s.A(sp, [{ transform: 'translateY(0)' }, { transform: 'translateY(-34%) rotate(-4deg)' }], 220, { fill: 'forwards', easing: 'ease-out' });
    const mv = s.moveTo(s.a, s.D, 360, { easing: 'ease-in-out' });
    const bob = s.A(sp, [{ transform: 'translateY(-34%) rotate(-4deg)' }, { transform: 'translateY(-42%) rotate(5deg)', offset: 0.5 }, { transform: 'translateY(-34%) rotate(-2deg)' }], 360, { fill: 'forwards', easing: 'ease-in-out' });
    await s.wait(270);
    s.hit(s.V, ['#fff', '#f2c94c', '#b4b8bd']);
    s.defeat('poof', 200);
    await Promise.all([mv, bob]);
    await s.A(sp, [{ transform: 'translateY(-34%)' }, { transform: 'translateY(0)' }], 260, { fill: 'forwards', easing: 'ease-in' });
    s.burst(s.D, { colors: ['#d9c8a0', '#fff'], n: 5, dist: 0.35, size: 0.1, ms: 260 });
    await s.A(prop, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.1)' }], 140, { fill: 'forwards' });
  },

  // BLACK ROOK: "I LOVE CHUZZ MACKEY!", shoulder charge that bowls the victim over.
  async br(s) {
    s.say(DIALOGUE.br);
    await s.wait(680);
    const sp = s.spr(s.a);
    await s.A(sp, [{ transform: 'scale(1,1)' }, { transform: `translate(${-s.ux * 12}%,${-s.uy * 12}%) scale(1.12,.88)` }], 140, { fill: 'forwards' });
    sfx.whoosh();
    const mv = s.moveTo(s.a, s.D, 240, { easing: 'ease-in' });
    s.A(sp, [{ transform: `translate(${-s.ux * 12}%,${-s.uy * 12}%) scale(1.12,.88)` }, { transform: `translate(${s.ux * 10}%,${s.uy * 10}%) scale(.92,1.08)` }, { transform: 'translate(0,0) scale(1,1)' }], 360, { easing: 'ease-out' });
    await s.wait(200);
    s.hit(s.V, ['#fff', '#009246', '#ce2b37']);
    s.shake(5);
    s.defeat('bowl', 280);
    await mv;
  },

  // BLACK BISHOP: "FEED ME!", plant rears back, lunges and chomps the victim.
  async bb(s) {
    s.say(DIALOGUE.bb);
    await s.wait(520);
    const sp = s.spr(s.a);
    await s.A(sp, [{ transform: 'scale(1,1) rotate(0)' }, { transform: `scale(.9,1.15) rotate(${-8 * Math.sign(s.ux || 1)}deg)` }], 150, { fill: 'forwards' });
    sfx.whoosh();
    s.moveTo(s.a, s.at(0.62), 150, { easing: 'ease-in' });
    s.A(sp, [{ transform: `scale(.9,1.15) rotate(${-8 * Math.sign(s.ux || 1)}deg)` }, { transform: 'scale(1.2,.85) rotate(0)', offset: 0.35 }, { transform: 'scale(.88,1.22)', offset: 0.55 }, { transform: 'scale(1.2,.85)', offset: 0.78 }, { transform: 'scale(1,1)' }], 470);
    await s.wait(190);
    s.hit(s.V, ['#b5f06a', '#fff', '#7a1f3d']);
    s.defeat('gulp', 260);
    await s.wait(240);
    await s.finish(150);
  },

  // BLACK KNIGHT: "O ALGO!", jingling shake, hop onto the square.
  async bn(s) {
    s.say(DIALOGUE.bn);
    await s.wait(420);
    const sp = s.spr(s.a);
    await s.A(sp, [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }], 260, { easing: 'linear' });
    for (let i = 0; i < 3; i++) {
      const st = s.fx(FX.star, { c: s.cur(s.a).c + (i - 1) * 0.5, r: s.cur(s.a).r - 0.1 }, { size: 0.28 });
      s.A(st, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1) rotate(90deg)', opacity: 0 }], 360, { fill: 'forwards' });
    }
    const mv = s.moveTo(s.a, s.D, 380, { lift: 0.75, spin: 360, easing: 'ease-in-out' });
    await s.wait(300);
    s.hit(s.V, ['#fff', '#e9c872', '#b98a2e']);
    s.defeat('stomp', 240);
    await mv;
  },

  // BLACK KING: "BUTSY BASH!", seated king scoots forward and belly-slams the victim flat.
  async bk(s) {
    s.say(DIALOGUE.bk, { big: true });
    await s.wait(640);
    const sp = s.spr(s.a);
    const wob = (ms) => s.A(sp, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.08,.9)', offset: 0.3 }, { transform: 'scale(.95,1.06)', offset: 0.65 }, { transform: 'scale(1,1)' }], ms);
    sfx.whoosh();
    wob(200);
    await s.moveTo(s.a, s.at(0.5), 200, { easing: 'ease-in-out' });
    wob(160);
    s.moveTo(s.a, s.at(0.85), 150, { easing: 'ease-in' });
    await s.A(sp, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.3,.78) translateY(4%)' }, { transform: 'scale(1,1)' }], 310);
    s.hit(s.V, ['#fff', '#d9651f', '#1f9bd1']);
    s.shake(8, 300);
    s.ring(s.V, ['#ffffff'], 380);
    s.defeat('stomp', 220);
    await s.wait(120);
    await s.finish(150);
  },

  // BLACK QUEEN: "ZOMBIE MODE!", goo erupts, lurching claw swipe, victim melts.
  async bq(s) {
    s.say(DIALOGUE.bq);
    await s.wait(540);
    const sp = s.spr(s.a);
    s.burst({ c: s.cur(s.a).c, r: s.cur(s.a).r + 0.3 }, { colors: ['#a6ff3c', '#6bd11a', '#e6ffb4'], n: 10, dist: 0.6, size: 0.15, ms: 450 });
    await s.A(sp, [{ transform: 'rotate(0) scale(1)', filter: 'none' }, { transform: 'rotate(-6deg) scale(1.1)', filter: 'brightness(1.3) saturate(1.6)' }, { transform: 'rotate(5deg) scale(1.05)', filter: 'brightness(1.2) saturate(1.5)' }, { transform: 'rotate(0) scale(1)', filter: 'none' }], 260);
    s.moveTo(s.a, s.at(0.7), 230, { easing: 'ease-in', squash: true });
    await s.wait(190);
    const sl = s.fx(FX.slash, s.V, { size: 1.15 });
    s.A(sl, [{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(1)', opacity: 0 }], 340, { fill: 'forwards' });
    s.hit(s.V, ['#a6ff3c', '#6bd11a', '#fff']);
    const puddle = s.fx(FX.goo, s.V, { size: 0.9, cls: 'puddle' });
    s.A(puddle, [{ transform: 'scale(.1,.05)', opacity: 0 }, { transform: 'scale(1,.35) translateY(120%)', opacity: 0.9 }], 380, { fill: 'forwards' });
    await s.defeat('melt', 320);
    await s.finish(150);
    s.fadeOut(puddle, 180);
  },
};

export async function playCapture(stage) {
  const fn = CAPTURE[stage.key];
  try {
    await fn(stage);
    await stage.clearBubbles();
  } finally {
    stage.cleanup();
  }
}
