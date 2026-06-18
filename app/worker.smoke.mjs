import assert from 'node:assert/strict';
import { runSimulation } from './worker.js';

const results = { played: [{ group:'J', home:'Argentina', away:'Algeria', hs:3, as:0 }], ko: [] };
let progressSeen = 0;
const out = runSimulation(results, 5000, () => progressSeen++);
assert.ok(progressSeen >= 1, 'reporta progreso');
assert.ok(out.S && out.champCount && out.finalPairs, 'devuelve agregados');
assert.ok(out.calibration && typeof out.calibration.logLoss === 'number', 'devuelve calibración');
assert.ok(out.params && typeof out.params.DIV === 'number', 'devuelve params usados');
assert.ok(out.market && typeof out.market === 'object', 'devuelve mercado desmarginado');
console.log('worker smoke OK');
