import { test } from 'node:test';
import assert from 'node:assert/strict';
import { r32, halfOf } from '../data/bracket.js';

test('R32 tiene 16 partidos', () => {
  assert.equal(r32.length, 16);
});

test('cada slot es W/RU de un grupo o un 3.º con set de grupos', () => {
  for (const mt of r32) for (const side of [mt.a, mt.b]) {
    assert.ok(['W', 'RU', '3rd'].includes(side.type), JSON.stringify(side));
    if (side.type === '3rd') assert.ok(Array.isArray(side.from) && side.from.length > 0);
    else assert.ok(typeof side.group === 'string');
  }
});

test('España (W-H) y Argentina (W-J) están en mitades opuestas', () => {
  assert.notEqual(halfOf({ type: 'W', group: 'H' }), halfOf({ type: 'W', group: 'J' }));
});
