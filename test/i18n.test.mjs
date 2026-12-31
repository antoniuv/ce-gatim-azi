import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXT, roCount } from '../public/i18n.js';

test('both languages have the same texts', () => {
  const walk = (a, b, path) => { for (const k of Object.keys(a)) { assert.ok(k in b, `missing ${path}${k}`); assert.equal(typeof b[k], typeof a[k], path + k); if (a[k] && typeof a[k] === 'object') walk(a[k], b[k], path + k + '.'); } };
  walk(TEXT.en, TEXT.ro, ''); walk(TEXT.ro, TEXT.en, '');
  for (const l of ['en', 'ro']) for (const k of ['mood', 'when', 'people', 'cuisine', 'stops', 'radius', 'place']) assert.ok(TEXT[l].sentence.includes(`{${k}}`), `${l} ${k}`);
});
test('Romanian counting', () => {
  assert.deepEqual([1, 2, 19, 20, 44, 101, 119, 140].map(n => roCount(n, 'ofertă', 'oferte')), ['1 ofertă', '2 oferte', '19 oferte', '20 de oferte', '44 de oferte', '101 oferte', '119 oferte', '140 de oferte']);
});
