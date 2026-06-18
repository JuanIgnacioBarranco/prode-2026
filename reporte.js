// Mundial 2026 — reporte HTML (móvil) sobre el motor unificado.
import fs from 'node:fs';
import { teams, groups } from './data/teams.js';
import * as m from './model.js';
import { findPlayed } from './data/results.js';
import { demargin, blend } from './metrics.js';
import { championImplied } from './data/market.js';
import { evaluate } from './calibrate.js';
import { r32 } from './data/bracket.js';

const N = 100000;
const es = t => teams[t].es;
const flag = t => `<img class="fl" src="https://flagcdn.com/40x30/${teams[t].iso}.png" alt="">`;

const { S } = m.simulateTournament(N);
const market = demargin(championImplied);
const modelChamp = {}; for (const t in S) modelChamp[t] = S[t].champ;
const mix = blend(modelChamp, market, 0.4);

// Marcador a mostrar por partido de grupo: real si se jugó, si no el modal del modelo.
function groupScore(a, b) { return findPlayed(a, b) || m.modalScore(a, b); }
const outcome = (a, b) => m.outcome(a, b);

const notes = {
  A:'México arrancó ganando y manda como local; Corea del Sur es segundo y Chequia pelea un boleto de mejor tercero.',
  B:'Canadá y Suiza empataron su debut; el anfitrión queda arriba por la localía en un grupo parejo.',
  C:'Brasil controla, pero Escocia ganó (1-0) y Marruecos solo empató: el segundo boleto cambió de manos.',
  D:'El grupo más parejo del Mundial: Estados Unidos golea de entrada y se afirma como local, con Australia detrás.',
  E:'Alemania goleó 7-1; Costa de Marfil dio el golpe (1-0 a Ecuador) y ahora pelea el primer puesto.',
  F:'Grupo abierto: Países Bajos y Japón empataron 2-2 y Suecia goleó 5-1, metiéndose de lleno en la pelea.',
  G:'Bélgica arriba pero tropezó (1-1 con Egipto); con dos empates 2-2 y 1-1, el grupo quedó más abierto de lo esperado.',
  H:'España manda pese al 0-0 con Cabo Verde, que dio la sorpresa y hoy sueña con octavos; Uruguay segundo.',
  I:'Francia (3-1) y Noruega (4-1) golearon y encarrilaron la clasificación; Senegal quedó tocado.',
  J:'Argentina es la máxima favorita a ganar su grupo (81%) tras el 3-0 a Argelia con triplete de Messi.',
  K:'Colombia dio el primer paso (3-1 a Uzbekistán) y Portugal solo empató 1-1 con DR Congo: la Cafetera manda el grupo.',
  L:'Inglaterra goleó 4-2 a Croacia y manda; Ghana sorprendió a Panamá (1-0) y se ilusiona.',
};

// ---- Bracket predicho (determinístico) ----
// Ganador/2.º más probable por grupo (según S[t].wg / ru).
const topByProp = (arr, prop, excl = []) =>
  arr.filter(t => !excl.includes(t)).sort((x, y) => S[y][prop] - S[x][prop])[0];
const predW = {}, predR = {}, pred3 = {};
for (const g in groups) {
  predW[g] = topByProp(groups[g], 'wg');
  predR[g] = topByProp(groups[g], 'ru', [predW[g]]);
  pred3[g] = topByProp(groups[g], 'qual', [predW[g], predR[g]]);
}

// Mejores 8 terceros por S[t].qual del pred3 de cada grupo.
const thirdCandidates = Object.keys(groups)
  .map(g => ({ team: pred3[g], g }))
  .sort((a, b) => S[b.team].qual - S[a.team].qual);
const top8thirds = thirdCandidates.slice(0, 8);
const qualifiesAsThird = {};
top8thirds.forEach(({ g }) => { qualifiesAsThird[g] = true; });

// Construir slots de '3rd' de r32 y asignar con assignThirds.
const thirdSlots = r32
  .flatMap(mt => [mt.a, mt.b])
  .filter(side => side.type === '3rd')
  .map(side => ({ from: side.from, team: null }));
m.assignThirds(thirdSlots, top8thirds);

