import { test } from 'node:test';
import assert from 'node:assert/strict';
import { played, findPlayed } from '../data/results.js';

test('solo hay resultados de tiempo completo (24 finales al 18/06)', () => {
  assert.equal(played.length, 24, `se esperaban 24 finales, hay ${played.length}`);
});

test('findPlayed devuelve goles para el equipo a, en cualquier orden', () => {
  // Australia 2-0 Turkey (Australia local en data)
  assert.deepEqual(findPlayed('Australia', 'Turkey'), [2, 0]);
  assert.deepEqual(findPlayed('Turkey', 'Australia'), [0, 2]);
  // Netherlands 2-2 Japan: ya finalizado (estaba pendiente en el corte del 14/06)
  assert.deepEqual(findPlayed('Netherlands', 'Japan'), [2, 2]);
  assert.deepEqual(findPlayed('Argentina', 'Algeria'), [3, 0]);
  // Grupos K/L jornada 1 (17/06)
  assert.deepEqual(findPlayed('England', 'Croatia'), [4, 2]);
  assert.deepEqual(findPlayed('Colombia', 'Uzbekistan'), [3, 1]);
});

test('findPlayed devuelve null si no se jugó (jornada 2 en adelante)', () => {
  assert.equal(findPlayed('Portugal', 'Colombia'), null);
  assert.equal(findPlayed('England', 'Panama'), null);
});
