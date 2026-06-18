// render.js — Módulo de render para la app del Prode 2026.
// Porta la lógica de reporte.js a funciones que reciben S (resultado de simulación)
// y results (estado inyectado) y devuelven strings HTML.
import { teams, groups } from '../data/teams.js';
import { r32 } from '../data/bracket.js';
import * as m from '../model.js';
import { blend } from '../metrics.js';

export const es = t => teams[t].es;
export const flag = t => `<img class="fl" src="https://flagcdn.com/40x30/${teams[t].iso}.png" alt="">`;

const pc = c => (100 * c).toFixed(1);

// Marcador real del cruce a-b desde el estado pasado (orientado a `a`), o null.
function playedScore(results, a, b) {
  for (const p of results.played) {
    if (p.home === a && p.away === b) return [p.hs, p.as];
    if (p.home === b && p.away === a) return [p.as, p.hs];
  }
  return null;
}

// Lock de KO {a,b} en una ronda desde el estado pasado, o null. Devuelve {winner, sa?, sb?}.
function koLock(results, a, b, round) {
  for (const k of results.ko) {
    if (k.round === round && ((k.a === a && k.b === b) || (k.a === b && k.b === a))) return k;
  }
  return null;
}

const barG = (a, b) => {
  const [pa, pd, pb] = m.outcome(a, b);
  return `<div class="bar"><i style="width:${pa * 100}%;background:#2563eb"></i><i style="width:${pd * 100}%;background:#cbd5e1"></i><i style="width:${pb * 100}%;background:#e11d48"></i></div><div class="cap"><span>${es(a)} ${Math.round(pa * 100)}%</span><span>Empate ${Math.round(pd * 100)}%</span><span>${es(b)} ${Math.round(pb * 100)}%</span></div>`;
};

function xgLine(a, b) {
  const [la, lb] = m.lambdas(a, b);
  const M = m.scoreMatrix(a, b);
  let big = 0;
  for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) if (Math.abs(x - y) >= 3) big += M[x][y];
  const f = n => n.toFixed(1).replace('.', ',');
  return `<div class="xg">Goles esperados: ${es(a)} ${f(la)} · ${es(b)} ${f(lb)} — goleada (3+): ${Math.round(big * 100)}%</div>`;
}

function matchRowG(a, b, results) {
  const real = playedScore(results, a, b);
  const [sa, sb] = real !== null ? real : m.modalScore(a, b);
  return `<div class="m"><div class="tr"><span class="tn l">${flag(a)} ${es(a)}</span><span class="sc">${sa}–${sb}</span><span class="tn r">${es(b)} ${flag(b)}</span></div>${barG(a, b)}${xgLine(a, b)}</div>`;
}

function matchRowKO(mt) {
  const winA = mt.adv === mt.a;
  const pAdv = mt.pAdv;
  return `<div class="m"><div class="tr"><span class="tn l ${winA ? 'w' : ''}">${flag(mt.a)} ${es(mt.a)}</span><span class="sc">${mt.sa}–${mt.sb}</span><span class="tn r ${!winA ? 'w' : ''}">${es(mt.b)} ${flag(mt.b)}</span></div><div class="koc">➜ Avanza <b>${flag(mt.adv)} ${es(mt.adv)}</b> (${Math.round(pAdv * 100)}%)${mt.pen}</div><div class="bar2"><i style="width:${pAdv * 100}%;background:#16a34a"></i><i style="width:${(1 - pAdv) * 100}%;background:#94a3b8"></i></div></div>`;
}

// ---- Bracket determinístico ----

function buildBracket(S) {
  const topByProp = (arr, prop, excl = []) =>
    arr.filter(t => !excl.includes(t)).sort((x, y) => S[y][prop] - S[x][prop])[0];

  const predW = {}, predR = {}, pred3 = {};
  for (const g in groups) {
    predW[g] = topByProp(groups[g], 'wg');
    predR[g] = topByProp(groups[g], 'ru', [predW[g]]);
    pred3[g] = topByProp(groups[g], 'qual', [predW[g], predR[g]]);
  }

  const thirdCandidates = Object.keys(groups)
    .map(g => ({ team: pred3[g], g }))
    .sort((a, b) => S[b.team].qual - S[a.team].qual);
  const top8thirds = thirdCandidates.slice(0, 8);
  const qualifiesAsThird = {};
  top8thirds.forEach(({ g }) => { qualifiesAsThird[g] = true; });

  const thirdSlots = r32
    .flatMap(mt => [mt.a, mt.b])
    .filter(side => side.type === '3rd')
    .map(side => ({ from: side.from, team: null }));
  m.assignThirds(thirdSlots, top8thirds);

  let thirdSlotIdx = 0;
  function resolveSlot(side) {
    if (side.type === 'W') return predW[side.group];
    if (side.type === 'RU') return predR[side.group];
    const slot = thirdSlots[thirdSlotIdx++];
    return slot.team;
  }

  const bracketSlots = [];
  for (const mt of r32) {
    bracketSlots.push(resolveSlot(mt.a));
    bracketSlots.push(resolveSlot(mt.b));
  }

  return { bracketSlots, predW, predR, pred3, qualifiesAsThird };
}

