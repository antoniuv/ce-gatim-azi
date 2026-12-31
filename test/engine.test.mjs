import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, priceOn, buy, route, km, nearestStores, suggest, estimate, holidayKey } from '../public/engine.js';

const ing = { rice: { id: 'rice', unit: 'g', fallback: 10, sprite: 'grain' }, eggs: { id: 'eggs', unit: 'buc', fallback: 1, sprite: 'egg' }, salt: { id: 'salt', unit: 'g', fallback: 100, sprite: 'powder' } };
const p = (chain, price, amount, x = {}) => ({ chain, price, amount, pack: { qty: amount, unit: 'g' }, deal: true, from: '2026-12-28', to: '2027-01-03', ...x });
const recipe = { id: 'r', cuisine: 'ro', interest: 3, time: 20, serves: 4, ing: [{ id: 'rice', qty: 500 }, { id: 'eggs', qty: 4 }, { id: 'salt', qty: 5 }] };
const base = (over = {}) => ({
  ingredients: ing, pantry: new Set(['salt']), cards: true, people: 4, maxStops: 2, day: '2026-12-31', days: ['2026-12-31'],
  origin: { lat: 44.43, lon: 26.1 }, near: { lidl: { chain: 'lidl', lat: 44.431, lon: 26.1 }, penny: { chain: 'penny', lat: 44.432, lon: 26.1 } },
  catalogue: { rice: [p('lidl', 5, 1000), p('penny', 20, 1000)], eggs: [p('lidl', 30, 10), p('penny', 8, 10)] }, ...over,
});

test('offers only count while valid', () => {
  assert.equal(priceOn(p('lidl', 5, 1), '2026-12-27'), null);
  assert.equal(priceOn(p('lidl', 5, 1), '2027-01-04'), null);
  assert.equal(priceOn(p('lidl', 5, 1), '2027-01-03').price, 5);
  assert.deepEqual(priceOn({ price: 5, oldPrice: 9, regular: false, from: null, to: '2026-12-31', deal: true }, '2027-01-02'), { price: 9, deal: false });
});
test('whole packs are paid for, loose goods by weight', () => {
  assert.equal(buy(ing.rice, p('lidl', 5, 400), 500, 5).packs, 2);
  assert.equal(buy(ing.rice, p('lidl', 5, 450), 500, 5).packs, 1);
  assert.equal(buy(ing.rice, p('lidl', 10, 1000, { pack: { loose: true } }), 500, 10).cost, 5);
});
test('splits the shop when that saves enough, stays in one when told to', () => {
  const two = plan(recipe, base()); assert.equal(two.stops.length, 2); assert.equal(two.total, 13);
  const one = plan(recipe, base({ maxStops: 1 })); assert.equal(one.stops.length, 1); assert.equal(one.stops[0].store.chain, 'penny'); assert.equal(one.total, 28);
});
test('does not send you to a second shop for small change', () => {
  const c = base(); c.catalogue.eggs[0].price = 9; assert.equal(plan(recipe, c).stops.length, 1);
});
test('pantry items cost nothing, and exact shops are respected', () => {
  const r = plan(recipe, base({ exact: ['lidl'] })); assert.deepEqual(r.home, ['salt']); assert.equal(r.total, 35);
});
test('card-only offers can be left out', () => {
  const c = base({ cards: false, maxStops: 1 }); c.catalogue.eggs[1].card = true; c.near = { penny: c.near.penny };
  const items = plan(recipe, c).stops[0].items; assert.ok(items.find(i => i.id === 'eggs').est);
});
test('estimates use regular prices and are flagged', () => {
  const e = estimate(ing.rice, [p('auchan', 7, 1000, { regular: true })], 500); assert.equal(e.cost, 7.7); assert.ok(e.est);
});
test('item costs add up to the total', () => {
  const r = plan(recipe, base()); const sum = r.stops.flatMap(s => s.items).reduce((a, i) => a + i.cost, 0); assert.ok(Math.abs(sum - r.total) < 0.01);
});
test('route takes the shortest loop and distance is right', () => {
  assert.ok(Math.abs(km({ lat: 44.4268, lon: 26.1025 }, { lat: 46.7712, lon: 23.6236 }) - 324) < 5);
  const o = { lat: 0, lon: 0 }, a = { lat: 0, lon: 1 }, b = { lat: 0, lon: 2 }, c = { lat: 1, lon: 2 };
  const r = route(o, [b, a, c]); assert.ok(r.km <= km(o, a) + km(a, b) + km(b, c) + km(c, o) + 1e-9);
});
test('radius and chain filters', () => {
  const s = [{ chain: 'lidl', lat: 44.44, lon: 26.1 }, { chain: 'lidl', lat: 44.431, lon: 26.1 }, { chain: 'penny', lat: 45, lon: 26.1 }];
  const n = nearestStores({ lat: 44.43, lon: 26.1 }, s, 5, new Set(['lidl', 'penny'])); assert.equal(n.lidl.lat, 44.431); assert.equal(n.penny, undefined);
});
test('a dish waits for a later day only if that is cheaper', () => {
  const c = base({ days: ['2026-12-31', '2027-01-04'] }); c.catalogue.rice.push(p('lidl', 1, 1000, { from: '2027-01-04', to: '2027-01-10' })); c.catalogue.eggs.push(p('lidl', 2, 10, { from: '2027-01-04', to: '2027-01-10' }));
  assert.equal(suggest([recipe], c, { mood: 'cheap' })[0].day, '2027-01-04');
});
test('a shop with no listed price never beats one with real prices', () => {
  const c = base({ maxStops: 1 }); c.near.kaufland = { chain: 'kaufland', lat: 44.43, lon: 26.1 };
  c.catalogue.rice.push(p('auchan', 1, 1000, { regular: true })); c.catalogue.eggs.push(p('auchan', 1, 10, { regular: true }));
  assert.notEqual(plan(recipe, c).stops[0].store.chain, 'kaufland');
});
test('Orthodox Easter and the days around it', () => {
  for (const d of ['2024-05-05', '2025-04-20', '2026-04-12', '2027-05-02', '2028-04-16']) assert.equal(holidayKey(d), 'easter', d);
  assert.equal(holidayKey('2027-04-30'), 'goodFriday'); assert.equal(holidayKey('2027-06-21'), 'whitMonday'); assert.equal(holidayKey('2026-12-25'), '12-25');
});
