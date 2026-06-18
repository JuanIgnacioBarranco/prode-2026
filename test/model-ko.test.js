import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';

test('findKO devuelve el ganador fijado en cualquier orden', () => {
  m.setResults({ played: [], ko: [{ round:'R16', a:'France', b:'Senegal', winner:'France', sa:2, sb:1 }] });
  assert.equal(m.findKO('France', 'Senegal', 'R16'), 'France');
  assert.equal(m.findKO('Senegal', 'France', 'R16'), 'France');
  assert.equal(m.findKO('France', 'Senegal', 'QF'), null); // otra ronda
  assert.equal(m.findKO('France', 'Brazil', 'R16'), null); // otro cruce
  m.resetResults();
});

test('koSample respeta el lock sin importar las probabilidades', () => {
  m.setResults({ played: [], ko: [{ round:'F', a:'Curacao', b:'Spain', winner:'Curacao' }] });
  // Curazao es muy inferior; sin lock casi nunca gana. Con lock, siempre.
  for (let i = 0; i < 50; i++) assert.equal(m.koSample('Curacao', 'Spain', 'F'), 'Curacao');
  m.resetResults();
});

test('sin lock, koSample sigue devolviendo uno de los dos equipos', () => {
  m.resetResults();
  const w = m.koSample('Spain', 'Curacao', 'R32');
  assert.ok(w === 'Spain' || w === 'Curacao');
});
