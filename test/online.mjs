// End-to-end test of the multiplayer server using two real HTTP/SSE clients.
import { createServer } from '../server.js';

let fail = 0, n = 0;
const check = (name, cond, extra = '') => {
  n++;
  if (!cond) { fail++; console.log(`FAIL  ${name} ${extra}`); } else console.log(`PASS  ${name}`);
};

const server = createServer();
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const post = async (url, body) => {
  const r = await fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};

// Minimal SSE client over fetch streaming
function sseClient(url) {
  const events = [];
  const waiters = [];
  const ac = new AbortController();
  const done = (async () => {
    try {
      const r = await fetch(base + url, { signal: ac.signal });
      const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
          let ev = 'message', data = '';
          for (const line of chunk.split('\n')) {
            if (line.startsWith('event: ')) ev = line.slice(7);
            else if (line.startsWith('data: ')) data += line.slice(6);
          }
          if (data) { const e = { event: ev, data: JSON.parse(data) }; events.push(e); waiters.splice(0).forEach((w) => w()); }
        }
      }
    } catch { /* aborted */ }
  })();
  const waitFor = async (pred, ms = 3000) => {
    const t0 = Date.now();
    for (;;) {
      const f = events.find(pred);
      if (f) return f;
      if (Date.now() - t0 > ms) return null;
      await new Promise((res) => { waiters.push(res); setTimeout(res, 50); });
    }
  };
  return { events, waitFor, close: () => ac.abort(), done };
}

// 1. create lobby
const c = await post('/api/lobbies');
check('create lobby returns id/token/white', c.status === 201 && c.body.id?.length === 8 && c.body.token && c.body.color === 'w');
const id = c.body.id, wTok = c.body.token;
const c2 = await post('/api/lobbies');
check('lobby ids are unique', c2.body.id !== id);

// 2. creator connects, sees state, opponent absent
const w = sseClient(`/api/lobbies/${id}/events?token=${wTok}`);
const s0 = await w.waitFor((e) => e.event === 'state');
check('creator gets initial state as white', s0?.data.you === 'w' && s0.data.ply === 0 && s0.data.presence.hasBlack === false);

// 3. moves before opponent joins are refused
check('cannot move before opponent joins', (await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'e2', to: 'e4', ply: 0 })).status === 409);

// 4. second player joins -> black
const j = await post(`/api/lobbies/${id}/join`);
check('joiner is black', j.status === 200 && j.body.color === 'b' && j.body.token);
const bTok = j.body.token;
const p1 = await w.waitFor((e) => e.event === 'presence' && e.data.hasBlack);
check('creator is told opponent joined', !!p1);
const b = sseClient(`/api/lobbies/${id}/events?token=${bTok}`);
const bs = await b.waitFor((e) => e.event === 'state');
check('black gets state as black', bs?.data.you === 'b');
const pw = await w.waitFor((e) => e.event === 'presence' && e.data.b === true);
check('white sees black online', !!pw);

// 5. third player rejected; stranger can't open event stream
check('third player rejected', (await post(`/api/lobbies/${id}/join`)).status === 409);
check('bad token rejected on events', (await fetch(`${base}/api/lobbies/${id}/events?token=nope`)).status === 403);
check('unknown lobby 404', (await post('/api/lobbies/zzzzzzzz/join')).status === 404);

// 6. security: wrong colour / illegal / stale / garbage
check('black cannot move on white turn', (await post(`/api/lobbies/${id}/move`, { token: bTok, from: 'e7', to: 'e5', ply: 0 })).status === 409);
check('white cannot move black piece', (await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'e7', to: 'e5', ply: 0 })).status === 400);
check('illegal move rejected', (await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'e2', to: 'e5', ply: 0 })).status === 400);
check('garbage squares rejected', (await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'xx', to: '__', ply: 0 })).status === 400);
check('no token rejected', (await post(`/api/lobbies/${id}/move`, { from: 'e2', to: 'e4', ply: 0 })).status === 403);
check('wrong token rejected', (await post(`/api/lobbies/${id}/move`, { token: 'x'.repeat(24), from: 'e2', to: 'e4', ply: 0 })).status === 403);

// 7. legal move syncs to both
const m1 = await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'e2', to: 'e4', ply: 0 });
check('legal move accepted', m1.status === 200 && m1.body.ply === 1);
const wm = await w.waitFor((e) => e.event === 'move' && e.data.ply === 1);
const bm = await b.waitFor((e) => e.event === 'move' && e.data.ply === 1);
check('move synced to both clients', wm?.data.move.san === 'e4' && bm?.data.move.san === 'e4' && wm.data.fen === bm.data.fen);

