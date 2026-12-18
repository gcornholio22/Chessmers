// CHESSMERS server: static files + authoritative online multiplayer.
//
// Transport: HTTP POST (client -> server) and Server-Sent Events (server -> client).
// SSE is a standard real-time push channel that reconnects automatically, needs no
// dependencies and passes through proxies/CDNs more reliably than raw WebSockets.
//
// The server owns the game. Clients only *request* moves; every request is validated
// against the server's Chess instance, the seat's colour, whose turn it is, and a
// ply counter (rejects duplicates and stale requests).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Chess } from './public/js/chess.js';
import { storeFromEnv } from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');
const MAX_LOBBIES = 2000;
const LOBBY_IDLE_MS = 6 * 60 * 60 * 1000;
const PRESENCE_GRACE_MS = 2500;
const HEARTBEAT_MS = 15000;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
};

/** @type {Map<string, any>} */
const lobbies = new Map();

// ---- persistence ---------------------------------------------------------------------
// Lobbies live in memory while active and are saved to the configured store (disk or
// Upstash Redis) after every change. If the server restarts, or a lobby was evicted
// from memory, it is rebuilt on demand from the saved move list.
let store = null;
const dirty = new Map();       // id -> timer (debounced saves)
const loading = new Map();     // id -> Promise (de-duplicates concurrent loads)
const SAVE_DELAY_MS = 350;

const serialize = (l) => ({
  v: 1, id: l.id, created: l.created, last: l.last, gen: l.gen, resigned: l.resigned,
  moves: l.moves.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion || undefined })),
  tokens: { w: l.seats.w?.token || null, b: l.seats.b?.token || null },
});

function hydrate(d) {
  if (!d || d.v !== 1 || typeof d.id !== 'string' || !Array.isArray(d.moves) || !d.tokens?.w) return null;
  const game = new Chess();
  const moves = [];
  for (const m of d.moves) {
    const r = game.move(m);
    if (!r) return null; // corrupt record
    moves.push({ from: r.from, to: r.to, promotion: r.promotion, san: r.san });
  }
  const seat = (token) => (token ? { token, conns: new Set(), online: false, timer: null } : null);
  return { id: d.id, created: d.created || Date.now(), last: Date.now(), gen: d.gen || 0, game, moves, resigned: d.resigned || null,
    seats: { w: seat(d.tokens.w), b: seat(d.tokens.b) }, rematch: new Set() };
}

async function getLobby(id) {
  const live = lobbies.get(id);
  if (live) return live;
  if (!store) return null;
  if (loading.has(id)) return loading.get(id);
  const p = (async () => {
    try {
      const l = hydrate(await store.load(id));
      if (l) lobbies.set(id, l);
      return l;
    } catch (e) { console.error('load failed', id, e.message); return null; }
    finally { loading.delete(id); }
  })();
  loading.set(id, p);
  return p;
}

async function saveNow(id) {
  const t = dirty.get(id);
  if (t) { clearTimeout(t); dirty.delete(id); }
  const l = lobbies.get(id);
  if (!store || !l) return;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try { await store.save(id, serialize(l)); return; } catch (e) {
      console.error(`save failed (attempt ${attempt})`, id, e.message);
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
}
function saveSoon(l) {
  if (!store || dirty.has(l.id)) return;
  dirty.set(l.id, setTimeout(() => saveNow(l.id), SAVE_DELAY_MS));
}
/** Write every pending change now (used on shutdown and in tests). */
export async function flushAll() { await Promise.all([...dirty.keys()].map(saveNow)); }
/** Test helper: forget everything in memory, as a restart would. */
export function _forgetMemory() { for (const t of dirty.values()) clearTimeout(t); dirty.clear(); for (const l of lobbies.values()) for (const c of ['w', 'b']) { const s = l.seats[c]; if (s) { s.conns.forEach((r) => { try { r.end(); } catch { /* */ } }); if (s.timer) clearTimeout(s.timer); } } lobbies.clear(); }
const other = (c) => (c === 'w' ? 'b' : 'w');

function newId() {
  // 8 chars from an unambiguous alphabet, ~40 bits of randomness.
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(8);
  let s = '';
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return lobbies.has(s) ? newId() : s;
}
const newToken = () => crypto.randomBytes(18).toString('base64url');

function createLobby() {
  const id = newId();
  const lobby = {
    id, created: Date.now(), last: Date.now(),
    gen: 0,
    game: new Chess(),
    moves: [],
    resigned: null,            // colour that resigned
    seats: { w: { token: newToken(), conns: new Set(), online: false, timer: null }, b: null },
    rematch: new Set(),
  };
  lobbies.set(id, lobby);
  saveSoon(lobby);
  return lobby;
}

const seatOf = (lobby, token) => {
  if (typeof token !== 'string') return null;
  for (const c of ['w', 'b']) {
    const s = lobby.seats[c];
    if (s && s.token.length === token.length && crypto.timingSafeEqual(Buffer.from(s.token), Buffer.from(token))) return c;
  }
  return null;
};

function statusOf(lobby) {
  if (lobby.resigned) {
    return { over: true, check: false, reason: 'resign', result: lobby.resigned === 'w' ? '0-1' : '1-0', winner: other(lobby.resigned) };
  }
  return lobby.game.status();
}

const presence = (lobby) => ({ w: !!lobby.seats.w?.online, b: !!lobby.seats.b?.online, hasBlack: !!lobby.seats.b });

function snapshot(lobby, you) {
  return {
    id: lobby.id, you, gen: lobby.gen,
    moves: lobby.moves.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion || undefined })),
    ply: lobby.moves.length,
    fen: lobby.game.fen(), turn: lobby.game.turn,
    status: statusOf(lobby),
    presence: presence(lobby),
    rematch: [...lobby.rematch],
  };
}

