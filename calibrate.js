import * as m from './model.js';
import { brier, logLoss } from './metrics.js';

// Para cada partido jugado: predicción 1X2 del modelo (con MU_GROUP) y resultado real.
// Lee del estado inyectado (m.getResults().played), no de la semilla estática.
function playedPredictions() {
  return m.getResults().played.map(({ home, away, hs, as: as_ }) => {
    const [pa, pd, pb] = m.outcome(home, away, m.params.MU_GROUP);
    const o = hs > as_ ? 0 : (hs === as_ ? 1 : 2);
    return { p: [pa, pd, pb], o };
  });
}

function evaluate() {
  const preds = playedPredictions();
  return { brier: brier(preds), logLoss: logLoss(preds), n: preds.length };
}

// Grid-search de DIV/CAP/RHO minimizando log-loss sobre los partidos jugados.
function gridSearch() {
  const DIVs = [200, 225, 250, 275, 300, 350];
  const CAPs = [2.5, 3.0, 3.5];
  const RHOs = [-0.18, -0.15, -0.12, -0.08, 0];
  const saved = { ...m.params };
  let best = { logLoss: Infinity, params: { ...m.params } };
  for (const DIV of DIVs) for (const CAP of CAPs) for (const RHO of RHOs) {
    m.params.DIV = DIV; m.params.CAP = CAP; m.params.RHO = RHO;
    const ll = logLoss(playedPredictions());
    if (ll < best.logLoss) best = { logLoss: ll, params: { DIV, CAP, RHO } };
  }
  Object.assign(m.params, saved); // restaurar el estado global
  return best;
}

// Guard de CLI: solo en Node. En el navegador typeof process === 'undefined',
// así nunca se intenta importar 'node:url' (rompería el Worker del browser).
if (typeof process !== 'undefined' && Array.isArray(process.argv) && process.argv[1]) {
  import('node:url').then(({ pathToFileURL }) => {
    if (import.meta.url === pathToFileURL(process.argv[1]).href) {
      console.log('Calibración base:', evaluate());
      console.log('Mejor grid:', gridSearch());
    }
  });
}

export { playedPredictions, evaluate, gridSearch };
