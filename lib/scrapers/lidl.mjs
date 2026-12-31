import { get, sleep, unescapeHtml, num, parsePack, isoDay, discountOf } from '../util.mjs';

const ROOT = 'https://www.lidl.ro';

export function parse(html) {
  const out = [];
  for (const [, raw] of html.matchAll(/data-grid-data="([^"]*)"/g)) {
    let d; try { d = JSON.parse(unescapeHtml(raw)); } catch { continue; }
    for (const p of Array.isArray(d) ? d : [d]) {
      if (!['Food', 'F+V'].includes(p.category)) continue;
      const plus = (p.lidlPlus || []).find?.(x => x?.price?.price);
      const pr = p.price?.price ? p.price : plus?.price;
      if (!pr?.price || !p.storeStartDate || !p.storeEndDate) continue;
      const packText = pr.packaging?.text || '';
      const without = pr.basePrice?.text?.match(/f[ăa]r[ăa] lidl plus\s*([\d.,]+)/i)?.[1];
      const old = pr.oldPrice || pr.discount?.deletedPrice || (without && num(without)) || null;
      out.push({
        id: 'lidl:' + p.productId, chain: 'lidl', name: p.fullTitle.replace(/\s+/g, ' ').trim(),
        detail: (p.keyfacts?.wonCategoryPrimary || '').split('/').slice(-2).join(' / '),
        price: pr.price, oldPrice: old, discount: discountOf(pr.price, old),
        pack: parsePack(packText),
        from: isoDay(p.storeStartDate * 1000), to: isoDay(p.storeEndDate * 1000),
        image: p.image, card: !p.price?.price,
      });
    }
  }
  return out;
}

export async function scrape() {
  const home = await get(ROOT + '/'), food = await get(ROOT + '/c/alimente-bauturi/s10068374');
  const links = new Set([...(home + food).matchAll(/\/c\/[a-z0-9\-/]*?\/a1\d+/g)].map(m => m[0])
    .filter(u => !/sortiment|parkside|jucar|fashion|esmara|silvercrest|crivit/.test(u)));
  const all = new Map(); let failed = 0;
  for (const o of [...parse(home), ...parse(food)]) all.set(o.id, o);
  for (const u of [...links].slice(0, 16)) {
    await sleep(250);
    try { for (const o of parse(await get(ROOT + u))) all.set(o.id, o); } catch { failed++; }
  }
  if (failed > 3) throw new Error(`www.lidl.ro did not answer for ${failed} campaigns`);
  return [...all.values()];
}
