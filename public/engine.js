/* Pure planning logic, shared by the page and the tests. No DOM, no network. */

export const CHAINS = {
  kaufland: { name: 'Kaufland', color: '#D8232A', site: 'https://www.kaufland.ro/oferte.html' },
  lidl: { name: 'Lidl', color: '#0B57A4', site: 'https://www.lidl.ro/c/cataloage-online/s10019911' },
  penny: { name: 'Penny', color: '#B5121B', site: 'https://www.penny.ro/oferta-saptamanii' },
  auchan: { name: 'Auchan', color: '#D9480F', site: 'https://www.auchan.ro/promotii' },
  carrefour: { name: 'Carrefour', color: '#1D4F9E', site: 'https://carrefour.ro/' },
  mega: { name: 'Mega Image', color: '#A3152A', site: 'https://www.mega-image.ro/', manual: true },
  profi: { name: 'Profi', color: '#6B2C91', site: 'https://www.profi.ro/', manual: true },
};

export const round2 = n => Math.round(n * 100) / 100;

export function km(a, b) {
  const r = x => x * Math.PI / 180, dLat = r(b.lat - a.lat), dLon = r(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** Price of a product on a given day, or null if its offer has not started or is over. */
export function priceOn(o, day) {
  if (o.from && day < o.from) return null;
  if (o.to && day > o.to) return o.regular === undefined || !o.oldPrice ? null : { price: o.oldPrice, deal: false };
  return { price: o.price, deal: !!o.deal };
}

/** What you pay at the till for `need` of an ingredient, buying whole packs (or by weight). */
export function buy(ing, o, need, price) {
  if (o.pack?.loose) {
    const meat = ['slab', 'drum', 'cube', 'grain'].includes(ing.sprite) && ing.fallback > 15;
    const amount = Math.max(need, meat ? 400 : 100);
    return { cost: round2(price * amount / o.amount), packs: null, amount, used: round2(price * need / o.amount) };
  }
  const packs = Math.max(1, Math.ceil(need / o.amount - 0.12)); // being 12% short is fine in a kitchen
  return { cost: round2(price * packs), packs, amount: packs * o.amount, used: round2(price * packs * Math.min(1, need / (packs * o.amount))) };
}

/** Typical shelf cost when a chain does not publish a price for the ingredient. Always flagged as an estimate. */
export function estimate(ing, products, need) {
  let best = null;
  for (const o of products) {
    if (o.custom) continue;
    const p = o.regular === true ? o.price : o.oldPrice;
    if (!p) continue;
    const b = buy(ing, o, need, p);
    if (!best || b.cost < best.cost) best = b;
  }
  const per = ing.unit === 'buc' ? ing.fallback : ing.fallback / 1000;
  // 10% on top: the cheapest known shelf price is optimistic for a shop we cannot see into.
  const cost = round2(best ? best.cost * 1.1 : Math.max(per * need, 2));
  return { cost, used: best ? round2(best.used * 1.1) : round2(per * need), packs: null, amount: need, est: true, deal: false };
}

/** Cheapest way to get each ingredient at each chain on one day. */
export function priceTable(recipe, people, ctx) {
  const f = people / recipe.serves;
  return recipe.ing.map(({ id, qty }) => {
    const ing = ctx.ingredients[id], need = ing.unit === 'buc' ? Math.ceil(qty * f) : qty * f;
    const home = ctx.pantry.has(id), products = ctx.catalogue[id] || [];
    const byChain = {};
    if (!home) {
      for (const o of products) {
        if (!ctx.cards && o.card) continue;
        const p = priceOn(o, ctx.day);
        if (!p) continue;
        const b = { ...buy(ing, o, need, p.price), deal: p.deal, est: false, product: o, price: p.price };
        const cur = byChain[o.chain];
        if (!cur || b.cost < cur.cost - 0.005 || (Math.abs(b.cost - cur.cost) < 0.005 && b.amount > cur.amount)) byChain[o.chain] = b;
      }
    }
    return { id, ing, need, home, byChain, est: home ? null : estimate(ing, products, need) };
  });
}

const combos = (a, k, from = 0, pre = []) => {
  const out = pre.length ? [pre] : [];
  if (pre.length < k) for (let i = from; i < a.length; i++) out.push(...combos(a, k, i + 1, [...pre, a[i]]));
  return out;
};

/** Shortest loop from home through the stops and back. At most a handful of stops, so try every order. */
export function route(origin, stops) {
  let best = null;
  const walk = (left, path, d) => {
    if (!left.length) {
      const total = d + (path.length ? km(path[path.length - 1], origin) : 0);
      if (!best || total < best.km) best = { stops: path, km: total };
      return;
    }
    left.forEach((s, i) => walk(left.filter((_, j) => j !== i), [...path, s], d + km(path.length ? path[path.length - 1] : origin, s)));
  };
  walk(stops, [], 0);
  return best;
}

export function nearestStores(origin, stores, radius, chains) {
  const near = {};
  for (const s of stores) {
    if (!chains.has(s.chain)) continue;
    const d = km(origin, s);
    if (d <= radius && (!near[s.chain] || d < near[s.chain].dist)) near[s.chain] = { ...s, dist: d };
  }
  return near;
}

const KM_COST = 0.7, STOP_COST = 4; // lei: what an extra km or an extra shop must save to be worth it
const GUESS = 0.2; // estimated prices count 20% dearer when shops are compared, so real offers win ties

/** Best plan for one recipe on one day: which shops, and what to buy in each. */
export function plan(recipe, ctx) {
  const table = priceTable(recipe, ctx.people, ctx);
  const chains = Object.keys(ctx.near);
  if (!chains.length) return null;
  let best = null, fallback = null;
  for (const set of ctx.exact ? [ctx.exact.filter(c => ctx.near[c])] : combos(chains, ctx.maxStops)) {
    if (!set.length) continue;
    let total = 0, used = 0, deals = 0, saved = 0, estimated = 0;
    const lists = Object.fromEntries(set.map(c => [c, []])), loose = [];
    for (const row of table) {
      if (row.home) continue;
      let pick = null, at = null;
      for (const c of set) { const b = row.byChain[c]; if (b && (!pick || b.cost < pick.cost)) { pick = b; at = c; } }
      // An unlisted product still has to be bought somewhere, so an estimate never beats a real price.
      if (!pick) { pick = row.est; loose.push({ row, pick }); estimated += pick.cost; }
      else lists[at].push({ ...pick, id: row.id, need: row.need });
      total += pick.cost; used += pick.used;
      if (pick.deal) { deals++; const o = pick.product; if (o.oldPrice > pick.price) saved += (o.oldPrice / pick.price - 1) * pick.cost; }
    }
    // A shop earns its stop with at least one real, listed price.
    const blind = !ctx.exact && set.some(c => !lists[c].length);
    if (blind && set.length > 1) continue;
    const trip = route(ctx.origin, set.map(c => ctx.near[c]));
    const main = set.reduce((a, c) => lists[c].length > lists[a].length ? c : a, set[0]);
    for (const { row, pick } of loose) lists[main].push({ ...pick, id: row.id, need: row.need });
    const score = total + estimated * GUESS + trip.km * KM_COST + (set.length - 1) * STOP_COST;
    const rival = blind ? fallback : best;
    if (rival && score >= rival.score - 1e-9) continue;
    const found = {
      recipe, score, total: round2(total), used: round2(used), perPerson: round2(total / ctx.people),
      deals, saved: round2(saved), estimated: round2(estimated), km: trip.km,
      stops: trip.stops.map(s => ({ store: s, items: lists[s.chain] })),
      home: table.filter(r => r.home).map(r => r.id), day: ctx.day,
    };
    if (blind) fallback = found; else best = found;
  }
  return best || fallback;
}

export function allowed(recipe, prefs) {
  if (prefs.diet === 'vegetarian' && !recipe.vegetarian) return false;
  if (prefs.diet === 'nopork' && !recipe.noPork) return false;
  if (prefs.diet === 'fasting' && !recipe.fasting) return false;
  if (prefs.cuisine && prefs.cuisine !== 'any' && recipe.cuisine !== prefs.cuisine) return false;
  if (prefs.hidden?.has(recipe.cuisine) && prefs.cuisine !== recipe.cuisine) return false;
  if (prefs.maxTime && recipe.time > prefs.maxTime) return false;
  return true;
}

/** Interest per leu: a recipe has to be notable, and gets marked down as it grows dear. */
export function interestScore(p, liked, typical) {
  return p.recipe.interest + (liked?.has(p.recipe.cuisine) ? 1 : 0) + Math.min(p.deals, 4) * 0.15 - 1.6 * (p.perPerson / typical);
}

export function rank(plans, mood, liked) {
  const cost = p => p.perPerson - (liked?.has(p.recipe.cuisine) ? 0.5 : 0);
  return [...plans].sort({
    cheap: (a, b) => cost(a) - cost(b),
    interesting: (a, b) => b.interest - a.interest,
    quick: (a, b) => a.recipe.time - b.recipe.time || a.perPerson - b.perPerson,
  }[mood || 'cheap']);
}

export function suggest(recipes, base, prefs) {
  const plans = [];
  for (const r of recipes) {
    if (!allowed(r, prefs)) continue;
    let best = null;
    for (const day of base.days) {
      const p = plan(r, { ...base, day });
      if (p && (!best || p.score < best.score - 0.5)) best = p; // a later day must be worth waiting for
    }
    if (best) plans.push(best);
  }
  const sorted = [...plans].map(p => p.perPerson).sort((a, b) => a - b);
  const typical = sorted[Math.floor(sorted.length / 2)] || 1;
  for (const p of plans) p.interest = interestScore(p, prefs.liked, typical);
  return rank(plans, prefs.mood, prefs.liked);
}

export const addDays = (day, n) => { const d = new Date(day + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** Which public holiday a day may be: 'easter' and the other moving ones, else 'MM-DD'. Orthodox dates, right until 2099. */
export function holidayKey(day) {
  const y = +day.slice(0, 4), d = (19 * (y % 19) + 15) % 30, n = d + (2 * (y % 4) + 4 * (y % 7) - d + 34) % 7 + 114;
  const easter = addDays(`${y}-0${Math.floor(n / 31)}-${String(n % 31 + 1).padStart(2, '0')}`, 13);
  const at = { goodFriday: -2, easter: 0, easterMonday: 1, pentecost: 49, whitMonday: 50 };
  return Object.keys(at).find(k => addDays(easter, at[k]) === day) || day.slice(5);
}
