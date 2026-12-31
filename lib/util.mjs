const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
export const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function get(url, { json = false, timeout = 40000 } = {}) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, 'accept-language': 'ro-RO,ro;q=0.9' },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return json ? res.json() : res.text();
}

export const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9%.,/+]+/g, ' ').trim();

const ENT = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
export const unescapeHtml = s => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m);
export const text = s => unescapeHtml((s || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

export const num = s => {
  if (typeof s === 'number') return s;
  const m = String(s ?? '').match(/\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : null;
};

/** Pack size from free text: "2 x 1,5 l", "500 g", "10 bucati", "1kg" -> { qty, unit: g|ml|buc } */
export function parsePack(raw) {
  const s = norm(raw).replace(/\+\/-\s*/g, '').replace(/(\d),(\d)/g, '$1.$2');
  if (!s) return null;
  const conv = (n, u) => {
    if (u === 'kg') return { qty: n * 1000, unit: 'g' };
    if (u[0] === 'g') return { qty: n, unit: 'g' };
    if (u === 'ml') return { qty: n, unit: 'ml' };
    if (u === 'cl') return { qty: n * 10, unit: 'ml' };
    return { qty: n * 1000, unit: 'ml' };
  };
  if (/^(?:per )?kg$|^per 1 ?kg$/.test(s)) return { qty: 1000, unit: 'g', loose: true };
  if (/^per 100 ?g$/.test(s)) return { qty: 100, unit: 'g', loose: true };
  let m = s.match(/(\d+)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|gr?|ml|cl|l)\b/);
  if (m) { const p = conv(+m[2], m[3]); return { qty: p.qty * m[1], unit: p.unit }; }
  m = s.match(/(\d+(?:\.\d+)?)\s*(kg|gr?|ml|cl|l|litri|litru)\b/);
  if (m) return conv(+m[1], m[2]);
  m = s.match(/(\d+)\s*(?:buc|bucati|oua|ou)\b/);
  if (m) return { qty: +m[1], unit: 'buc' };
  if (/(?:^|\bper |\/)\s*kg\b/.test(s)) return { qty: 1000, unit: 'g' };
  if (/\bbuc(?:ata)?\b|\blegatura\b|\bleg\b/.test(s)) return { qty: 1, unit: 'buc' };
  return null;
}

export const isoDay = d => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bucharest' }).format(new Date(d));

export const discountOf = (price, old) => old && old > price ? Math.round((1 - price / old) * 100) : 0;
