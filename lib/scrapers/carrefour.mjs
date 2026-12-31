import { get, sleep, num, unescapeHtml, parsePack, discountOf } from '../util.mjs';

const PAGES = ['conserve', 'ulei', 'zahar-si-ingrediente-prajituri', 'paste-fainoase', 'orez-si-legume-uscate', 'sosuri', 'lapte-si-derivate-lapte-uht'];

export function parse(html) {
  return html.split(/class="productItem(?= |")/).slice(1).map(t => {
    const ev = t.match(/data-event-attributes='([^']+)'/)?.[1];
    if (!ev) return null;
    let d; try { d = JSON.parse(unescapeHtml(ev)); } catch { return null; }
    const old = num(t.match(/class="[^"]*(?:old-price|price-old)[^"]*"[\s\S]{0,200}?data-price-amount="([\d.,]+)"/)?.[1]);
    const real = old && old > d.price ? old : null;
    return {
      id: 'carrefour:' + d.id, chain: 'carrefour', name: d.name, detail: d.items?.[0]?.item_category2 || '',
      price: d.price, oldPrice: real, discount: discountOf(d.price, real), pack: parsePack(d.name),
      from: null, to: null, image: t.match(/data-src="(https:[^"]+\.(?:jpg|png|webp)[^"]*)"/)?.[1] || null, card: false, regular: !real,
    };
  }).filter(o => o?.price);
}

export async function scrape() {
  const all = new Map(); let failed = 0;
  const queue = PAGES.flatMap(p => [p, p + '?p=2']);
  const worker = async () => {
    for (let p; (p = queue.shift());) {
      try { for (const o of parse(await get(`https://carrefour.ro/bacanie-carrefour/alimente/${p}`))) all.set(o.id, o); }
      catch { if (!p.includes('?')) failed++; } // a missing second page is normal
      await sleep(200);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  if (failed > 2) throw new Error(`carrefour.ro did not answer for ${failed} pages`);
  return [...all.values()];
}