// 8. duplicate / stale submission
check('duplicate move rejected', (await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'e2', to: 'e4', ply: 0 })).status === 409);
check('stale ply rejected for right player', (await post(`/api/lobbies/${id}/move`, { token: bTok, from: 'e7', to: 'e5', ply: 0 })).status === 409);

// 9. simultaneous attempts: both fire the same ply, only one wins
const [r1, r2] = await Promise.all([
  post(`/api/lobbies/${id}/move`, { token: bTok, from: 'e7', to: 'e5', ply: 1 }),
  post(`/api/lobbies/${id}/move`, { token: bTok, from: 'c7', to: 'c5', ply: 1 }),
]);
check('simultaneous moves: exactly one accepted', [r1.status, r2.status].filter((s) => s === 200).length === 1);
const e5 = r1.status === 200;

// 10. scholar's mate to completion (adapt to whichever black move won)
const seq = [
  ['w', 'f1', 'c4'], ['b', 'b8', 'c6'], ['w', 'd1', 'h5'], ['b', 'g8', 'f6'], ['w', 'h5', 'f7'],
];
let ply = 2;
for (const [col, from, to] of seq) {
  const r = await post(`/api/lobbies/${id}/move`, { token: col === 'w' ? wTok : bTok, from, to, ply });
  if (r.status !== 200) console.log('   step', from, to, r.status, r.body);
  ply++;
}
const end = await w.waitFor((e) => e.event === 'move' && e.data.status?.over);
void e5;
check('checkmate detected by server and broadcast', end?.data.status.reason === 'checkmate' && end.data.status.winner === 'w');
check('no moves after game over', (await post(`/api/lobbies/${id}/move`, { token: bTok, from: 'a7', to: 'a6', ply })).status === 409);

// 11. disconnect / reconnect
b.close();
const off = await w.waitFor((e) => e.event === 'presence' && e.data.b === false, 6000);
check('white is told black disconnected', !!off);
const b2 = sseClient(`/api/lobbies/${id}/events?token=${bTok}`);
const rs = await b2.waitFor((e) => e.event === 'state');
check('reconnect restores full state', rs?.data.you === 'b' && rs.data.moves.length === ply && rs.data.status.reason === 'checkmate');
const on = await w.waitFor((e) => e.event === 'presence' && e.data.b === true && e.data.hasBlack && w.events.indexOf(e) > w.events.indexOf(off));
check('white is told black reconnected', !!on);
const rj = await post(`/api/lobbies/${id}/join`, { token: bTok });
check('rejoin with token returns same colour', rj.body.color === 'b' && rj.body.rejoined === true);

// 12. rematch swaps colours
await post(`/api/lobbies/${id}/rematch`, { token: wTok });
const rv = await b2.waitFor((e) => e.event === 'rematch');
check('rematch vote broadcast', rv?.data.votes.includes('w'));
await post(`/api/lobbies/${id}/rematch`, { token: bTok });
const ns = await b2.waitFor((e) => e.event === 'state' && e.data.gen === 1);
check('rematch resets game and swaps colours', ns?.data.you === 'w' && ns.data.ply === 0);

// 13. after the rematch the old black player is white and can open
const mv = await post(`/api/lobbies/${id}/move`, { token: bTok, from: 'e2', to: 'e4', ply: 0 });
check('new white (old black) can play after rematch', mv.status === 200);
check('new black (old white) can reply after white moves', (await post(`/api/lobbies/${id}/move`, { token: wTok, from: 'e7', to: 'e5', ply: 1 })).status === 200);

// Fresh lobby for a clean resign test
const l2 = await post('/api/lobbies');
const l2b = await post(`/api/lobbies/${l2.body.id}/join`);
await post(`/api/lobbies/${l2.body.id}/move`, { token: l2.body.token, from: 'e2', to: 'e4', ply: 0 });
const resign = await post(`/api/lobbies/${l2.body.id}/resign`, { token: l2b.body.token });
check('resign accepted', resign.status === 200);
check('move after resign blocked', (await post(`/api/lobbies/${l2.body.id}/move`, { token: l2b.body.token, from: 'e7', to: 'e5', ply: 1 })).status === 409);

// 14. static + SPA route
const idx = await fetch(`${base}/`);
check('index.html served', idx.status === 200 && (await idx.text()).includes('CHESSMERS'));
const spa = await fetch(`${base}/lobby/${id}`);
check('lobby URL serves the app', spa.status === 200 && (await spa.text()).includes('CHESSMERS'));
check('path traversal blocked', (await fetch(`${base}/..%2f..%2fserver.js`)).status !== 200);

w.close(); b2.close();
server.closeAllConnections?.();
server.close();
console.log(`\n${n - fail}/${n} online checks passed`);
process.exit(fail ? 1 : 0);