// Mapear cada slot del r32 a un equipo concreto.
let thirdSlotIdx = 0;
function resolveSlot(side) {
  if (side.type === 'W') return predW[side.group];
  if (side.type === 'RU') return predR[side.group];
  // type === '3rd'
  const slot = thirdSlots[thirdSlotIdx++];
  return slot.team;
}

// Construir la lista de 32 equipos en orden de bracket.
const bracketSlots = [];
for (const mt of r32) {
  bracketSlots.push(resolveSlot(mt.a));
  bracketSlots.push(resolveSlot(mt.b));
}

// Jugar rondas eliminatorias determinísticamente: ganador = pAdvance >= 0.5.
function koMatchDet(a, b) {
  const [sa, sb] = m.modalScore(a, b, m.params.MU_KO);
  const pAdv = m.pAdvance(a, b);
  const winA = pAdv >= 0.5;
  const adv = winA ? a : b;
  const draw = sa === sb;
  const pen = draw ? ` · ${es(adv)} en penales` : '';
  return { a, b, sa, sb, adv, draw, pAdv: winA ? pAdv : 1 - pAdv, pen };
}

function roundOf(arr) {
  const out = [], ms = [];
  for (let i = 0; i < arr.length; i += 2) {
    const mt = koMatchDet(arr[i], arr[i + 1]);
    ms.push(mt);
    out.push(mt.adv);
  }
  return [out, ms];
}

let [r1, mR32] = roundOf(bracketSlots);
let [r2, mR16] = roundOf(r1);
let [r3, mQF]  = roundOf(r2);
let [r4, mSF]  = roundOf(r3);
const mFinal = koMatchDet(r4[0], r4[1]);
const champion = mFinal.adv;
const otherFinalist = mFinal.a === champion ? mFinal.b : mFinal.a;
const sfLosers = mSF.map(mt => mt.adv === mt.a ? mt.b : mt.a);

// ---- HTML helpers ----
const pc = c => (100 * c).toFixed(1);

const barG = (a, b) => {
  const [pa, pd, pb] = outcome(a, b);
  return `<div class="bar"><i style="width:${pa*100}%;background:#2563eb"></i><i style="width:${pd*100}%;background:#cbd5e1"></i><i style="width:${pb*100}%;background:#e11d48"></i></div><div class="cap"><span>${es(a)} ${Math.round(pa*100)}%</span><span>Empate ${Math.round(pd*100)}%</span><span>${es(b)} ${Math.round(pb*100)}%</span></div>`;
};

// Goles esperados (λ) + probabilidad de goleada (dif. 3+), para contextualizar el
// marcador modal: el favorito puede dominar aunque el marcador exacto más probable sea bajo.
function xgLine(a, b) {
  const [la, lb] = m.lambdas(a, b);
  const M = m.scoreMatrix(a, b);
  let big = 0;
  for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) if (Math.abs(x - y) >= 3) big += M[x][y];
  const f = n => n.toFixed(1).replace('.', ',');
  return `<div class="xg">Goles esperados: ${es(a)} ${f(la)} · ${es(b)} ${f(lb)} — goleada (3+): ${Math.round(big * 100)}%</div>`;
}

function matchRowG(a, b) {
  const [sa, sb] = groupScore(a, b);
  return `<div class="m"><div class="tr"><span class="tn l">${flag(a)} ${es(a)}</span><span class="sc">${sa}–${sb}</span><span class="tn r">${es(b)} ${flag(b)}</span></div>${barG(a, b)}${xgLine(a, b)}</div>`;
}

function matchRowKO(mt) {
  const winA = mt.adv === mt.a;
  const pAdv = mt.pAdv;
  return `<div class="m"><div class="tr"><span class="tn l ${winA?'w':''}">${flag(mt.a)} ${es(mt.a)}</span><span class="sc">${mt.sa}–${mt.sb}</span><span class="tn r ${!winA?'w':''}">${es(mt.b)} ${flag(mt.b)}</span></div><div class="koc">➜ Avanza <b>${flag(mt.adv)} ${es(mt.adv)}</b> (${Math.round(pAdv*100)}%)${mt.pen}</div><div class="bar2"><i style="width:${pAdv*100}%;background:#16a34a"></i><i style="width:${(1-pAdv)*100}%;background:#94a3b8"></i></div></div>`;
}

