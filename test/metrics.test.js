import { test } from 'node:test';
import assert from 'node:assert/strict';
import { brier, logLoss, demargin, blend } from '../metrics.js';
import { championImplied } from '../data/market.js';

test('brier=0 con predicción perfecta', () => {
  assert.equal(brier([{ p: [1, 0, 0], o: 0 }]), 0);
});

test('logLoss penaliza la predicción equivocada', () => {
  const good = logLoss([{ p: [0.9, 0.05, 0.05], o: 0 }]);
  const bad  = logLoss([{ p: [0.05, 0.05, 0.9], o: 0 }]);
  assert.ok(bad > good);
});

test('demargin normaliza a suma 1', () => {
  const d = demargin({ A: 0.6, B: 0.6 }); // suma 1.2
  assert.ok(Math.abs(d.A + d.B - 1) < 1e-9);
  assert.ok(Math.abs(d.A - 0.5) < 1e-9);
});

test('blend(w) interpola entre modelo y mercado', () => {
  const b = blend({ A: 0.2 }, { A: 0.4 }, 0.5);
  assert.ok(Math.abs(b.A - 0.3) < 1e-9);
});

test('championImplied trae al menos 15 equipos con probabilidad', () => {
  assert.ok(Object.keys(championImplied).length >= 15);
  assert.ok(championImplied['Spain'] > 0);
});
