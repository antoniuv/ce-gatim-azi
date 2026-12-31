import { mkdir, readFile, writeFile } from 'node:fs/promises';
const FILE = new URL('../data/stores.json', import.meta.url);
const QUERY = '[out:json][timeout:100];area["ISO3166-1"="RO"][admin_level=2]->.a;nwr["shop"]["brand"~"^(Kaufland|Lidl|Auchan|MyAuchan|My Auchan|Mega Image|Shop & Go|Penny|Penny Market|Profi|Profi City|Profi Loco|Carrefour|Carrefour Market|Carrefour Express|Supeco)$",i](area.a);out center tags;';

const chainOf = b => {
  b = b.toLowerCase();
  if (b.includes('auchan')) return 'auchan';
  if (b.startsWith('mega') || b.startsWith('shop &')) return 'mega';
  if (b.startsWith('carrefour')) return 'carrefour';
  if (b.startsWith('penny')) return 'penny';
  if (b.startsWith('profi')) return 'profi';
  return ['kaufland', 'lidl'].includes(b) ? b : null; // Supeco is Carrefour's discounter, with its own prices
};

function toStores(osm) {
  return osm.elements.map(e => {
    const t = e.tags, p = e.center || e, chain = chainOf(t.brand);
    if (!chain) return null;
    const addr = [t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ');
    return { chain, brand: t.brand, lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), addr: [addr, t['addr:city']].filter(Boolean).join(', '), hours: t.opening_hours || '' };
  }).filter(Boolean);
}

/** Every shop in the country, kept on disk, so looking up "near me" never sends your location anywhere. */
export async function stores() {
  try { return JSON.parse(await readFile(FILE, 'utf8')); } catch { /* first run */ }
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST', headers: { 'user-agent': 'ce-gatim-azi/1.0', 'content-type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(QUERY), signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new Error('OpenStreetMap store lookup answered ' + res.status);
  const list = toStores(await res.json());
  if (!list.length) throw new Error('OpenStreetMap is busy and sent no shops, try again in a minute');
  await mkdir(new URL('./', FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(list));
  return list;
}