function groupCard(g) {
  const ord = [predW[g], predR[g], pred3[g], groups[g].find(t => ![predW[g], predR[g], pred3[g]].includes(t))];
  const rows = ord.map((t, i) => {
    const cls = i < 2 ? 'qy' : (i === 2 && qualifiesAsThird[g] ? 'qy' : (i === 2 ? 'q3' : 'qn'));
    const tag = i < 2 ? 'Clasifica' : (i === 2 && qualifiesAsThird[g] ? 'Mejor 3.º' : (i === 2 ? '3.º (afuera)' : 'Eliminado'));
    return `<tr class="${cls}"><td>${i+1}</td><td>${flag(t)} ${es(t)}</td><td class="el">${teams[t].elo}</td><td class="ad">${pc(S[t].qual)}%</td><td class="tg">${tag}</td></tr>`;
  }).join('');
  const gt = groups[g];
  const M = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
  const matches = M.map(([i, j]) => matchRowG(gt[i], gt[j])).join('');
  return `<div class="card"><div class="gh">Grupo ${g}</div><div class="note">${notes[g]}</div>
  <table class="st"><thead><tr><th>#</th><th>Selección</th><th>Elo</th><th>Clas.</th><th></th></tr></thead><tbody>${rows}</tbody></table>
  <div class="mh">Partidos · resultado más probable</div>${matches}</div>`;
}

const titleTop = Object.keys(teams).sort((x, y) => S[y].champ - S[x].champ).slice(0, 10);
const maxChamp = S[titleTop[0]].champ || 1; // escala las barras al líder, no a un divisor fijo
const titleRows = titleTop
  .map((t, i) => `<div class="tl"><span class="rk">${i+1}</span><span class="tnm">${flag(t)} ${es(t)}</span><div class="tbar"><i style="width:${S[t].champ/maxChamp*100}%"></i></div><span class="tp">${pc(S[t].champ)}%</span></div>`).join('');

// Sección "Modelo vs. mercado" (blend top-10)
const cmpRows = Object.keys(teams).sort((x, y) => mix[y] - mix[x]).slice(0, 10).map(t =>
  `<div class="tl"><span class="tnm">${flag(t)} ${es(t)}</span>` +
  `<span class="tp">${pc(S[t].champ)}%</span>` +
  `<span class="tp">${pc(market[t] || 0)}%</span>` +
  `<span class="tp">${pc(mix[t])}%</span></div>`
).join('');

const koSection = (title, ms) => `<div class="card ko"><div class="kh">${title}</div>${ms.map(matchRowKO).join('')}</div>`;

// Calibración
const cal = evaluate();
const calHtml = `<div class="foot">Calibración del modelo contra los ${cal.n} partidos ya jugados — Brier ${cal.brier.toFixed(3)}, log-loss ${cal.logLoss.toFixed(3)}. Cuanto más bajos, mejor.</div>`;

