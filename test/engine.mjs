import { Chess } from '../public/js/chess.js';

let fail = 0, n = 0;
const eq = (name, got, want) => {
  n++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { fail++; console.log(`FAIL  ${name}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`); }
  else console.log(`PASS  ${name}`);
};
const play = (g, list) => list.map((s) => {
  const [from, to, promotion] = [s.slice(0, 2), s.slice(2, 4), s[4]];
  return g.move({ from, to, promotion });
});

// Fool's mate
{
  const g = new Chess();
  const r = play(g, ['f2f3', 'e7e5', 'g2g4', 'd8h4']);
  eq('fool\'s mate SAN', r.map((x) => x.san), ['f3', 'e5', 'g4', 'Qh4#']);
  const s = g.status();
  eq('fool\'s mate status', [s.over, s.reason, s.result, s.winner], [true, 'checkmate', '0-1', 'b']);
}
// Scholar's mate
{
  const g = new Chess();
  play(g, ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7']);
  const s = g.status();
  eq('scholar\'s mate', [s.over, s.reason, s.winner], [true, 'checkmate', 'w']);
}
// Illegal moves
{
  const g = new Chess();
  eq('pawn can\'t jump 3', g.move({ from: 'e2', to: 'e5' }), null);
  eq('can\'t move black on white turn', g.move({ from: 'e7', to: 'e5' }), null);
  eq('knight onto own pawn', g.move({ from: 'g1', to: 'e2' }), null);
  eq('garbage input', g.move({ from: 'z9', to: 'a1' }), null);
  eq('legal move count at start', g.moves().length, 20);
}
// Castling both sides, and castling through check forbidden
{
  const g = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const k = g.move({ from: 'e1', to: 'g1' });
  eq('white O-O', [k.san, k.castle, k.rook], ['O-O', 'k', { from: 'h1', to: 'f1' }]);
  const q = g.move({ from: 'e8', to: 'c8' });
  eq('black O-O-O', [q.san, q.castle, q.rook], ['O-O-O', 'q', { from: 'a8', to: 'd8' }]);
  eq('rook relocated', [g.get('f1'), g.get('d8'), g.get('h1'), g.get('a8')], ['R', 'r', null, null]);
  const h = new Chess('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1');
  eq('no castling through attacked f1', h.moves({ square: 'e1' }).some((m) => m.to === 'g1'), false);
  eq('queenside still ok', h.moves({ square: 'e1' }).some((m) => m.to === 'c1'), true);
  const c = new Chess('4k3/8/8/8/8/8/4r3/R3K2R w KQ - 0 1');
  eq('no castling out of check', c.moves({ square: 'e1' }).some((m) => Math.abs((m.to.charCodeAt(0)) - 101) === 2), false);
}
// Castling rights lost after rook moves
{
  const g = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  play(g, ['h1h2', 'a8a7', 'h2h1', 'a7a8']);
  eq('K right lost after rook move', g.castling.includes('K'), false);
  eq('Q right kept', g.castling.includes('Q'), true);
}
// En passant
{
  const g = new Chess();
  play(g, ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  const r = g.move({ from: 'e5', to: 'd6' });
  eq('en passant result', [r.san, r.enPassant, r.captured, r.capturedSquare], ['exd6', true, 'p', 'd5']);
  eq('ep pawn removed', g.get('d5'), null);
  const h = new Chess();
  play(h, ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'h2h3', 'a6a5']);
  eq('ep expires after one move', h.move({ from: 'e5', to: 'd6' }), null);
}
// Promotion
{
  const g = new Chess('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  eq('promotion needs a piece', g.move({ from: 'a7', to: 'a8' }), null);
  eq('promotion to king illegal', g.move({ from: 'a7', to: 'a8', promotion: 'k' }), null);
  const r = g.move({ from: 'a7', to: 'a8', promotion: 'n' });
  eq('underpromotion', [r.san, r.promotion, g.get('a8')], ['a8=N', 'n', 'N']);
  const h = new Chess('7k/P7/8/8/8/8/8/K7 w - - 0 1');
  const q = h.move({ from: 'a7', to: 'a8', promotion: 'q' });
  eq('promotion with check SAN', q.san, 'a8=Q+');
}
// Stalemate
{
  const g = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  const s = g.status();
  eq('stalemate', [s.over, s.reason, s.result], [true, 'stalemate', '1/2-1/2']);
}
// Insufficient material
for (const [name, fen, want] of [
  ['K v K', '8/8/4k3/8/8/3K4/8/8 w - - 0 1', true],
  ['K+B v K', '8/8/4k3/8/8/3KB3/8/8 w - - 0 1', true],
  ['K+N v K', '8/8/4k3/8/8/3KN3/8/8 w - - 0 1', true],
  ['K+B v K+B same colour', '8/8/4kb2/8/8/3KB3/8/8 w - - 0 1', true],
  ['K+B v K+B opposite colour', '8/8/4k1b1/8/8/3KB3/8/8 w - - 0 1', false],
  ['K+R v K', '8/8/4k3/8/8/3KR3/8/8 w - - 0 1', false],
  ['K+P v K', '8/8/4k3/8/8/3KP3/8/8 w - - 0 1', false],
]) eq(`insufficient: ${name}`, new Chess(fen).isInsufficientMaterial(), want);
// Threefold repetition
{
  const g = new Chess();
  play(g, ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1']);
  eq('not yet drawn', g.status().over, false);
  play(g, ['f6g8']);
  const s = g.status();
  eq('threefold', [s.over, s.reason], [true, 'threefold']);
}
// Fifty-move rule
{
  const g = new Chess('4k3/8/8/8/8/8/R7/4K3 w - - 99 80');
  eq('99 halfmoves not drawn', g.status().over, false);
  g.move({ from: 'a2', to: 'a3' });
  const s = g.status();
  eq('fifty-move draw', [s.over, s.reason], [true, 'fifty']);
}
// Check flag, pins
{
  const g = new Chess('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1');
  eq('check detected', g.status().check, true);
  const p = new Chess('4k3/4r3/8/8/8/8/4B3/4K3 w - - 0 1');
  eq('pinned bishop has no moves', p.moves({ square: 'e2' }).length, 0);
}
// SAN disambiguation
{
  const g = new Chess('4k3/8/8/8/8/4K3/8/R6R w - - 0 1');
  eq('rook disambiguation', g.move({ from: 'a1', to: 'd1' }).san, 'Rad1');
}
// FEN round trip
{
  const f = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2';
  eq('fen round-trip', new Chess(f).fen(), f);
}

console.log(`\n${n - fail}/${n} engine checks passed`);
if (fail) process.exit(1);
