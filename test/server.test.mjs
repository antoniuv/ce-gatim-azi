import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { request } from 'node:http';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { refresh, load } from '../lib/refresh.mjs';
import { build } from '../lib/build.mjs';
import { scrape as auchan } from '../lib/scrapers/auchan.mjs';

test('a malformed address does not stop the server', async () => {
  const s = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], { env: { ...process.env, PORT: '4198' } });
  const status = path => new Promise((ok, no) => request({ port: 4198, host: '127.0.0.1', path }, r => { r.resume(); ok(r.statusCode); }).on('error', no).end());
  try {
    await once(s.stdout, 'data');
    assert.equal(await status('//'), 400); assert.equal(await status('/%E0%A4%A'), 400);
    assert.equal(await status('/../server.mjs'), 404); assert.equal(await status('/'), 200);
  } finally { s.kill(); }
});
test('a failed update never replaces good offers', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gatim-')), file = join(dir, 'data', 'offers.json');
  const good = c => ({ scrape: async () => [{ chain: c, name: c }] }), bad = { scrape: async () => { throw new Error('offline'); } };
  try {
    await assert.rejects(refresh([], { a: bad, b: bad }, file)); assert.equal(await load(file), null);
    await refresh([], { a: good('a'), b: good('b') }, file);
    const d = await refresh([], { a: good('a'), b: bad }, file);
    assert.deepEqual(d.offers.map(o => o.chain).sort(), ['a', 'b']); assert.equal(d.status.b.ok, false);
    await assert.rejects(refresh([], { a: bad, b: bad }, file)); assert.equal((await load(file)).updated, d.updated);
  } finally { await rm(dir, { recursive: true }); }
});
test('a mostly blocked shop counts as failed', async t => {
  let n = 0;
  t.mock.method(globalThis, 'fetch', async () => { if (n++) throw new Error('blocked'); return { ok: true, json: async () => [] }; });
  await assert.rejects(auchan(), /did not answer/);
});
test('the published copy holds every file the phone keeps for offline use', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'gatim-'));
  try {
    await build(dir);
    const list = (await readFile(join(dir, 'sw.js'), 'utf8')).match(/FILES = \[(.*?), LEAFLET/)[1].replaceAll("'", '').split(', ');
    for (const f of list) await access(join(dir, f));
    const d = JSON.parse(await readFile(join(dir, 'api/data.json'), 'utf8'));
    assert.equal(d.static, true); assert.ok(d.recipes.length > 100); assert.ok(Object.values(d.catalogue).flat().length > 100);
  } finally { await rm(dir, { recursive: true }); }
});
