import { h } from '../ui.js';
import { spriteHTML } from '../sprites.js';
import { sfx } from '../audio.js';
import { castGrid, rulesBlock } from './howto.js';

export function MainMenu(root, { go }) {
  const btn = (label, sub, onclick, cls = '') => h('button', { class: `menu-btn ${cls}`, onclick: () => { sfx.click(); onclick(); } }, h('span', { class: 'mb-l' }, label), h('span', { class: 'mb-s' }, sub));
  const cast = [
    ['w', 'p', ''], ['w', 'r', ''], ['w', 'b', ''], ['w', 'n', 'x'], ['w', 'k', ''], ['w', 'q', ''],
    ['b', 'p', ''], ['b', 'r', ''], ['b', 'b', ''], ['b', 'n', ''], ['b', 'k', ''], ['b', 'q', ''],
  ];
  const parade = h('div', { class: 'parade', 'aria-hidden': 'true' }, cast.map(([c, t, v], i) => h('div', { class: `pc ${c === 'w' ? 'pw' : 'pb'}`, style: { '--d': `${i * 0.18}s` }, html: spriteHTML(c, t, v) })));
  const title = h('h1', { class: 'logo', 'aria-label': 'CHESSMERS' }, [...'CHESSMERS'].map((ch, i) => h('span', { style: { '--i': i } }, ch)));
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });

  const step = (n, t, d) => h('div', { class: 'step' }, h('div', { class: 'step-n' }, n), h('div', {}, h('div', { class: 'step-t' }, t), h('div', { class: 'step-d' }, d)));

  root.replaceChildren(h('div', { class: 'menu landing' },
    h('div', { class: 'menu-bg' }),
    h('section', { class: 'hero' },
      h('div', { class: 'menu-inner' },
        title,
        h('div', { class: 'tagline' }, 'Chess, but everyone has opinions.'),
        parade,
        h('nav', { class: 'menu-btns', 'aria-label': 'Main menu' },
          btn('PLAY LOCAL', 'Two players, one screen', () => go('/local'), 'primary'),
          btn('PLAY ONLINE', 'Private lobby with a shareable link', () => go('/online')),
          btn('HOW TO PLAY', 'Rules, the cast and their catchphrases', () => scrollTo('how')),
          btn('SETTINGS', 'Sound, animation speed, board', () => go('/settings'))),
        h('button', { class: 'scroll-hint', onclick: () => scrollTo('how'), 'aria-label': 'Scroll to how to play' }, 'Meet the cast \u2193'))),
    h('section', { class: 'section', id: 'how' },
      h('h2', { class: 'sec-title' }, 'How to Play'),
      h('div', { class: 'steps' },
        step('1', 'Pick a mode', 'Play Local to share one screen, or Play Online to challenge a friend anywhere.'),
        step('2', 'Send the link', 'Online, you get a private lobby link. Send it to a friend; they join as Black automatically.'),
        step('3', 'Win by checkmate', 'Normal chess rules. Every capture triggers a cutscene starring the piece that took.')),
      rulesBlock()),
    h('section', { class: 'section', id: 'cast' },
      h('h2', { class: 'sec-title' }, 'Meet the Cast'),
      h('p', { class: 'sec-lead' }, 'Twelve characters. Twelve ways to lose a pawn.'),
      castGrid(),
      h('div', { class: 'cta' },
        h('button', { class: 'btn primary big', onclick: () => go('/online') }, 'Play online with a friend'),
        h('button', { class: 'btn big', onclick: () => go('/local') }, 'Play local'))),
    h('footer', { class: 'site-foot' }, 'CHESSMERS \u00b7 Full standard chess rules \u00b7 Every capture has a cutscene')));
  return { destroy() { root.innerHTML = ''; } };
}
