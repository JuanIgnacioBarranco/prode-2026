// Web Worker: recalibra + simula. También exporta runSimulation para testear en Node.
import * as m from '../model.js';
import { gridSearch } from '../calibrate.js';
import { demargin } from '../metrics.js';
import { championImplied } from '../data/market.js';

export function runSimulation(results, N, onProgress) {
  m.setResults(results);
  // Recalibrar solo si hay al menos un partido de grupo cargado.
  if (m.getResults().played.length > 0) {
    const best = gridSearch();
    m.setParams(best.params);
  }
  const { S, champCount, finalPairs } = m.simulateTournament(N, onProgress);
  const cal = (() => {
    // Calibración con los params ya seteados.
    const preds = m.getResults().played.map(({ home, away, hs, as: as_ }) => {
      const [pa, pd, pb] = m.outcome(home, away, m.params.MU_GROUP);
      return { p:[pa,pd,pb], o: hs > as_ ? 0 : (hs === as_ ? 1 : 2) };
    });
    let brier = 0, ll = 0;
    for (const { p, o } of preds) {
      for (let k = 0; k < 3; k++) { const y = o === k ? 1 : 0; brier += (p[k]-y)**2; }
      ll += -Math.log(Math.max(p[o], 1e-12));
    }
    const n = preds.length || 1;
    return { brier: brier/n, logLoss: ll/n, n: preds.length };
  })();
  return { S, champCount, finalPairs, params: { ...m.params }, calibration: cal, market: demargin(championImplied) };
}

// Contexto Worker: escuchar mensajes (no se ejecuta en Node).
if (typeof self !== 'undefined' && typeof self.postMessage === 'function' && typeof window === 'undefined') {
  self.onmessage = (e) => {
    if (e.data?.type !== 'run') return;
    const { results, N } = e.data;
    const out = runSimulation(results, N, pct => self.postMessage({ type:'progress', pct }));
    self.postMessage({ type:'done', ...out });
  };
}
