// Brier multiclase (3 resultados). preds: [{p:[pa,pd,pb], o:0|1|2}].
function brier(preds) {
  let s = 0;
  for (const { p, o } of preds) {
    for (let k = 0; k < 3; k++) { const y = (o === k) ? 1 : 0; s += (p[k] - y) ** 2; }
  }
  return s / preds.length;
}

// Log-loss (entropía cruzada). Clampa para evitar log(0).
function logLoss(preds) {
  let s = 0;
  for (const { p, o } of preds) s += -Math.log(Math.max(p[o], 1e-12));
  return s / preds.length;
}

// Quita el overround normalizando a suma 1.
function demargin(implied) {
  const sum = Object.values(implied).reduce((a, b) => a + b, 0);
  const out = {}; for (const k in implied) out[k] = implied[k] / sum;
  return out;
}

// Mezcla modelo y mercado: (1-w)*modelo + w*mercado, por equipo.
function blend(modelP, marketP, w) {
  const out = {}; const keys = new Set([...Object.keys(modelP), ...Object.keys(marketP)]);
  for (const k of keys) out[k] = (1 - w) * (modelP[k] || 0) + w * (marketP[k] || 0);
  return out;
}

export { brier, logLoss, demargin, blend };
