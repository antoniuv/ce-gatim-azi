import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load, refresh } from './lib/refresh.mjs';
import { stores } from './lib/stores.mjs';
import { payload } from './lib/payload.mjs';

const PORT = +process.env.PORT || 4173;
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const STALE = 12 * 3600e3;

let running = null, cached = null;
const pull = () => running ||= refresh().then(d => { cached = null; return d; }).finally(() => { running = null; });

async function data() {
  const d = await load();
  if (!d) return pull();
  if (Date.now() - Date.parse(d.updated) > STALE) pull().catch(() => {}); // serve what we have, update behind it
  return d;
}

async function current() {
  const d = await data();
  if (cached?.updated !== d.updated) cached = payload(d);
  return { ...cached, refreshing: !!running };
}

const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/data.json') return json(res, 200, await current());
    if (pathname === '/api/stores.json') return json(res, 200, await stores());
    if (pathname === '/api/refresh' && req.method === 'POST') { await pull(); return json(res, 200, await current()); }
    const file = normalize(join(PUBLIC, pathname === '/' ? 'index.html' : decodeURIComponent(pathname)));
    if (!file.startsWith(PUBLIC)) return json(res, 403, { error: 'no' });
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(body);
  } catch (e) {
    if (e.code === 'ENOENT') return json(res, 404, { error: 'Not found' });
    if (e.code === 'ERR_INVALID_URL' || e instanceof URIError) return json(res, 400, { error: 'Bad address' });
    console.error(e);
    json(res, 502, { error: String(e.message || e) });
  }
}).on('error', e => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`Port ${PORT} is already in use, most likely because the app is already running. Open http://localhost:${PORT}\nTo run a second copy: PORT=${PORT + 1} npm start`);
  process.exit(0);
}).listen(PORT, '127.0.0.1', () => console.log(`Ce gătim azi? is on http://localhost:${PORT}`));