// El campeón del cuadro (camino más probable, partido a partido) puede no coincidir con
// el líder de la probabilidad global de título (integral Monte Carlo sobre todos los caminos):
// con dos candidatos casi empatados en Elo, la final determinística se redondea a uno pero
// el otro puede acumular más títulos por tener grupo/llave más amables.
const mcLeader = titleTop[0];
const bracketNote = champion === mcLeader
  ? `<b>Cuadro y probabilidades coinciden.</b> El camino más probable corona a <b>${flag(champion)} ${es(champion)}</b>, que también lidera la probabilidad global de título.`
  : `<b>Campeón del cuadro vs. favorito de las probabilidades.</b> Este cuadro sigue el resultado más probable en cada partido y corona a <b>${flag(champion)} ${es(champion)}</b>, que gana una final ajustadísima. En la probabilidad global de título, en cambio, <b>${flag(mcLeader)} ${es(mcLeader)}</b> queda algo por delante (${pc(S[mcLeader].champ)}% contra ${pc(S[champion].champ)}%) porque su grupo y su llave son más amables: dos lecturas válidas del mismo modelo.`;

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Mundial 2026 — Predicción</title><style>
@page{size:108mm 200mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Segoe UI',system-ui,-apple-system,sans-serif;color:#0f172a;background:#fff;width:108mm;font-size:12px;line-height:1.45}
.pg{padding:8mm 6mm}
.cover{background:linear-gradient(150deg,#1e1b4b,#4c1d95 55%,#6d28d9);color:#fff;min-height:200mm;padding:14mm 7mm;display:flex;flex-direction:column;justify-content:space-between;break-after:page}
.cover h1{font-size:40px;font-weight:800;letter-spacing:-1px;line-height:1.02}
.cover .sub{font-size:17px;color:#ddd6fe;margin-top:6px;font-weight:600}
.cover .ball{font-size:64px;margin:14px 0}
.cover .lead{font-size:13px;color:#e9d5ff;line-height:1.5}
.cover .hl{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:12px;padding:11px 13px;margin-top:14px;font-size:12.5px;color:#fff}
.cover .meta{font-size:10.5px;color:#c4b5fd;border-top:1px solid rgba(255,255,255,.2);padding-top:9px}
h2.sec{font-size:21px;font-weight:800;color:#4c1d95;margin:2mm 0 3mm;border-left:5px solid #7c3aed;padding-left:9px;break-before:page}
h2.sec.cont{break-before:auto}
.intro{font-size:12px;color:#334155;margin-bottom:4mm}
.card{border:1px solid #e2e8f0;border-radius:14px;padding:11px 11px 6px;margin-bottom:5mm;break-inside:avoid;box-shadow:0 1px 3px rgba(15,23,42,.05)}
.gh{font-size:18px;font-weight:800;color:#fff;background:linear-gradient(90deg,#7c3aed,#a855f7);display:inline-block;padding:3px 14px;border-radius:8px;margin-bottom:6px}
.note{font-size:11px;color:#64748b;font-style:italic;margin-bottom:8px}
table.st{width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:9px}
table.st th{text-align:left;color:#94a3b8;font-size:9.5px;text-transform:uppercase;letter-spacing:.4px;padding:2px 4px;border-bottom:1px solid #e2e8f0}
table.st td{padding:4px 4px;border-bottom:1px solid #f1f5f9}
table.st td.el{color:#94a3b8;font-variant-numeric:tabular-nums}
table.st td.ad{font-weight:700;font-variant-numeric:tabular-nums;text-align:right}
table.st td.tg{font-size:9.5px;text-align:right;color:#64748b}
tr.qy td{background:#f0fdf4} tr.qy td.tg{color:#16a34a;font-weight:700}
tr.q3 td{background:#fffbeb} tr.q3 td.tg{color:#d97706}
tr.qn td{opacity:.6}
.mh,.kh{font-size:10px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:.5px;margin:4px 0 6px}
.kh{font-size:16px;color:#fff;background:linear-gradient(90deg,#4c1d95,#7c3aed);display:inline-block;padding:4px 14px;border-radius:8px;text-transform:none;letter-spacing:0;margin-bottom:9px}
.m{margin-bottom:9px;padding-bottom:7px;border-bottom:1px dashed #eef2f7;break-inside:avoid}
.m:last-child{border-bottom:none}
.tr{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600}
.tn{flex:1} .tn.l{text-align:right} .tn.r{text-align:left}
.tn.w{font-weight:800;color:#16a34a}
.sc{font-weight:800;font-size:15px;background:#0f172a;color:#fff;border-radius:7px;padding:2px 9px;font-variant-numeric:tabular-nums}
.bar{display:flex;height:6px;border-radius:4px;overflow:hidden;margin:5px 0 2px} .bar i{display:block}
.bar2{display:flex;height:6px;border-radius:4px;overflow:hidden;margin:5px 0 2px} .bar2 i{display:block}
.cap{display:flex;justify-content:space-between;font-size:9px;color:#94a3b8}
.xg{font-size:9px;color:#94a3b8;text-align:center;margin-top:3px;font-variant-numeric:tabular-nums}
.koc{font-size:11px;color:#334155;margin-top:3px}
.tl{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.tl .rk{width:18px;height:18px;border-radius:50%;background:#7c3aed;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;flex:0 0 auto}
.tl .tnm{font-size:12.5px;font-weight:700;flex:0 0 39%}
.tl .tbar{flex:1;height:9px;background:#f1f5f9;border-radius:5px;overflow:hidden} .tl .tbar i{display:block;height:100%;background:linear-gradient(90deg,#7c3aed,#c084fc)}
.tl .tp{font-size:12px;font-weight:800;color:#4c1d95;width:42px;text-align:right;font-variant-numeric:tabular-nums}
.champ{background:linear-gradient(150deg,#78350f,#b45309 50%,#f59e0b);color:#fff;border-radius:16px;padding:20px;text-align:center;break-inside:avoid}
.champ .cup{font-size:58px} .champ .cn{font-size:30px;font-weight:800;margin:4px 0} .champ .cl{font-size:13px;color:#fde68a}
.podium{display:flex;gap:8px;margin-top:5mm}
.podium .p{flex:1;border:1px solid #e2e8f0;border-radius:12px;padding:10px;text-align:center;font-size:11px}
.podium .p .pf{font-size:26px}.podium .p .pn{font-weight:700;margin-top:3px}.podium .p .pp{color:#7c3aed;font-weight:800;margin-top:2px}
.foot{font-size:10px;color:#94a3b8;line-height:1.6;margin-top:4mm}
b{color:inherit}
.fl{width:19px;height:auto;vertical-align:-3px;border-radius:2.5px;box-shadow:0 0 0 .5px rgba(0,0,0,.18);margin:0 1px}
.champ .cn .fl{width:40px;vertical-align:-8px;border-radius:4px}
.podium .pf .fl{width:30px;vertical-align:-4px}
.cover .hl .fl{width:20px}
/* Modelo vs mercado */
.mvmh{display:flex;gap:4px;font-size:9px;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:.4px;margin-bottom:4px;padding-left:calc(39% + 8px)}
.mvmh span{width:42px;text-align:right}
</style></head><body>

<div class="cover">
  <div>
    <div style="font-size:13px;letter-spacing:3px;color:#c4b5fd;font-weight:700">FIFA WORLD CUP · USA · CANADÁ · MÉXICO</div>
    <h1>MUNDIAL<br>2026</h1>
    <div class="sub">Predicción estadística<br>partido por partido</div>
    <div class="ball">⚽🏆</div>
    <div class="lead">Una simulación de <b>100.000 mundiales</b> con un modelo de fuerza Elo + Poisson (Dixon-Coles). Te muestra el <b>resultado más probable de cada uno de los 104 partidos</b>, quién clasifica de cada grupo y quién levanta la copa.</div>
    <div class="hl">Tras la <b>jornada 1</b>, la carrera se apretó: el mercado pone a ${flag('France')} <b>Francia</b> como favorita y el modelo a ${flag('Argentina')} <b>Argentina</b>. ${flag('Spain')} España, que empató 0-0 con Cabo Verde, completa el trío de candidatos. El ensemble modelo+mercado define la mejor estimación.</div>
  </div>
  <div class="meta">Modelo: Monte Carlo (100.000 sim.) · Elo eloratings.net (17/06/2026) · Dixon-Coles · Ensemble con mercados de predicción (Kalshi/Polymarket). Condicionado a los 24 partidos ya jugados (Brier ${cal.brier.toFixed(3)}, log-loss ${cal.logLoss.toFixed(3)}).<br>Documento orientativo y de entretenimiento. No es consejo de apuestas. · Generado el 17/06/2026.</div>
</div>

<div class="pg">
<h2 class="sec">La carrera por el título</h2>
<div class="intro">Probabilidad de <b>ganar el Mundial</b> según el modelo (Top 10), ya condicionado a la jornada 1. La pelea se cerró: tras el 0-0 de España con Cabo Verde y el 3-0 de Argentina (triplete de Messi), el modelo pasó a poner a <b>Argentina</b> arriba, con España y Francia a tiro. <b>Italia no está</b>: quedó eliminada en el repechaje de marzo, su tercera ausencia consecutiva.</div>
${titleRows}
<div class="intro" style="margin-top:5mm"><b>Modelo vs. mercado.</b> El Elo premia los resultados recientes: España sigue nº1 del ranking (2129) pero por un punto sobre Argentina (2128), que escaló con su goleada; Francia (2084) trepó tras el 3-1 a Senegal. El mercado, en cambio, lee a <b>Francia</b> como favorita y al modelo le gusta más <b>Argentina</b>: el ensemble los promedia.</div>

<h2 class="sec cont">Modelo · Mercado · Blend</h2>
<div class="intro">Comparación directa: probabilidad del modelo, del mercado desmarginado (mercados de predicción Kalshi/Polymarket, 17/06) y del blend (60% modelo + 40% mercado).</div>
<div class="mvmh"><span>Modelo</span><span>Mercado</span><span>Blend</span></div>
${cmpRows}
</div>

<div class="pg">
<h2 class="sec">Fase de grupos</h2>
<div class="intro">Para cada grupo: tabla final prevista (verde = clasifica) y el <b>marcador más probable</b> de los 6 partidos. Los partidos ya jugados muestran el marcador real. Debajo de cada partido, los <b>goles que el modelo espera en promedio</b> y la <b>probabilidad de goleada</b>: el marcador grande es el resultado exacto más probable, que casi siempre es modesto aunque el favorito domine claramente.</div>
${Object.keys(groups).map(groupCard).join('')}
</div>

<div class="pg">
<h2 class="sec">Fase final · llave eliminatoria</h2>
<div class="intro">Cuadro previsto con los clasificados más probables. <b>España y Argentina están en mitades opuestas</b> (solo pueden cruzarse en la final). Los marcadores son a 90'; si hay empate, se define por penales.</div>
${koSection('Dieciseisavos de final', mR32)}
${koSection('Octavos de final', mR16)}
${koSection('Cuartos de final', mQF)}
${koSection('Semifinales', mSF)}
${koSection('Final', [mFinal])}
</div>

<div class="pg">
<h2 class="sec">El campeón</h2>
<div class="champ"><div class="cup">🏆</div><div class="cl">Predicción del modelo</div><div class="cn">${flag(champion)} ${es(champion)}</div><div class="cl">Campeón del Mundo 2026</div></div>
<div class="podium">
  <div class="p"><div class="pf">${flag(otherFinalist)}</div><div class="pn">${es(otherFinalist)}</div><div class="cl" style="color:#94a3b8">Subcampeón</div></div>
  <div class="p"><div class="pf">🥉</div><div class="pn">Semifinalistas</div><div class="cl" style="color:#94a3b8">${flag(sfLosers[0])} ${es(sfLosers[0])}<br>${flag(sfLosers[1])} ${es(sfLosers[1])}</div></div>
  <div class="p"><div class="pf">⚽</div><div class="pn">Final</div><div class="cl" style="color:#94a3b8">${flag(mFinal.a)} ${mFinal.sa}–${mFinal.sb} ${flag(mFinal.b)}</div></div>
</div>
<div class="intro" style="margin-top:5mm">${bracketNote}</div>
<div class="intro"><b>Cómo leerlo.</b> "Más probable" no es "seguro": un favorito del 15% pierde el título el 85% de las veces. Estas son las apuestas centrales del modelo, no certezas.</div>
<div class="intro"><b>Tapados a seguir:</b> ${flag('Colombia')} Colombia (Elo de élite, infravalorada por el mercado), el anfitrión ${flag('Mexico')} México (el modelo le da 5% y el mercado apenas 1,6%), ${flag('United States')} Estados Unidos —vivo para una sorpresa en casa— y ${flag('Ivory Coast')} Costa de Marfil, que ya dio el primer golpe.</div>
<div class="foot">Fuentes: sorteo oficial (Wikipedia · FIFA), resultados verificados (CBS Sports · ESPN), World Football Elo Ratings (eloratings.net, 17/06/2026), mercados de predicción de campeón (Kalshi/Polymarket vía defirate, 17/06/2026). Modelo: Poisson con corrección Dixon-Coles, Monte Carlo 100.000 sim., ensemble con mercado (blend 60/40).<br>Documento orientativo y de entretenimiento. No es consejo de apuestas.</div>
${calHtml}
</div>

</body></html>`;

fs.writeFileSync('mundial2026.html', html, 'utf8');
console.log('HTML generado: mundial2026.html (' + (html.length / 1024).toFixed(0) + ' KB)');
console.log('Campeón previsto:', es(champion));
console.log('Final:', es(mFinal.a), mFinal.sa + '-' + mFinal.sb, es(mFinal.b));
console.log('Finalistas:', es(champion), '·', es(otherFinalist));
console.log('Semifinalistas (eliminados en semi):', sfLosers.map(es).join(' · '));
