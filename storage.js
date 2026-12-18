// Lobby storage backends. A lobby is saved as one small JSON document (a few hundred
// bytes plus the move list), so any key-value store works.
//
//   - fileStore(dir)        one JSON file per lobby. Use on a host with a persistent disk.
//   - upstashStore(url,tok) Upstash Redis over plain HTTPS (REST API). Free tier is enough.
//   - storeFromEnv()        picks one from environment variables, or null (memory only).
import fs from 'node:fs';
import path from 'node:path';

const TTL_SECONDS = 14 * 24 * 60 * 60; // finished or abandoned lobbies are forgotten after 14 days
const ID_OK = /^[a-z0-9]{4,16}$/;

export function fileStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = (id) => path.join(dir, `${id}.json`);
  // Remove lobbies nobody has touched for TTL_SECONDS.
  try {
    const cutoff = Date.now() - TTL_SECONDS * 1000;
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (f.endsWith('.json') && fs.statSync(p).mtimeMs < cutoff) fs.rmSync(p, { force: true });
    }
  } catch { /* best effort */ }
  return {
    kind: `files in ${dir}`,
    async save(id, data) {
      if (!ID_OK.test(id)) return;
      const tmp = `${file(id)}.${process.pid}.tmp`;
      await fs.promises.writeFile(tmp, JSON.stringify(data));
      await fs.promises.rename(tmp, file(id)); // atomic: a crash never leaves half a file
    },
    async load(id) {
      if (!ID_OK.test(id)) return null;
      try { return JSON.parse(await fs.promises.readFile(file(id), 'utf8')); } catch { return null; }
    },
  };
}

export function upstashStore(url, token) {
  const base = url.replace(/\/+$/, '');
  const cmd = async (args) => {
    const r = await fetch(base, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || `Upstash HTTP ${r.status}`);
    return j.result;
  };
  const key = (id) => `chessmers:lobby:${id}`;
  return {
    kind: 'Upstash Redis',
    async save(id, data) {
      if (!ID_OK.test(id)) return;
      await cmd(['SET', key(id), JSON.stringify(data), 'EX', String(TTL_SECONDS)]);
    },
    async load(id) {
      if (!ID_OK.test(id)) return null;
      const v = await cmd(['GET', key(id)]);
      return v ? JSON.parse(v) : null;
    },
  };
}

export function storeFromEnv(env = process.env) {
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) return upstashStore(env.UPSTASH_REDIS_REST_URL, env.UPSTASH_REDIS_REST_TOKEN);
  if (env.DATA_DIR) return fileStore(env.DATA_DIR);
  return null;
}
