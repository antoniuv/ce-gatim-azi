import test from 'node:test';
import assert from 'node:assert/strict';
import { PER_100, nutrition } from '../lib/nutrition.mjs';
import { INGREDIENTS } from '../lib/ingredients.mjs';
import { RECIPES } from '../lib/recipes.mjs';

test('every ingredient has values, and the energy agrees with the nutrients', () => {
  assert.deepEqual(Object.keys(PER_100).sort(), Object.keys(INGREDIENTS).sort());
  for (const [id, [kcal, p, c, f, fibre, share = 1]] of Object.entries(PER_100)) {
    const sum = 4 * p + 4 * c + 9 * f + 2 * fibre;
    assert.ok(Math.abs(sum - kcal) <= Math.max(20, kcal * .12), `${id}: ${kcal} kcal, nutrients say ${sum}`);
    assert.ok(p + c + f + fibre <= 100.5 && share > 0 && share <= 1, id);
  }
});
test('pieces, bones and frying oil are counted properly', () => {
  const one = ing => nutrition({ serves: 1, ing: [ing] }).total[0];
  assert.equal(one({ id: 'eggs', qty: 2 }), 138); // two 55 g eggs without the shell
  assert.equal(one({ id: 'chicken_legs', qty: 1000 }), 1562);
  assert.equal(one({ id: 'oil', qty: 300, eaten: 80 }), 662);
  for (const r of RECIPES) for (const i of r.ing) if (i.id === 'oil' || i.id === 'olive_oil') assert.ok(i.qty < 150 || i.eaten < i.qty, `${r.id}: say how much oil is eaten`);
});
test('every dish has believable values for one person', () => {
  for (const r of RECIPES) { const [kcal, protein] = nutrition(r).total; assert.ok(kcal >= 200 && kcal <= 1600 && protein >= 4, `${r.id} ${kcal} kcal, ${protein} g protein`); }
});