function sse(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
function broadcast(lobby, event, data) {
  for (const c of ['w', 'b']) {
    const seat = lobby.seats[c];
    if (!seat) continue;
    for (const res of seat.conns) sse(res, event, typeof data === 'function' ? data(c) : data);
  }
}

function setOnline(lobby, color, online) {
  const seat = lobby.seats[color];
  if (!seat || seat.online === online) return;
  seat.online = online;
  broadcast(lobby, 'presence', presence(lobby));
}

// ---- HTTP helpers -----------------------------------------------------------
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
};
function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC_HEADERS });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 4096) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) || {}); } catch { reject(new Error('bad json')); }
    });
    req.on('error', reject);
  });
}

// crude per-IP rate limit for lobby creation
const createLog = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (createLog.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  createLog.set(ip, arr);
  return arr.length > 20;
}

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  // SPA routes (/, /local, /online, /how, /settings, /lobby/:id) all serve the app shell
  if (rel === '/' || !path.extname(rel)) rel = '/index.html';
  const full = path.normalize(path.join(PUBLIC, rel));
  if (!full.startsWith(PUBLIC + path.sep) && full !== PUBLIC) { res.writeHead(403); return res.end('Forbidden'); }
  fs.stat(full, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SEC_HEADERS });
      return res.end('Not found');
    }
    const type = MIME[path.extname(full).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-cache', ...SEC_HEADERS });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(full).pipe(res);
  });
}

