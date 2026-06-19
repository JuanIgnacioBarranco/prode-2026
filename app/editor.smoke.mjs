import assert from 'node:assert/strict';
import { groupPairings, determinedKOMatches, editorSignature } from './editor.js';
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

// ── editorSignature: gates whether the editor must structurally re-render ────────
// Bug fixed: a full innerHTML rebuild on every input change collapsed open <details>
// and dropped focus. The signature lets app.js re-render ONLY when the editor's
// structure (the determined KO section) actually changes.

// Empty / no determined KO ⇒ empty signature.
const emptySig = editorSignature({ played: [], ko: [] });
assert.equal(emptySig, editorSignature({ played: [], ko: [] }), 'firma estable para estado vacío');

// Loading a group result while groups are still incomplete must NOT change the
// signature → no re-render → open groups and focus are preserved while typing.
const partial = { played: [{ group: 'A', home: groups['A'][0], away: groups['A'][1], hs: 1, as: 0 }], ko: [] };
assert.equal(editorSignature(partial), emptySig, 'cargar un grupo incompleto no cambia la firma estructural');

// Completing all 12 groups reveals the KO section ⇒ signature changes (re-render once).
const completeSig = editorSignature(fullResults);
assert.notEqual(completeSig, emptySig, 'completar todos los grupos cambia la firma (aparece la fase KO)');
assert.equal(editorSignature(fullResults), completeSig, 'firma determinística entre llamadas');

// Setting every R32 winner reveals R16 ⇒ signature grows (re-render to show next round).
const r32Winners = determinedKOMatches(fullResults)
  .filter(k => k.round === 'R32')
  .map(k => ({ round: 'R32', a: k.a, b: k.b, winner: k.a }));
const withR16 = { played: fullPlayed, ko: r32Winners };
const sigR16 = editorSignature(withR16);
assert.ok(sigR16.includes('R16'), 'fijar todos los ganadores de R32 revela R16 en la firma');
assert.notEqual(sigR16, completeSig, 'revelar una ronda nueva cambia la firma');

console.log('editor smoke OK');
