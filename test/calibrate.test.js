import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playedPredictions, evaluate, gridSearch } from '../calibrate.js';

test('playedPredictions arma una predicción 1X2 por partido jugado', () => {
  const preds = playedPredictions();
  assert.ok(preds.length >= 9);
  for (const p of preds) {
    assert.ok(Math.abs(p.p[0] + p.p[1] + p.p[2] - 1) < 1e-6);
    assert.ok([0, 1, 2].includes(p.o));
  }
});

test('evaluate devuelve brier y logLoss numéricos', () => {
  const r = evaluate();
  assert.ok(Number.isFinite(r.brier) && Number.isFinite(r.logLoss));
});

test('gridSearch encuentra params que no empeoran el logLoss base', () => {
  const base = evaluate().logLoss;
  const best = gridSearch();
  assert.ok(best.logLoss <= base + 1e-9, `best ${best.logLoss} vs base ${base}`);
});
