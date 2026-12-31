import { writeFile, rename, readFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as kaufland from './scrapers/kaufland.mjs';
import * as lidl from './scrapers/lidl.mjs';
import * as penny from './scrapers/penny.mjs';
import * as auchan from './scrapers/auchan.mjs';
import * as carrefour from './scrapers/carrefour.mjs';

const SCRAPERS = { kaufland, lidl, penny, auchan, carrefour };
const FILE = fileURLToPath(new URL('../data/offers.json', import.meta.url));

export async function load(file = FILE) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return null; }
}

/** Fetch all chains side by side. A chain that fails keeps its previous offers and says so; if all fail, nothing is saved. */
export async function refresh(only = [], scrapers = SCRAPERS, file = FILE) {
  const prev = await load(file);
  const wanted = Object.entries(scrapers).filter(([c]) => !only.length || only.includes(c));
  const skipped = new Set(Object.keys(scrapers).filter(c => !wanted.some(([w]) => w === c)));
  const status = Object.fromEntries(Object.entries(prev?.status || {}).filter(([c]) => skipped.has(c)));
  const offers = (prev?.offers || []).filter(o => skipped.has(o.chain));
  await Promise.all(wanted.map(async ([chain, s]) => {
    try {
      const list = await s.scrape();
      if (!list.length) throw new Error('page loaded but held no offers');
      status[chain] = { ok: true, count: list.length, at: new Date().toISOString() };
      offers.push(...list);
    } catch (e) {
      const old = prev?.offers.filter(o => o.chain === chain) || [];
      status[chain] = { ok: false, error: String(e.message || e), count: old.length, at: prev?.status?.[chain]?.at || null };
      offers.push(...old);
    }
  }));
  if (!wanted.some(([c]) => status[c].ok)) throw new Error('None of the supermarket sites answered');
  const data = { updated: new Date().toISOString(), status, offers };
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file + '.tmp', JSON.stringify(data));
  await rename(file + '.tmp', file);
  return data;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = Date.now(), d = await refresh(process.argv.slice(2));
  console.log(d.status, `${d.offers.length} products in ${((Date.now() - t) / 1000).toFixed(1)}s`);
}
