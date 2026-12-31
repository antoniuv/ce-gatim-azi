import { get, num, parsePack, discountOf } from '../util.mjs';

/** Pull every balanced {...} that starts a product inside the page's embedded offer JSON. */
export function extractOffers(html) {
  const out = [];
  let i = 0;
  while ((i = html.indexOf('{"offerId":', i)) !== -1) {
    let depth = 0, str = false, j = i;
    for (; j < html.length; j++) {
      const c = html[j];
      if (str) { if (c === '\\') j++; else if (c === '"') str = false; continue; }
      if (c === '"') str = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) break;
    }
    try { out.push(JSON.parse(html.slice(i, j + 1))); } catch { /* skip a malformed product */ }
    i = j;
  }
  return out;
}

export function parse(html) {
  const seen = new Map();
  for (const o of extractOffers(html)) {
    const card = o.loyaltyFormattedPrice != null && o.formattedPrice == null;
    const price = num(o.formattedPrice ?? o.price ?? o.loyaltyFormattedPrice);
    if (!price) continue;
    const old = num(card ? o.loyaltyFormattedOldPrice : o.formattedOldPrice);
    seen.set(o.offerId, {
      id: 'kaufland:' + o.offerId, chain: 'kaufland',
      name: [o.title, o.subtitle].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(),
      detail: (o.detailDescription || '').replace(/\s+/g, ' ').trim(),
      price, oldPrice: old, discount: discountOf(price, old) || o.discount || o.loyaltyDiscount || 0,
      pack: parsePack(o.unit) || parsePack(o.title) || parsePack(o.subtitle) || parsePack(o.detailDescription),
      from: o.dateFrom, to: o.dateTo, image: o.listImage, card,
    });
  }
  return [...seen.values()];
}

export async function scrape() {
  const offers = parse(await get('https://www.kaufland.ro/oferte/prezentare-generala-oferte.html?kloffer-week=current'));
  try {
    const next = parse(await get('https://www.kaufland.ro/oferte/prezentare-generala-oferte.html?kloffer-week=next'));
    const ids = new Set(offers.map(o => o.id));
    offers.push(...next.filter(o => !ids.has(o.id)));
  } catch { /* next week's page is not always published */ }
  return offers;
}
