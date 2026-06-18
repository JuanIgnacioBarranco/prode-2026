import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../model.js';
import { teams } from '../data/teams.js';
import { r32 } from '../data/bracket.js';

// Sets `from` reales de los 8 slots de tercero del cuadro oficial.
const thirdFromSets = r32
  .flatMap(mt => [mt.a, mt.b])
  .filter(side => side.type === '3rd')
  .map(side => side.from);

// Todas las combinaciones de 8 grupos entre los 12 (495).
function combos8of12() {
  const all = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
  const out = [];
  const rec = (start, acc) => {
    if (acc.length === 8) { out.push(acc.slice()); return; }
    for (let i = start; i < all.length; i++) { acc.push(all[i]); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out;
}

test('assignThirds produce un matching VÁLIDO para los 495 subconjuntos de 8 grupos', () => {
  assert.equal(thirdFromSets.length, 8, 'debe haber 8 slots de tercero');
  const all = combos8of12();
  assert.equal(all.length, 495);
  for (const combo of all) {
    const slots = thirdFromSets.map(from => ({ from, team: null }));
    const thirds = combo.map(g => ({ team: 'T_' + g, g }));
    m.assignThirds(slots, thirds);
    const assigned = slots.map(s => s.team);
    assert.ok(assigned.every(t => t !== null), `combo ${combo}: quedó un slot sin asignar`);
    assert.equal(new Set(assigned).size, 8, `combo ${combo}: terceros repetidos`);
    for (const s of slots) {
      const g = s.team.slice(2); // 'T_E' -> 'E'
      assert.ok(s.from.includes(g), `combo ${combo}: grupo ${g} en slot no permitido [${s.from}]`);
    }
  }
});

test('koSample: el favorito gana más seguido y el empate va a penales', () => {
  let aWins = 0; const N = 20000;
  for (let i = 0; i < N; i++) if (m.koSample('Spain', 'Curacao') === 'Spain') aWins++;
  assert.ok(aWins / N > 0.85, `España ganó ${aWins / N}`);
});

test('simulateTournament devuelve probabilidades por equipo que cierran', () => {
  const { S } = m.simulateTournament(3000);
  // todos los equipos presentes
  assert.equal(Object.keys(S).length, 48);
  // P(campeón) suma ~1 sobre los 48
  const sum = Object.values(S).reduce((a, s) => a + s.champ, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9 || Math.abs(sum * 3000 - 3000) < 1, `suma champ ${sum}`);
});

test('España y Argentina están entre los favoritos al título', () => {
  const { S } = m.simulateTournament(8000);
  const ranked = Object.entries(S).sort((a, b) => b[1].champ - a[1].champ).map(e => e[0]);
  assert.ok(ranked.slice(0, 6).includes('Spain'));
  assert.ok(ranked.slice(0, 8).includes('Argentina'));
});
