import { get, sleep, parsePack, discountOf } from '../util.mjs';

// Food departments only. Regular shelf prices are kept too: they price whatever is not on offer.
const CATS = ['1000000/1020000', '1000000/1030000', '1000000/1040000', '1000000/1050000',
  '2000000/2050000', '2000000/2070000', '2000000/2080000', '2000000/2090000', '2000000/2100000', '2000000/2110000', '2000000/2120000',
  '3000000/3120000', '3000000/3130000', '3000000/3140000', '3000000/3150000', '3000000/3160000', '3000000/3170000', '3000000/3180000',
  '4000000/4030000', '13000000/13020000', '13000000/13040000', '13000000/13050000', '22000000/22030000', '22000000/22040000',
  '24000000/24010000', '24000000/24020000', '24000000/24030000', '24000000/24050000', '24000000/24060000'];

export function parse(list) {
  return list.map(p => {
    const it = p.items?.[0], o = it?.sellers?.[0]?.commertialOffer;
    if (!o?.IsAvailable || !o.Price) return null;
    const byKg = it.measurementUnit === 'kg';
    const old = o.ListPrice > o.Price ? o.ListPrice : null;
    const far = !o.PriceValidUntil || o.PriceValidUntil > '2090';
    return {
      id: 'auchan:' + p.productId, chain: 'auchan', name: p.productName, detail: (p.categories?.[0] || '').split('/').filter(Boolean).join(' / '),
      price: o.Price, oldPrice: old, discount: discountOf(o.Price, old),
      pack: byKg ? { qty: 1000, unit: 'g', loose: true } : parsePack(p.productName),
      from: null, to: old && !far ? o.PriceValidUntil.slice(0, 10) : null,
      image: it.images?.[0]?.imageUrl?.split('?')[0].replace(/\/ids\/(\d+)\//, '/ids/$1-120-120/') || null, card: false, regular: !old,
    };
  }).filter(Boolean);
}

export async function scrape() {
  const all = new Map(); let failed = 0;
  const queue = [...CATS];
  const worker = async () => {
    for (let c; (c = queue.shift());) for (let n = 0; n < 150; n += 50) {
      let list;
      try {
        list = await get(`https://www.auchan.ro/api/catalog_system/pub/products/search?fq=C:/${c}/&O=OrderByBestDiscountDESC&_from=${n}&_to=${n + 49}`, { json: true });
      } catch { failed++; break; }
      for (const o of parse(list)) all.set(o.id, o);
      if (list.length < 50) break;
      await sleep(200);
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  if (failed > 3) throw new Error(`www.auchan.ro did not answer for ${failed} departments`); // too patchy to replace the last full read
  return [...all.values()];
}
