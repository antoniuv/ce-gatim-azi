import test from 'node:test';
import assert from 'node:assert/strict';
import { matches, buildCatalogue, INGREDIENTS } from '../lib/ingredients.mjs';
import { RECIPES, CUISINES } from '../lib/recipes.mjs';
import { parsePack } from '../lib/util.mjs';
import { parse as penny } from '../lib/scrapers/penny.mjs';

const o = (name, chain = 'lidl', detail = '') => ({ name, chain, detail });
test('real products match', () => {
  for (const [id, name] of [['pork_neck', 'HANUL BOIERESC CEAFA PORC FARA OS FELIATA'], ['chicken_legs', 'Pulpe de pui, superioare și inferioare'], ['eggs', 'Oua de gaina Pouce, marimea M'],
    ['potatoes', 'Cartofi albi'], ['chickpeas', 'Năut'], ['telemea', 'NAPOLACT TELEMEA VACA'], ['cascaval', 'PILOS Cașcaval Dalia'], ['honey', 'PENNY MIERE TEI'], ['minced', 'HB CARNE TOCATA AMESTEC 500G']])
    assert.ok(matches(id, o(name)), `${id} <- ${name}`);
});
test('look-alikes do not', () => {
  for (const [id, name] of [['eggs', 'Farfalle Cu Oua 250G'], ['apples', 'PUR MERE/LAMAIE DETERGENT DE VASE'], ['milk', 'FULGA LAPTE UHT CU CACAO'], ['potatoes', 'CARTOFI DULCI'], ['mushrooms', 'Pizza cu sunca si ciuperci'],
    ['cascaval', 'Cizi Biscuiţi cașcaval 70 g'], ['minced', 'Conserva cu carne tocata de porc'], ['yogurt', 'PILOS Iaurt de băut'], ['pork_neck', 'CEAFA PORC CRUD USCATA FELIATA'], ['tomatoes', 'Portocale rosii, 1 kg'], ['chickpeas', 'Nucina Năut glazurat'], ['oil', 'File de ton în ulei de floarea-soarelui']])
    assert.ok(!matches(id, o(name)), `${id} must not take ${name}`);
});
test('pack sizes', () => {
  assert.deepEqual(parsePack('2 x 1,5 l'), { qty: 3000, unit: 'ml' });
  assert.deepEqual(parsePack('4 bucăți'), { qty: 4, unit: 'buc' });
  assert.deepEqual(parsePack('per 100 g'), { qty: 100, unit: 'g', loose: true });
  assert.deepEqual(parsePack('1 kg'), { qty: 1000, unit: 'g' });
  assert.equal(parsePack('diverse'), null);
});
test('a misread pack size is thrown out', () => {
  const c = buildCatalogue([{ name: 'Orez', chain: 'lidl', price: 9, pack: { qty: 10, unit: 'g' }, detail: '' }]);
  assert.equal(c.rice.length, 0);
});
test('every recipe is complete and consistent', () => {
  const scenes = new Set(['chop', 'fry', 'boil', 'simmer', 'bake', 'mix', 'roll', 'grate', 'marinate', 'blend', 'serve']);
  assert.equal(new Set(RECIPES.map(r => r.id)).size, RECIPES.length);
  for (const r of RECIPES) {
    assert.ok(CUISINES[r.cuisine], r.id);
    assert.ok(r.tools.length && r.steps.at(-1).scene === 'serve', r.id);
    const ids = new Set(r.ing.map(i => i.id)), seen = new Set(r.steps.flatMap(s => s.use));
    for (const i of r.ing) { assert.ok(INGREDIENTS[i.id], `${r.id}: ${i.id}`); assert.ok(i.qty > 0, r.id); }
    for (const u of seen) assert.ok(ids.has(u), `${r.id} step uses ${u}, not in its list`);
    for (const s of r.steps) assert.ok(scenes.has(s.scene), `${r.id}: ${s.scene}`);
  }
});
test('every cuisine has a fasting dish', () => {
  for (const c of Object.keys(CUISINES)) assert.ok(RECIPES.some(r => r.cuisine === c && r.fasting), c);
});
test('Penny takes the card price and marks it', () => {
  const [p] = penny(`<li data-test="product-tile" data-product-slug="kiwi"><h3 data-test="product-title">KIWI • KIWI</h3><ul data-test="product-information-piece-description"><li>1 kg</li></ul>
  <div data-test="product-price-validity"><div>de mi 30.12.2026</div><div>până ma 05.01.2027</div></div>
  <div data-test="product-price-type"><div data-test="product-price-type-price-label">preț fără PENNY card</div><span class="x-price-value__main">12,99 LEI</span></div>
  <div data-test="product-price-type"><div data-test="product-price-type-price-label">preț cu PENNY card</div><span class="x-price-value__main">8,49 LEI</span></div></li>`);
  assert.equal(p.price, 8.49); assert.equal(p.oldPrice, 12.99); assert.ok(p.card); assert.equal(p.from, '2026-12-30'); assert.equal(p.to, '2027-01-05');
});
test('every recipe has complete Romanian text', async () => {
  const { RO, CUISINES_RO } = await import('../lib/recipes.ro.mjs');
  assert.deepEqual(Object.keys(RO).sort(), RECIPES.map(r => r.id).sort());
  assert.deepEqual(Object.keys(CUISINES_RO).sort(), Object.keys(CUISINES).sort());
  for (const r of RECIPES) {
    const [title, blurb, tools, steps] = RO[r.id];
    assert.ok(title && blurb && steps.every(Boolean), r.id);
    assert.equal(steps.length, r.steps.length, `${r.id}: steps`);
    assert.equal(tools.split(', ').length, r.tools.length, `${r.id}: tools`);
    assert.ok(!/[şţŞŢ]/.test(JSON.stringify(RO[r.id])), `${r.id}: old cedilla letters`);
  }
});
test('new pantry goods are told apart', () => {
  assert.ok(matches('jam', o('Gem de caise Arovit 360 g'))); assert.ok(!matches('jam', o('Salata Little Gem, 300 g')));
  assert.ok(matches('chicken_liver', o('Ficat de pui La Provincia, 500 g'))); assert.ok(!matches('chicken_liver', o('Pate din ficat de pui Pepe, 50 g')));
  assert.ok(matches('noodles', o('Taitei lati cu oua Baneasa, 200 g'))); assert.ok(!matches('noodles', o('Taitei instant cu legume Knorr Asia Noodles, 70 g')));
  assert.ok(matches('ham', o('Sunca Praga feliata Fox, 125 g'))); assert.ok(!matches('ham', o('Pizza Guseppe Dr. Oetker cu sunca si ciuperci, 425 g')));
  assert.ok(matches('oranges', o('Portocale, 1.5 kg'))); assert.ok(!matches('pumpkin', o('Placinta cu dovleac Auchan, 650 g')));
  // these would break a fast
  assert.ok(!matches('pasta', o('Farfalle Cu Oua 250G Reflets De France'))); assert.ok(!matches('olives', o('Masline umplute cu branza Meggle, 210 g'))); assert.ok(!matches('coconut_milk', o('Supa tailandeza cu lapte de cocos si pui Auchan, 350 g')));
  assert.ok(matches('pickles', o('FRESHONA Castraveți murați'))); assert.ok(!matches('cucumber', o('FRESHONA Castraveți murați')));
});
