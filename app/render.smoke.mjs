import assert from 'node:assert/strict';
import * as m from '../model.js';
import { renderTitleRace, renderGroups, renderBracket, renderModelVsMarket, renderCalibration } from './render.js';
import { demargin } from '../metrics.js';
import { championImplied } from '../data/market.js';

m.resetResults();

// Construir results con un marcador real de grupo y un lock KO con sa/sb.
// El lock usa Netherlands vs Morocco que aparecen enfrentados en R32 (C1°-B3°).
const results = {
  played: [
    { group: 'A', home: 'Mexico', away: 'South Africa', hs: 4, as: 0 },
  ],
  ko: [
    // Netherlands=a, Morocco=b en el bracket; sa=1(Netherlands), sb=2(Morocco)
    { round: 'R32', a: 'Netherlands', b: 'Morocco', winner: 'Morocco', sa: 1, sb: 2 },
  ],
};

const { S } = m.simulateTournament(3000);
const market = demargin(championImplied);

for (const html of [
  renderTitleRace(S),
  renderModelVsMarket(S, market),
  renderGroups(S, results),
  renderBracket(S, results),
  renderCalibration({ brier: 0.2, logLoss: 0.9, n: 20 }),
]) {
  assert.ok(typeof html === 'string' && html.length > 0);
  assert.ok(!/undefined/.test(html), 'no debe haber "undefined" en el HTML');
}

// Verificar que el marcador real del partido de grupos aparece en el HTML
const groupsHtml = renderGroups(S, results);
assert.ok(groupsHtml.includes('4–0'), `El marcador real "4–0" debe aparecer en grupos`);

// Verificar que el marcador real del lock KO aparece en el bracket
const bracketHtml = renderBracket(S, results);
assert.ok(bracketHtml.includes('1–2'), `El marcador real "1–2" del lock KO debe aparecer en el bracket`);

console.log('render smoke OK');
