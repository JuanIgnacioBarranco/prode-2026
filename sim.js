import { teams, groups } from './data/teams.js';
import * as m from './model.js';
import { demargin, blend } from './metrics.js';
import { championImplied } from './data/market.js';
import { evaluate } from './calibrate.js';

const N = Number(process.argv[2]) || 100000;
const { S } = m.simulateTournament(N);
const pct = x => (100 * x).toFixed(1);

console.log(`=== MUNDIAL 2026 — MONTE CARLO (${N.toLocaleString()} sims, condicionado a lo jugado) ===\n`);

console.log('--- FASE DE GRUPOS: P(gana grupo) / P(avanza) ---');
for (const g in groups) {
  const rows = groups[g].map(t => ({ t, elo: teams[t].elo, wg: S[t].wg, q: S[t].qual })).sort((a, b) => b.q - a.q);
  console.log(`Grupo ${g}`);
  rows.forEach(r => console.log(`   ${r.t.padEnd(20)} ${String(r.elo).padStart(4)}  gana ${pct(r.wg).padStart(4)}%  avanza ${pct(r.q).padStart(4)}%`));
}

console.log('\n--- CANDIDATOS AL TÍTULO: modelo vs mercado vs blend ---');
const market = demargin(championImplied);
const modelChamp = {}; for (const t in S) modelChamp[t] = S[t].champ;
const mix = blend(modelChamp, market, 0.4);
console.log('Equipo                 Modelo  Mercado  Blend');
Object.keys(teams).sort((x, y) => mix[y] - mix[x]).slice(0, 12).forEach(t => {
  console.log(`${t.padEnd(20)} ${pct(S[t].champ).padStart(6)}% ${pct(market[t] || 0).padStart(6)}% ${pct(mix[t]).padStart(6)}%`);
});

console.log('\n--- CALIBRACIÓN (vs partidos jugados) ---');
const cal = evaluate();
console.log(`   Partidos: ${cal.n}  ·  Brier: ${cal.brier.toFixed(4)}  ·  Log-loss: ${cal.logLoss.toFixed(4)}`);
