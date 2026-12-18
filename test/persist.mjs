// Restart-survival test: play, "restart" the server (wipe memory), and carry on.
// Runs against both storage back-ends. The Upstash back-end is tested against a tiny
// fake of its REST API (POST ["SET",key,val,"EX",ttl] / ["GET",key]).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer, flushAll, _forgetMemory } from '../server.js';
import { fileStore, upstashStore } from '../storage.js';

let fail = 0, n = 0;
const check = (name, cond, extra = '') => { n++; if (!cond) { fail++; console.log(`FAIL  ${name} ${extra}`); } else console.log(`PASS  ${name}`); };

async function fakeUpstash() {
  const kv = new Map();
  const srv = http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => (b += c));
    req.on('end', () => {
      if (req.headers.authorization !== 'Bearer secret') { res.writeHead(401); return res.end('{"error":"unauthorized"}'); }
      const [c, k, v] = JSON.parse(b);
      res.setHeader('Content-Type', 'application/json');
      if (c === 'SET') { kv.set(k, v); res.end('{"result":"OK"}'); } else if (c === 'GET') res.end(JSON.stringify({ result: kv.get(k) ?? null })); else res.end('{"error":"bad"}');
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${srv.address().port}`, kv, close: () => srv.close() };
}

async function scenario(label, store) {
  console.log(`\n== ${label} ==`);
  let server = createServer({ store });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  let base = `http://127.0.0.1:${server.address().port}`;
  const post = async (u, body) => { const r = await fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };

  const c = await post('/api/lobbies');
  const id = c.body.id, w = c.body.token;
  const j = await post(`/api/lobbies/${id}/join`);
  const b = j.body.token;
  for (const [tok, from, to, ply] of [[w, 'e2', 'e4', 0], [b, 'e7', 'e5', 1], [w, 'g1', 'f3', 2]]) {
    const r = await post(`/api/lobbies/${id}/move`, { token: tok, from, to, ply });
    if (r.status !== 200) console.log('   move failed', r.status, r.body);
  }
  // a second lobby that ends by resignation
  const c2 = await post('/api/lobbies'); const j2 = await post(`/api/lobbies/${c2.body.id}/join`);
  await post(`/api/lobbies/${c2.body.id}/move`, { token: c2.body.token, from: 'd2', to: 'd4', ply: 0 });
  await post(`/api/lobbies/${c2.body.id}/resign`, { token: j2.body.token });
  // a lobby still waiting for its second player
  const c3 = await post('/api/lobbies');

  // ---- simulated restart ----
  await flushAll();
  server.closeAllConnections?.(); await new Promise((r) => server.close(r));
  _forgetMemory();
  server = createServer({ store });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;

  const info = await (await fetch(`${base}/api/lobbies/${id}`)).json();
  check('lobby still exists after restart', info.id === id && info.full === true);
  const rj = await post(`/api/lobbies/${id}/join`, { token: b });
  check('black token still valid after restart', rj.status === 200 && rj.body.color === 'b' && rj.body.rejoined === true);
  check('stranger still told lobby is full', (await post(`/api/lobbies/${id}/join`)).status === 409);

  // read the state through the real SSE endpoint
  const ac = new AbortController();
  const r = await fetch(`${base}/api/lobbies/${id}/events?token=${w}`, { signal: ac.signal });
  const reader = r.body.getReader(); let buf = '';
  while (!buf.includes('\n\n', buf.indexOf('event: state'))) { const { value } = await reader.read(); buf += new TextDecoder().decode(value); }
  const data = JSON.parse(buf.slice(buf.indexOf('event: state')).split('\n')[1].slice(6));
  check('full move list restored', data.ply === 3 && data.moves.map((m) => m.from + m.to).join() === 'e2e4,e7e5,g1f3', JSON.stringify(data.moves));
  check('turn is correct (black to move)', data.turn === 'b' && data.you === 'w');
  ac.abort();

  check('game continues after restart', (await post(`/api/lobbies/${id}/move`, { token: b, from: 'b8', to: 'c6', ply: 3 })).status === 200);
  check('stale/duplicate still rejected after restart', (await post(`/api/lobbies/${id}/move`, { token: b, from: 'b8', to: 'c6', ply: 3 })).status === 409);
  check('wrong colour still rejected after restart', (await post(`/api/lobbies/${id}/move`, { token: w, from: 'a7', to: 'a6', ply: 4 })).status === 400);

  const res2 = await post(`/api/lobbies/${c2.body.id}/move`, { token: c2.body.token, from: 'a2', to: 'a3', ply: 1 });
  check('resigned game is still over after restart', res2.status === 409);
  check('waiting lobby survives and can be joined', (await post(`/api/lobbies/${c3.body.id}/join`)).body.color === 'b');
  check('unknown lobby still 404', (await fetch(`${base}/api/lobbies/zzzzzzzz`)).status === 404);

  // restart again after a rematch (colours swapped + gen persisted)
  await post(`/api/lobbies/${c2.body.id}/rematch`, { token: c2.body.token });
  await post(`/api/lobbies/${c2.body.id}/rematch`, { token: j2.body.token });
  await flushAll(); server.closeAllConnections?.(); await new Promise((r2) => server.close(r2)); _forgetMemory();
  server = createServer({ store }); await new Promise((r2) => server.listen(0, '127.0.0.1', r2)); base = `http://127.0.0.1:${server.address().port}`;
  const first = await post(`/api/lobbies/${c2.body.id}/move`, { token: j2.body.token, from: 'e2', to: 'e4', ply: 0 });
  check('after rematch + restart the swapped White can open', first.status === 200, JSON.stringify(first));
  server.closeAllConnections?.(); server.close();
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chessmers-test-'));
await scenario('file store', fileStore(dir));
check('lobby files were written', fs.readdirSync(dir).filter((f) => f.endsWith('.json')).length >= 3);
const up = await fakeUpstash();
await scenario('Upstash store (fake REST server)', upstashStore(up.url, 'secret'));
check('Upstash keys written', [...up.kv.keys()].every((k) => k.startsWith('chessmers:lobby:')) && up.kv.size >= 3);
up.close();
fs.rmSync(dir, { recursive: true, force: true });

console.log(`\n${n - fail}/${n} persistence checks passed`);
process.exit(fail ? 1 : 0);
