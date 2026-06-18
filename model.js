import { teams, hosts, HOST_ADV, groups } from './data/teams.js';
import { played as seedPlayed } from './data/results.js';
import { r32 } from './data/bracket.js';

// Constantes calibrables. Minimizan log-loss sobre los partidos jugados (gridSearch).
// Recalibrado al 18/06 con n=24 (antes n=20): base log-loss=0.9523 (sin cambio de params) →
//   optimizado log-loss=0.9523 con DIV=275, CAP=2.5, RHO=-0.18 (params sin cambio).
// Con n=24 (grupos K/L j1 agregados) el grid confirma los mismos parámetros; el log-loss
// base sube marginalmente (0.9519→0.9523) por los 4 nuevos partidos (empate Portugal
// 1-1, goleada Inglaterra 4-2), que no mueven el óptimo pero sí suben el promedio base.
// Nota: la calibración es in-sample y la muestra sigue siendo chica; re-calibrar al
//       acumularse más partidos.
const params = {
  DIV: 275,        // escala Elo -> supremacía de goles (calibrado n=24, antes 225)
  CAP: 2.5,        // tope de |supremacía| (calibrado n=24, antes 3.0)
  FLOOR: 0.18,     // piso de lambda
  RHO: -0.18,      // Dixon-Coles (negativo => más empates/marcadores bajos; calibrado n=24)
  MU_GROUP: 2.6,   // goles totales esperados en fase de grupos
  MU_KO: 2.3,      // goles totales esperados en eliminatorias
};

// --- Estado de resultados inyectable (default = semilla) ---
let _played = seedPlayed.slice();   // resultados de grupos full-time
let _ko = [];                       // locks de KO: {round,a,b,winner,sa?,sb?}

function setResults({ played = [], ko = [] } = {}) {
  _played = played.slice();
  _ko = ko.slice();
}
function getResults() { return { played: _played.slice(), ko: _ko.slice() }; }
function resetResults() { _played = seedPlayed.slice(); _ko = []; }
function setParams(p) { Object.assign(params, p); }

// Marcador full-time del cruce a-b (en cualquier orden), o null.
function findPlayed(a, b) {
  for (const mt of _played) {
    if (mt.home === a && mt.away === b) return [mt.hs, mt.as];
    if (mt.home === b && mt.away === a) return [mt.as, mt.hs];
  }
  return null;
}

// Localía: +HOST_ADV al anfitrión cuando enfrenta a un no-anfitrión; si no, 0.
function adv(a, b) {
  const ah = hosts.has(a), bh = hosts.has(b);
  if (ah && !bh) return HOST_ADV;
  if (bh && !ah) return -HOST_ADV;
  return 0;
}

// Goles esperados (lambda) de cada equipo para un partido.
function lambdas(a, b, mu = params.MU_GROUP) {
  let d = ((teams[a].elo - teams[b].elo) + adv(a, b)) / params.DIV;
  if (d > params.CAP) d = params.CAP; else if (d < -params.CAP) d = -params.CAP;
  let la = (mu + d) / 2, lb = (mu - d) / 2;
  if (la < params.FLOOR) la = params.FLOOR;
  if (lb < params.FLOOR) lb = params.FLOOR;
  return [la, lb];
}

function pois(k, l) { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; }

// Corrección Dixon-Coles (1997) para marcadores bajos.
function tau(x, y, la, lb, rho) {
  if (x === 0 && y === 0) return 1 - la * lb * rho;
  if (x === 0 && y === 1) return 1 + la * rho;
  if (x === 1 && y === 0) return 1 + lb * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1;
}

// Distribución conjunta de marcador (grilla 0..MAXG), con DC, normalizada.
const MAXG = 8;
function scoreMatrix(a, b, mu = params.MU_GROUP) {
  const [la, lb] = lambdas(a, b, mu);
  const M = []; let total = 0;
  for (let x = 0; x <= MAXG; x++) {
    M[x] = [];
    for (let y = 0; y <= MAXG; y++) {
      const p = pois(x, la) * pois(y, lb) * tau(x, y, la, lb, params.RHO);
      M[x][y] = p; total += p;
    }
  }
  for (let x = 0; x <= MAXG; x++) for (let y = 0; y <= MAXG; y++) M[x][y] /= total;
  return M;
}

