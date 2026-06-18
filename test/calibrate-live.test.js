import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';
import { playedPredictions, gridSearch } from '../calibrate.js';

test('playedPredictions usa los resultados inyectados, no la semilla', () => {
  m.setResults({ played: [{ group:'J', home:'Argentina', away:'Algeria', hs:3, as:0 }], ko: [] });
  const preds = playedPredictions();
  assert.equal(preds.length, 1);
  assert.equal(preds[0].o, 0); // gana local
  m.resetResults();
});

test('gridSearch restaura params al terminar', () => {
  m.resetResults();
  const before = { ...m.params };
  gridSearch();
  assert.deepEqual({ DIV:m.params.DIV, CAP:m.params.CAP, RHO:m.params.RHO },
                   { DIV:before.DIV, CAP:before.CAP, RHO:before.RHO });
});
