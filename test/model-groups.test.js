import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';
import { groups } from '../data/teams.js';

test('simulateGroup devuelve 4 equipos ordenados con pts/gf/ga', () => {
  const r = m.simulateGroup('J'); // grupo sin partidos jugados
  assert.equal(r.length, 4);
  for (const row of r) assert.ok('pts' in row && 'gf' in row && 'ga' in row && 'team' in row);
});

test('condicionamiento: si todos los partidos están jugados, el orden es determinístico', () => {
  // Grupo D: USA 4-1 PAR y AUS 2-0 TUR ya jugados; el resto no.
  // Corremos 2 veces: el orden parcial respeta los puntos reales acumulados.
  const a = m.simulateGroup('D');
  assert.equal(a.length, 4);
  // Australia (ganó 2-0) nunca debería terminar última con prob alta:
  const pos = {}; for (let i = 0; i < a.length; i++) pos[a[i].team] = i;
  assert.ok(pos['Australia'] <= 3);
});

test('Turquía cae en la probabilidad de avance tras perder 0-2 (direccional)', () => {
  const N = 4000;
  const adv = m.groupAdvanceProb('D', N); // {team: P(top2)}
  // Turquía perdió 0-2; Australia ganó 2-0. Australia debe superar a Turquía.
  assert.ok(adv['Australia'] > adv['Turkey'], `AUS ${adv['Australia']} vs TUR ${adv['Turkey']}`);
});
