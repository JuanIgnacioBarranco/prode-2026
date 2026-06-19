import { groups } from '../data/teams.js';
import { r32 } from '../data/bracket.js';
import * as m from '../model.js';

const PAIR_IDX = [[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];

// ── Public API ────────────────────────────────────────────────────────────────

/** Returns the 6 [home, away] pairings for a group in canonical order. */
export function groupPairings(group) {
  const gt = groups[group];
  return PAIR_IDX.map(([i, j]) => [gt[i], gt[j]]);
}

/**
 * Returns KO matches whose participants are determined by group results.
 * Returns [] unless ALL 12 groups are complete (graceful degradation).
 */
export function determinedKOMatches(results) {
  const allComplete = Object.keys(groups).every(g => groupComplete(g, results.played));
  if (!allComplete) return [];
  return buildDeterminedBracket(results);
}

/**
 * A stable string capturing the editor's *structural* shape: which KO matches are
 * currently determined (section present, which rounds revealed). app.js re-renders
 * the editor only when this string changes, so editing a group/score that doesn't
 * reveal a new section keeps open <details> and input focus intact while typing.
 */
export function editorSignature(state) {
  return determinedKOMatches(state).map(k => `${k.round}|${k.a}|${k.b}`).join('\n');
}

/**
 * Returns an HTML string for the editor panel.
 * Renders group <details> sections with score inputs and, when all groups are
 * complete, a KO section with winner <select> + score inputs per match.
 */
export function renderEditor(store) {
  const { played, ko } = store.state;

  const groupSections = Object.keys(groups).map(g => {
    const rows = groupPairings(g).map(([a, b]) => {
      const r = played.find(p => (p.home === a && p.away === b) || (p.home === b && p.away === a));
      const hs = r ? (r.home === a ? r.hs : r.as) : '';
      const as_val = r ? (r.home === a ? r.as : r.hs) : '';
      return `<div class="ed-row" data-a="${a}" data-b="${b}" data-g="${g}">
        <span class="ed-t">${a}</span>
        <input class="ed-hs" type="number" min="0" inputmode="numeric" value="${hs}">
        <span>–</span>
        <input class="ed-as" type="number" min="0" inputmode="numeric" value="${as_val}">
        <span class="ed-t">${b}</span>
        <button class="ed-clear" type="button">×</button>
      </div>`;
    }).join('');
    return `<details class="ed-group" data-key="g:${g}"><summary>Grupo ${g}</summary>${rows}</details>`;
  }).join('');

  const koMatches = determinedKOMatches(store.state);
  let koSection = '';
  if (koMatches.length > 0) {
    const koRows = koMatches.map(({ round, a, b }) => {
      const existing = ko.find(k => k.round === round && ((k.a === a && k.b === b) || (k.a === b && k.b === a)));
      const winner = existing ? existing.winner : '';
      const sa = existing ? (existing.sa != null ? existing.sa : '') : '';
      const sb = existing ? (existing.sb != null ? existing.sb : '') : '';
      return `<div class="ed-ko-row" data-round="${round}" data-a="${a}" data-b="${b}">
        <span class="ed-ko-round">${round}</span>
        <select class="ed-ko-winner">
          <option value="">— ganador —</option>
          <option value="${a}"${winner === a ? ' selected' : ''}>${a}</option>
          <option value="${b}"${winner === b ? ' selected' : ''}>${b}</option>
        </select>
        <input class="ed-ko-sa" type="number" min="0" inputmode="numeric" placeholder="goles" value="${sa}">
        <span>–</span>
        <input class="ed-ko-sb" type="number" min="0" inputmode="numeric" placeholder="goles" value="${sb}">
        <button class="ed-ko-clear" type="button">×</button>
      </div>`;
    }).join('');
    koSection = `<details class="ed-ko" data-key="ko" open><summary>Fase eliminatoria</summary>${koRows}</details>`;
  }

  return `<div class="ed-help">Cargá solo marcadores de partidos terminados (tiempo completo).</div>${groupSections}${koSection}`;
}

/**
 * Wires input/change/click listeners on the editor panel.
 * Calls onChange() after every mutation.
 */
export function bindEditor(rootEl, store, onChange) {
  // Group rows
  rootEl.querySelectorAll('.ed-row').forEach(row => {
    const { a, b, g } = row.dataset;
    const hsEl = row.querySelector('.ed-hs');
    const asEl = row.querySelector('.ed-as');
    const apply = () => {
      if (hsEl.value !== '' && asEl.value !== '') {
        store.setGroupResult(g, a, b, hsEl.value, asEl.value);
      } else {
        store.clearGroupResult(a, b);
      }
      onChange();
    };
    hsEl.addEventListener('change', apply);
    asEl.addEventListener('change', apply);
    row.querySelector('.ed-clear').addEventListener('click', () => {
      hsEl.value = '';
      asEl.value = '';
      store.clearGroupResult(a, b);
      onChange();
    });
  });

  // KO rows
  rootEl.querySelectorAll('.ed-ko-row').forEach(row => {
    const { round, a, b } = row.dataset;
    const winnerEl = row.querySelector('.ed-ko-winner');
    const saEl = row.querySelector('.ed-ko-sa');
    const sbEl = row.querySelector('.ed-ko-sb');
    const apply = () => {
      if (winnerEl.value) {
        store.setKO(round, a, b, winnerEl.value,
          saEl.value !== '' ? saEl.value : null,
          sbEl.value !== '' ? sbEl.value : null);
      } else {
        store.clearKO(round, a, b);
      }
      onChange();
    };
    winnerEl.addEventListener('change', apply);
    saEl.addEventListener('change', apply);
    sbEl.addEventListener('change', apply);
    row.querySelector('.ed-ko-clear').addEventListener('click', () => {
      winnerEl.value = '';
      saEl.value = '';
      sbEl.value = '';
      store.clearKO(round, a, b);
      onChange();
    });
  });
}

// ── Internal helpers ──────────────────────────────────────────────────────────

function groupComplete(group, played) {
  return groupPairings(group).every(([a, b]) =>
    played.some(p => (p.home === a && p.away === b) || (p.home === b && p.away === a)));
}

// Tabla final determinística de un grupo COMPLETO, a partir de results.played.
// Mismo orden de criterios que el motor (pts, dif. de gol, GF) + desempate estable
// (alfabético) en lugar del aleatorio de simulateGroup, para que el bracket no cambie
// entre renders.
function groupStandings(group, played) {
  const gt = groups[group];
  const st = {}; gt.forEach(t => { st[t] = { team: t, pts: 0, gf: 0, ga: 0 }; });
  for (const [a, b] of groupPairings(group)) {
    const r = played.find(p => (p.home === a && p.away === b) || (p.home === b && p.away === a));
    const [x, y] = r ? (r.home === a ? [r.hs, r.as] : [r.as, r.hs]) : [0, 0];
    st[a].gf += x; st[a].ga += y; st[b].gf += y; st[b].ga += x;
    if (x > y) st[a].pts += 3; else if (y > x) st[b].pts += 3; else { st[a].pts++; st[b].pts++; }
  }
  return gt.map(t => st[t]).sort((p, q) =>
    (q.pts - p.pts) || ((q.gf - q.ga) - (p.gf - p.ga)) || (q.gf - p.gf) || (p.team < q.team ? -1 : 1));
}

/**
 * Derives the full KO bracket from completed group results.
 * Pure: reads only results.played and results.ko — no engine state mutation.
 */
function buildDeterminedBracket(results) {
  const W = {}, R = {}, thirds = [];
  for (const g in groups) {
    const standing = groupStandings(g, results.played);
    W[g] = standing[0].team;
    R[g] = standing[1].team;
    thirds.push({
      team: standing[2].team,
      g,
      pts: standing[2].pts,
      gd: standing[2].gf - standing[2].ga,
      gf: standing[2].gf,
    });
  }

  thirds.sort((x, y) => (y.pts - x.pts) || (y.gd - x.gd) || (y.gf - x.gf));
  const t8 = thirds.slice(0, 8);

  // Resolve r32 slots to team strings; collect 3rd-place slot objects for assignThirds.
  const thirdSlots = [];
  const matches = r32.map(mt => {
    const resolve = side => {
      if (side.type === 'W') return W[side.group];
      if (side.type === 'RU') return R[side.group];
      const slot = { from: side.from, team: null };
      thirdSlots.push(slot);
      return slot;
    };
    return { a: resolve(mt.a), b: resolve(mt.b) };
  });

  m.assignThirds(thirdSlots, t8);

  // Flatten to ordered team list (slots are either strings or resolved slot objects)
  const slots = [];
  for (const mt of matches) {
    slots.push(typeof mt.a === 'string' ? mt.a : mt.a.team);
    slots.push(typeof mt.b === 'string' ? mt.b : mt.b.team);
  }

  // Build output: emit each round's matches; advance only when all winners are known.
  const out = [];

  function advance(arr, round) {
    for (let i = 0; i < arr.length; i += 2) {
      out.push({ round, a: arr[i], b: arr[i + 1] });
    }
    const next = [];
    for (let i = 0; i < arr.length; i += 2) {
      const lock = results.ko.find(k => k.round === round &&
        ((k.a === arr[i] && k.b === arr[i + 1]) || (k.a === arr[i + 1] && k.b === arr[i])));
      const w = lock ? lock.winner : null;
      next.push(w || null);
    }
    return next.every(Boolean) ? next : null;
  }

  const r16 = advance(slots, 'R32');
  if (r16) {
    const qf = advance(r16, 'R16');
    if (qf) {
      const sf = advance(qf, 'QF');
      if (sf) {
        const fin = advance(sf, 'SF');
        if (fin) advance(fin, 'F');
      }
    }
  }

  return out;
}