function koMatchDet(a, b, round, results) {
  const lock = koLock(results, a, b, round);
  let adv, pAdv, sa, sb;
  if (lock) {
    adv = lock.winner;
    pAdv = 1; // resultado ya fijado: mostrar 100% como señal visual de resultado real
    if (lock.sa != null && lock.sb != null) {
      // Orientar el marcador al orden (a, b) actual
      if (lock.a === a) {
        sa = lock.sa;
        sb = lock.sb;
      } else {
        sa = lock.sb;
        sb = lock.sa;
      }
    } else {
      [sa, sb] = m.modalScore(a, b, m.params.MU_KO);
    }
  } else {
    [sa, sb] = m.modalScore(a, b, m.params.MU_KO);
    const p = m.pAdvance(a, b);
    adv = p >= 0.5 ? a : b;
    pAdv = p >= 0.5 ? p : 1 - p;
  }
  const draw = sa === sb;
  const pen = draw ? ` · ${es(adv)} en penales` : '';
  return { a, b, sa, sb, adv, draw, pAdv, pen };
}

function roundOf(arr, round, results) {
  const out = [], ms = [];
  for (let i = 0; i < arr.length; i += 2) {
    const mt = koMatchDet(arr[i], arr[i + 1], round, results);
    ms.push(mt);
    out.push(mt.adv);
  }
  return [out, ms];
}

const koSection = (title, ms) =>
  `<div class="card ko"><div class="kh">${title}</div>${ms.map(matchRowKO).join('')}</div>`;

// ---- Exported render functions ----

export function renderTitleRace(S) {
  const titleTop = Object.keys(teams).sort((x, y) => S[y].champ - S[x].champ).slice(0, 10);
  const maxChamp = S[titleTop[0]].champ || 1;
  return titleTop
    .map((t, i) =>
      `<div class="tl"><span class="rk">${i + 1}</span><span class="tnm">${flag(t)} ${es(t)}</span><div class="tbar"><i style="width:${S[t].champ / maxChamp * 100}%"></i></div><span class="tp">${pc(S[t].champ)}%</span></div>`
    ).join('');
}

export function renderModelVsMarket(S, market) {
  const modelChamp = {};
  for (const t in S) modelChamp[t] = S[t].champ;
  const mix = blend(modelChamp, market, 0.4);
  return Object.keys(teams).sort((x, y) => mix[y] - mix[x]).slice(0, 10).map(t =>
    `<div class="tl"><span class="tnm">${flag(t)} ${es(t)}</span>` +
    `<span class="tp">${pc(S[t].champ)}%</span>` +
    `<span class="tp">${pc(market[t] || 0)}%</span>` +
    `<span class="tp">${pc(mix[t])}%</span></div>`
  ).join('');
}

export function renderGroups(S, results) {
  const { predW, predR, pred3, qualifiesAsThird } = buildBracket(S);

  function groupCard(g) {
    const ord = [predW[g], predR[g], pred3[g], groups[g].find(t => ![predW[g], predR[g], pred3[g]].includes(t))];
    const rows = ord.map((t, i) => {
      const cls = i < 2 ? 'qy' : (i === 2 && qualifiesAsThird[g] ? 'qy' : (i === 2 ? 'q3' : 'qn'));
      const tag = i < 2 ? 'Clasifica' : (i === 2 && qualifiesAsThird[g] ? 'Mejor 3.º' : (i === 2 ? '3.º (afuera)' : 'Eliminado'));
      return `<tr class="${cls}"><td>${i + 1}</td><td>${flag(t)} ${es(t)}</td><td class="el">${teams[t].elo}</td><td class="ad">${pc(S[t].qual)}%</td><td class="tg">${tag}</td></tr>`;
    }).join('');
    const gt = groups[g];
    const M = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
    const matches = M.map(([i, j]) => matchRowG(gt[i], gt[j], results)).join('');
    return `<div class="card"><div class="gh">Grupo ${g}</div>
  <table class="st"><thead><tr><th>#</th><th>Selección</th><th>Elo</th><th>Clas.</th><th></th></tr></thead><tbody>${rows}</tbody></table>
  <div class="mh">Partidos · resultado más probable</div>${matches}</div>`;
  }

  return Object.keys(groups).map(groupCard).join('');
}

export function renderBracket(S, results) {
  const { bracketSlots } = buildBracket(S);

  let [r1, mR32] = roundOf(bracketSlots, 'R32', results);
  let [r2, mR16] = roundOf(r1, 'R16', results);
  let [r3, mQF]  = roundOf(r2, 'QF', results);
  let [r4, mSF]  = roundOf(r3, 'SF', results);
  const mFinal   = koMatchDet(r4[0], r4[1], 'F', results);

  return [
    koSection('Dieciseisavos de final', mR32),
    koSection('Octavos de final', mR16),
    koSection('Cuartos de final', mQF),
    koSection('Semifinales', mSF),
    koSection('Final', [mFinal]),
  ].join('');
}

export function renderCalibration(cal) {
  return `<div class="foot">Calibración contra ${cal.n} partidos jugados — Brier ${cal.brier.toFixed(3)}, log-loss ${cal.logLoss.toFixed(3)}. Cuanto más bajos, mejor.</div>`;
}
