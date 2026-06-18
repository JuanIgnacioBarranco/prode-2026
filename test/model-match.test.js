import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';

test('adv: el anfitrión suma localía contra no-anfitrión', () => {
  assert.equal(m.adv('Mexico', 'South Korea'), 100);
  assert.equal(m.adv('South Korea', 'Mexico'), -100);
  assert.equal(m.adv('Spain', 'Uruguay'), 0);
});

test('lambdas: el favorito tiene mayor lambda', () => {
  const [la, lb] = m.lambdas('Spain', 'Curacao');
  assert.ok(la > lb);
  assert.ok(lb >= m.params.FLOOR - 1e-9);
});

test('outcome: las tres probabilidades suman ~1', () => {
  const [pa, pd, pb] = m.outcome('France', 'Iraq');
  assert.ok(Math.abs(pa + pd + pb - 1) < 1e-6);
  assert.ok(pa > pb); // Francia favorita
});

test('Dixon-Coles sube los empates vs Poisson independiente', () => {
  // mismo lambda para ambos: comparar P(empate) con y sin corrección
  const withDC = m.outcome('Spain', 'Spain');        // la=lb=MU/2
  const pdDC = withDC[1];
  const savedRho = m.params.RHO; m.params.RHO = 0;    // apagar corrección
  const pdIndep = m.outcome('Spain', 'Spain')[1];
  m.params.RHO = savedRho;                            // restaurar
  assert.ok(pdDC > pdIndep, `DC ${pdDC} debería superar indep ${pdIndep}`);
});

test('modalScore devuelve el marcador más probable como enteros', () => {
  const [sa, sb] = m.modalScore('Spain', 'Curacao');
  assert.ok(Number.isInteger(sa) && Number.isInteger(sb));
  assert.ok(sa >= sb);
});
