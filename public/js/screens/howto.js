import { h } from '../ui.js';
import { spriteHTML, CHARACTERS } from '../sprites.js';
import { DIALOGUE } from '../dialogue.js';

const ORDER = [['w', 'k'], ['w', 'q'], ['w', 'r'], ['w', 'b'], ['w', 'n'], ['w', 'p'], ['b', 'k'], ['b', 'q'], ['b', 'r'], ['b', 'b'], ['b', 'n'], ['b', 'p']];
const ROLE = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
const CAPTURE = {
  wp: 'Marches up, raises its syringe sword and jabs.', wr: 'Pulls out a thumb tack and pokes.', wb: 'Spins in for the kill.',
  wn: 'Hops over and stomps.', wk: 'Flexes, shockwave, victim launched.', wq: 'Winds up and punches.',
  bp: 'Pops a propeller and flies in.', br: 'Shoulder-charges.', bb: 'Lunges and chomps.', bn: 'Jingles, then leaps.',
  bk: 'Scoots over and belly-slams.', bq: 'Goo erupts, claws slash, victim melts.',
};

export function castGrid() {
  return h('div', { class: 'cast-grid' }, ORDER.map(([c, t]) => {
    const key = c + t, ch = CHARACTERS[key], line = DIALOGUE[key];
    return h('div', { class: `cast-card ${c === 'w' ? 'cw' : 'cb'}` },
      h('div', { class: 'cast-art', html: spriteHTML(c, t, t === 'n' && c === 'w' ? 'x' : '') }),
      h('div', { class: 'cast-txt' },
        h('div', { class: 'cast-role' }, `${c === 'w' ? 'White' : 'Black'} ${ROLE[t]}`),
        h('div', { class: 'cast-name' }, ch.name),
        h('div', { class: 'cast-blurb' }, ch.blurb),
        h('div', { class: 'cast-cap' }, line ? h('span', { class: 'cast-say' }, `“${line}”`) : null, ' ', CAPTURE[key])));
  }));
}

export function rulesBlock() {
  return h('div', { class: 'howto-rules' },
    h('p', {}, h('b', {}, 'It is chess. '), 'Standard rules: castling, en passant, promotion, check, checkmate, stalemate, threefold repetition, the fifty-move rule and insufficient material are all enforced.'),
    h('p', {}, h('b', {}, 'Moving. '), 'Tap a piece of your colour to see its legal moves (dots), then tap a destination. Tap the piece again to deselect. Captures show a ring on the target square.'),
    h('p', {}, h('b', {}, 'Captures are cutscenes. '), 'Each character has its own capture animation and catchphrase. Input is locked until it finishes.'),
    h('p', {}, h('b', {}, 'Online. '), 'Create a lobby, copy the link and send it to a friend. You play White; they join as Black. If either of you drops, just reopen the link on the same device to rejoin where you left off.'));
}

export function HowToPlay(root, { go }) {
  root.replaceChildren(h('div', { class: 'page wide' }, h('div', { class: 'page-card' },
    h('h1', {}, 'How to Play'), rulesBlock(),
    h('h2', {}, 'The Cast'), castGrid(),
    h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => go('/') }, '\u2039 Back to menu')))));
  return { destroy() { root.innerHTML = ''; } };
}
