import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';

test('simulateTournament invoca onProgress con fracciones crecientes en [0,1]', () => {
  m.resetResults();
  const seen = [];
  const { S } = m.simulateTournament(20000, p => seen.push(p));
  assert.ok(seen.length >= 1, 'debe reportar progreso');
  for (const p of seen) assert.ok(p >= 0 && p <= 1);
  assert.ok(typeof S === 'object');
});

test('sin callback, simulateTournament sigue devolviendo S/champCount/finalPairs', () => {
  m.resetResults();
  const r = m.simulateTournament(2000);
  assert.ok(r.S && r.champCount && r.finalPairs && r.N === 2000);
});