// [P(gana a), P(empate), P(gana b)]
function outcome(a, b, mu = params.MU_GROUP) {
  const M = scoreMatrix(a, b, mu);
  let pa = 0, pd = 0, pb = 0;
  for (let x = 0; x <= MAXG; x++) for (let y = 0; y <= MAXG; y++) {
    if (x > y) pa += M[x][y]; else if (x === y) pd += M[x][y]; else pb += M[x][y];
  }
  return [pa, pd, pb];
}

// Marcador más probable (argmax de la conjunta) como [golesA, golesB].
function modalScore(a, b, mu = params.MU_GROUP) {
  const M = scoreMatrix(a, b, mu);
  let best = [0, 0], bv = -1;
  for (let x = 0; x <= MAXG; x++) for (let y = 0; y <= MAXG; y++) {
    if (M[x][y] > bv) { bv = M[x][y]; best = [x, y]; }
  }
  return best;
}


// Muestreo de un marcador (Poisson independiente; la corrección DC afecta
// sobre todo a las probabilidades analíticas mostradas, no al agregado MC).
function samplePoisson(l) {
  if (l <= 0) return 0;
  const L = Math.exp(-l); let k = 0, p = 1;
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
}
function sampleScore(a, b, mu = params.MU_GROUP) {
  const [la, lb] = lambdas(a, b, mu);
  return [samplePoisson(la), samplePoisson(lb)];
}

// Simula (o condiciona) el round-robin de un grupo y devuelve la tabla ordenada.
function simulateGroup(g) {
  const gt = groups[g];
  const st = {}; gt.forEach(t => st[t] = { team: t, pts: 0, gf: 0, ga: 0 });
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const real = findPlayed(gt[i], gt[j]);
    const [x, y] = real ? real : sampleScore(gt[i], gt[j]);
    st[gt[i]].gf += x; st[gt[i]].ga += y; st[gt[j]].gf += y; st[gt[j]].ga += x;
    if (x > y) st[gt[i]].pts += 3; else if (y > x) st[gt[j]].pts += 3;
    else { st[gt[i]].pts++; st[gt[j]].pts++; }
  }
  return gt.slice().map(t => st[t]).sort((p, q) =>
    (q.pts - p.pts) || ((q.gf - q.ga) - (p.gf - p.ga)) || (q.gf - p.gf) || (Math.random() - 0.5)
  );
}

// P(terminar en top-2) por equipo del grupo, sobre N simulaciones.
function groupAdvanceProb(g, N = 10000) {
  const cnt = {}; groups[g].forEach(t => cnt[t] = 0);
  for (let s = 0; s < N; s++) {
    const r = simulateGroup(g);
    cnt[r[0].team]++; cnt[r[1].team]++;
  }
  const out = {}; for (const t in cnt) out[t] = cnt[t] / N;
  return out;
}


// Ganador fijado del cruce KO {a,b} en una ronda, o null.
function findKO(a, b, round) {
  for (const k of _ko) {
    if (k.round === round && ((k.a === a && k.b === b) || (k.a === b && k.b === a))) return k.winner;
  }
  return null;
}

// Resolución KO: si el cruce está fijado, devuelve el ganador real; si no,
// 90' por el modelo de goles (MU_KO) y empate -> penales 50/50.
function koSample(a, b, round) {
  const locked = findKO(a, b, round);
  if (locked) return locked;
  const [pa, pd, pb] = outcome(a, b, params.MU_KO);
  const r = Math.random();
  if (r < pa) return a;
  if (r < pa + pb) return b;
  return Math.random() < 0.5 ? a : b;
}
// P(a avanza) analítica para el reporte: gana en 90' + mitad de los empates.
function pAdvance(a, b) {
  const [pa, pd] = outcome(a, b, params.MU_KO);
  return pa + pd / 2;
}

