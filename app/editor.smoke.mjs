import assert from 'node:assert/strict';
import { groupPairings, determinedKOMatches } from './editor.js';
import { groups } from '../data/teams.js';

// Basic: 6 pairings per group
const p = groupPairings('A');
assert.equal(p.length, 6, 'seis cruces por grupo');

// Without complete groups, no KO determined
assert.deepEqual(determinedKOMatches({ played: [], ko: [] }), []);

// Extra: build a fully complete results.played (all 6 pairings for all 12 groups)
// with arbitrary scores, assert determinedKOMatches returns non-empty list with R32 entries.
const fullPlayed = [];
for (const [g, members] of Object.entries(groups)) {
  const pairs = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
  for (const [i, j] of pairs) {
    fullPlayed.push({ group: g, home: members[i], away: members[j], hs: 1, as: 0 });
  }
}
const fullResults = { played: fullPlayed, ko: [] };
const koMatches = determinedKOMatches(fullResults);
assert.ok(koMatches.length > 0, 'con grupos completos debe haber cruces KO determinados');
assert.ok(koMatches[0].round === 'R32', 'primer cruce debe ser R32');

// Determinism check: calling determinedKOMatches twice on the same complete results
// must produce identical output (no random reordering between renders).
const koMatches2 = determinedKOMatches(fullResults);
assert.deepEqual(koMatches, koMatches2, 'bracket debe ser determinístico entre llamadas');

console.log('editor smoke OK');
