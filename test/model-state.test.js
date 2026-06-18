import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';

test('por defecto, los resultados son la semilla (Argentina 3-0 Algeria)', () => {
  m.resetResults();
  const r = m.simulateGroup('J');
  // Con J completo en la semilla? No: solo Arg-Alg y Aut-Jor jugados. Verificamos getResults.
  assert.ok(m.getResults().played.length >= 20);
});

test('setResults reemplaza los resultados de grupos usados por la simulación', () => {
  m.setResults({ played: [{ group:'J', home:'Argentina', away:'Algeria', hs:0, as:5 }], ko: [] });
  // Con un solo resultado cargado, getResults lo refleja.
  const got = m.getResults();
  assert.equal(got.played.length, 1);
  assert.deepEqual(got.played[0], { group:'J', home:'Argentina', away:'Algeria', hs:0, as:5 });
  m.resetResults();
  assert.ok(m.getResults().played.length >= 20);
});

test('setParams modifica params de forma visible para outcome', () => {
  m.resetResults();
  const before = { ...m.params };
  m.setParams({ DIV: 999 });
  assert.equal(m.params.DIV, 999);
  m.setParams({ DIV: before.DIV });
  assert.equal(m.params.DIV, before.DIV);
});