// ---- request handler --------------------------------------------------------
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || '?';

  if (p === '/api/health') return json(res, 200, { ok: true, lobbies: lobbies.size, persistent: !!store, storage: store ? store.kind.split(' in ')[0] : 'memory only' });

  const m = p.match(/^\/api\/lobbies(?:\/([a-z0-9]{4,16}))?(?:\/([a-z]+))?$/);
  if (!m) {
    if (p.startsWith('/api/')) return json(res, 404, { error: 'not found' });
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serveStatic(req, res, p);
  }
  const [, id, action] = m;

  // POST /api/lobbies -> create
  if (!id) {
    if (req.method !== 'POST') return json(res, 405, { error: 'method not allowed' });
    if (rateLimited(ip)) return json(res, 429, { error: 'Too many lobbies created, slow down.' });
    if (lobbies.size >= MAX_LOBBIES) return json(res, 503, { error: 'Server is full, try again later.' });
    const lobby = createLobby();
    return json(res, 201, { id: lobby.id, token: lobby.seats.w.token, color: 'w' });
  }

  const lobby = await getLobby(id);

  // GET /api/lobbies/:id -> public info (does it exist, is it full)
  if (!action && req.method === 'GET') {
    if (!lobby) return json(res, 404, { error: 'Lobby not found or expired.' });
    return json(res, 200, { id, full: !!lobby.seats.b, presence: presence(lobby) });
  }
  if (!lobby) return json(res, 404, { error: 'Lobby not found or expired.' });
  lobby.last = Date.now();

  // GET /api/lobbies/:id/events?token=...  (Server-Sent Events)
  if (action === 'events' && req.method === 'GET') {
    const color = seatOf(lobby, url.searchParams.get('token'));
    if (!color) return json(res, 403, { error: 'Not a player in this lobby.' });
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform',
      Connection: 'keep-alive', 'X-Accel-Buffering': 'no', ...SEC_HEADERS,
    });
    res.write('retry: 1500\n\n');
    const seat = lobby.seats[color];
    if (seat.timer) { clearTimeout(seat.timer); seat.timer = null; }
    seat.conns.add(res);
    sse(res, 'state', snapshot(lobby, color));
    setOnline(lobby, color, true);
    const hb = setInterval(() => { try { res.write(': hb\n\n'); } catch { /* closed */ } }, HEARTBEAT_MS);
    req.on('close', () => {
      clearInterval(hb);
      seat.conns.delete(res);
      if (seat.conns.size === 0) {
        seat.timer = setTimeout(() => { if (seat.conns.size === 0) setOnline(lobby, color, false); }, PRESENCE_GRACE_MS);
      }
    });
    return;
  }

  if (req.method !== 'POST') return json(res, 405, { error: 'method not allowed' });
  let body;
  try { body = await readBody(req); } catch (e) { return json(res, 400, { error: e.message }); }

  // POST join
  if (action === 'join') {
    const existing = seatOf(lobby, body.token);
    if (existing) return json(res, 200, { id, token: body.token, color: existing, rejoined: true });
    if (lobby.seats.b) return json(res, 409, { error: 'This lobby already has two players.' });
    lobby.seats.b = { token: newToken(), conns: new Set(), online: false, timer: null };
    saveSoon(lobby);
    broadcast(lobby, 'presence', presence(lobby));
    return json(res, 200, { id, token: lobby.seats.b.token, color: 'b' });
  }

  const color = seatOf(lobby, body.token);
  if (!color) return json(res, 403, { error: 'Not a player in this lobby.' });

  // POST move
  if (action === 'move') {
    if (!lobby.seats.b) return json(res, 409, { error: 'Waiting for an opponent to join.' });
    if (statusOf(lobby).over) return json(res, 409, { error: 'The game is over.' });
    if (lobby.game.turn !== color) return json(res, 409, { error: 'It is not your turn.' });
    if (body.ply !== lobby.moves.length) return json(res, 409, { error: 'Out of date move (already played).', stale: true });
    const promotion = body.promotion == null ? undefined : String(body.promotion);
    if (promotion !== undefined && !/^[qrbn]$/.test(promotion)) return json(res, 400, { error: 'Bad promotion piece.' });
    const result = lobby.game.move({ from: body.from, to: body.to, promotion });
    if (!result) return json(res, 400, { error: 'Illegal move.' });
    lobby.moves.push({ from: result.from, to: result.to, promotion: result.promotion, san: result.san });
    saveSoon(lobby);
    const status = statusOf(lobby);
    broadcast(lobby, 'move', {
      move: { from: result.from, to: result.to, promotion: result.promotion || undefined, san: result.san },
      ply: lobby.moves.length, fen: lobby.game.fen(), turn: lobby.game.turn, status, gen: lobby.gen,
    });
    return json(res, 200, { ok: true, ply: lobby.moves.length });
  }

  // POST resign
  if (action === 'resign') {
    if (!lobby.seats.b) return json(res, 409, { error: 'No game in progress.' });
    if (statusOf(lobby).over) return json(res, 409, { error: 'The game is already over.' });
    lobby.resigned = color;
    saveSoon(lobby);
    broadcast(lobby, 'resign', { loser: color, status: statusOf(lobby), gen: lobby.gen });
    return json(res, 200, { ok: true });
  }

  // POST rematch: both players must agree, colours swap
  if (action === 'rematch') {
    if (!lobby.seats.b) return json(res, 409, { error: 'Waiting for an opponent.' });
    const going = lobby.moves.length > 0 && !statusOf(lobby).over;
    if (going) return json(res, 409, { error: 'Finish or resign the current game first.' });
    lobby.rematch.add(color);
    if (lobby.rematch.size === 2 || (lobby.moves.length === 0 && !lobby.resigned)) {
      // swap seats so colours alternate, start fresh
      const { w, b } = lobby.seats;
      lobby.seats.w = b; lobby.seats.b = w;
      lobby.game = new Chess(); lobby.moves = []; lobby.resigned = null; lobby.rematch.clear(); lobby.gen++;
      saveSoon(lobby);
      broadcast(lobby, 'state', (c) => snapshot(lobby, c));
    } else {
      broadcast(lobby, 'rematch', { votes: [...lobby.rematch] });
    }
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: 'unknown action' });
}

/** @param {{store?: object|null}} [opts]  pass {store} to enable persistence */
export function createServer(opts = {}) {
  store = opts.store ?? null;
  const server = http.createServer((req, res) => {
    handle(req, res).catch((e) => {
      console.error(e);
      if (!res.headersSent) json(res, 500, { error: 'server error' });
      else res.end();
    });
  });
  // Idle lobby clean-up
  const gc = setInterval(() => {
    const now = Date.now();
    for (const [id, l] of lobbies) {
      const live = ['w', 'b'].some((c) => l.seats[c]?.conns.size);
      if (!live && now - l.last > LOBBY_IDLE_MS) lobbies.delete(id);
    }
  }, 10 * 60 * 1000);
  gc.unref();
  return server;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  const st = storeFromEnv();
  const server = createServer({ store: st });
  server.listen(port, '0.0.0.0', () => {
    console.log(`CHESSMERS running on http://localhost:${port}`);
    console.log(st ? `Lobbies are saved to: ${st.kind}` : 'WARNING: no storage configured, lobbies are kept in memory only and are lost on restart.');
  });
  // Hosts send SIGTERM before restarting/redeploying: save pending moves first.
  const bye = async () => {
    setTimeout(() => process.exit(0), 5000).unref();
    try { await flushAll(); } catch { /* */ }
    process.exit(0);
  };
  process.on('SIGTERM', bye);
  process.on('SIGINT', bye);
}
