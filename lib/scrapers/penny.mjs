import { get, sleep, text, num, parsePack, discountOf } from '../util.mjs';

const ROOT = 'https://www.penny.ro';
const day = s => { const m = s?.match(/(\d\d)\.(\d\d)\.(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };

export function parse(html) {
  return html.split('data-test="product-tile"').slice(1).map(t => {
    const slug = t.match(/data-product-slug="([^"]+)"/)?.[1];
    const title = text(t.match(/data-test="product-title"[^>]*>([\s\S]*?)<\/h3>/)?.[1]);
    const [brand, ...rest] = title.split(' • ');
    const name = rest.length && rest.join(' ').toLowerCase() !== brand.toLowerCase() ? `${brand} ${rest.join(' ')}` : brand;
    const piece = text(t.match(/data-test="product-information-piece-description"[^>]*>([\s\S]*?)<\/ul>/)?.[1]);
    const validity = text(t.match(/data-test="product-price-validity"[^>]*>([\s\S]*?)<\/div><\/div>/)?.[1]);
    const dates = validity.match(/\d\d\.\d\d\.\d{4}/g) || [];
    const prices = t.split('data-test="product-price-type"').slice(1).map(b => ({
      label: text(b.match(/data-test="product-price-type-price-label"[^>]*>([\s\S]*?)<\/div>/)?.[1]).toLowerCase(),
      value: num(text(b.match(/price-value__main"[^>]*>([\s\S]*?)<\/span>/)?.[1])),
    })).filter(p => p.value);
    if (!slug || !prices.length || dates.length < 2) return null;
    const best = prices.reduce((a, b) => b.value < a.value ? b : a);
    const card = /cu penny card/.test(best.label);
    const pct = num(text(t.match(/data-test="product-badge-discount-value"[^>]*>([\s\S]*?)<\/span>/)?.[1])?.replace('-', ''));
    const top = Math.max(...prices.map(p => p.value));
    const old = top > best.value ? top : pct ? Math.round(best.value / (1 - pct / 100) * 100) / 100 : null;
    return {
      id: 'penny:' + slug, chain: 'penny', name, detail: piece, price: best.value, oldPrice: old,
      discount: discountOf(best.value, old), pack: parsePack(piece) || parsePack(name),
      from: day(dates[0]), to: day(dates[1]), image: null, card,
    };
  }).filter(Boolean);
}

export async function scrape() {
  const landing = (await get(ROOT + '/')) + (await get(ROOT + '/oferta-saptamanii'));
  const cats = [...new Set([...landing.matchAll(/\/categorie\/oferte-site-kw-\d+/g)].map(m => m[0]))];
  const all = new Map();
  for (const o of parse(landing)) all.set(o.id, o);
  for (const c of cats.slice(0, 2)) {
    let pages = 1;
    for (let p = 1; p <= pages && p <= 14; p++) {
      const html = await get(`${ROOT}${c}?page=${p}`);
      const list = parse(html);
      pages = Math.max(pages, ...[...html.matchAll(/\?page=(\d+)/g)].map(m => +m[1]));
      for (const o of list) all.set(o.id, o);
      await sleep(250);
    }
  }
  return [...all.values()];
}