// Asigna los 8 mejores terceros a los slots '3rd' respetando el set `from`.
// thirds: [{team, g}] de los 8 grupos clasificados. Un greedy ingenuo puede meter
// un tercero en un slot que su grupo no permite; por diseño de FIFA (Anexo C) siempre
// existe un emparejamiento perfecto, así que usamos matching bipartito por caminos
// aumentantes (Kuhn) sobre 8 nodos: garantiza que cada slot reciba un grupo permitido.
function assignThirds(slots, thirds) {
  const n = slots.length;
  const slotTeam = new Array(n).fill(-1); // slotTeam[s] = índice del tercero asignado al slot s
  const augment = (ti, seen) => {
    for (let s = 0; s < n; s++) {
      if (seen[s] || !slots[s].from.includes(thirds[ti].g)) continue;
      seen[s] = true;
      if (slotTeam[s] === -1 || augment(slotTeam[s], seen)) { slotTeam[s] = ti; return true; }
    }
    return false;
  };
  for (let ti = 0; ti < thirds.length; ti++) augment(ti, new Array(n).fill(false));
  for (let s = 0; s < n; s++) slots[s].team = slotTeam[s] >= 0 ? thirds[slotTeam[s]].team : null;
  // Fallback defensivo (no debería dispararse con Anexo C): completar slots sin asignar
  // con terceros aún libres, para nunca dejar un slot en null.
  const usedTeams = new Set(slotTeam.filter(i => i >= 0));
  const leftover = thirds.map((_, i) => i).filter(i => !usedTeams.has(i));
  for (let s = 0; s < n; s++) if (slots[s].team === null && leftover.length) slots[s].team = thirds[leftover.shift()].team;
}

function simulateTournament(N = 100000, onProgress = null) {
  const S = {}; for (const t in teams) S[t] = { qual:0, r16:0, qf:0, sf:0, fin:0, champ:0, wg:0, ru:0 };
  const champCount = {}, finalPairs = {};

  for (let s = 0; s < N; s++) {
    if (onProgress && (s & 8191) === 0) onProgress(s / N);
    const W = {}, R = {}, thirds = [];
    for (const g in groups) {
      const r = simulateGroup(g);
      W[g] = r[0].team; R[g] = r[1].team;
      S[W[g]].wg++; S[R[g]].ru++;
      thirds.push({ team: r[2].team, g, pts: r[2].pts, gd: r[2].gf - r[2].ga, gf: r[2].gf });
    }
    thirds.sort((a, b) => (b.pts - a.pts) || (b.gd - a.gd) || (b.gf - a.gf) || (Math.random() - 0.5));
    const t8 = thirds.slice(0, 8);
    for (const g in groups) { S[W[g]].qual++; S[R[g]].qual++; }
    t8.forEach(o => S[o.team].qual++);

    // Construir los 16 partidos de R32 en orden de cuadro.
    const thirdSlots = [];
    const matches = r32.map(mt => {
      const resolve = side => {
        if (side.type === 'W') return W[side.group];
        if (side.type === 'RU') return R[side.group];
        const slot = { from: side.from, team: null }; thirdSlots.push(slot); return slot;
      };
      return { a: resolve(mt.a), b: resolve(mt.b) };
    });
    assignThirds(thirdSlots, t8);
    const slots = [];
    for (const mt of matches) {
      slots.push(typeof mt.a === 'string' ? mt.a : mt.a.team);
      slots.push(typeof mt.b === 'string' ? mt.b : mt.b.team);
    }

    let rd = []; for (let i = 0; i < 32; i += 2) rd.push(koSample(slots[i], slots[i+1], 'R32')); rd.forEach(t => S[t].r16++);
    let a8 = []; for (let i = 0; i < 16; i += 2) a8.push(koSample(rd[i], rd[i+1], 'R16'));        a8.forEach(t => S[t].qf++);
    let b4 = []; for (let i = 0; i < 8;  i += 2) b4.push(koSample(a8[i], a8[i+1], 'QF'));          b4.forEach(t => S[t].sf++);
    let c2 = []; for (let i = 0; i < 4;  i += 2) c2.push(koSample(b4[i], b4[i+1], 'SF'));          c2.forEach(t => S[t].fin++);
    const champ = koSample(c2[0], c2[1], 'F'); S[champ].champ++;
    champCount[champ] = (champCount[champ] || 0) + 1;
    const key = [c2[0], c2[1]].sort().join(' v ');
    finalPairs[key] = (finalPairs[key] || 0) + 1;
  }

  // Convertir conteos a probabilidades.
  for (const t in S) for (const k of ['qual','r16','qf','sf','fin','champ','wg','ru']) S[t][k] /= N;
  if (onProgress) onProgress(1);
  return { S, champCount, finalPairs, N };
}

export { params, setResults, getResults, resetResults, setParams, findPlayed, findKO, adv, lambdas, pois, tau, scoreMatrix, outcome, modalScore, samplePoisson, sampleScore, simulateGroup, groupAdvanceProb, koSample, pAdvance, assignThirds, simulateTournament };
