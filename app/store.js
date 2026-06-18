import { played as seedPlayed } from '../data/results.js';

const KEY = 'prode2026-state';
const DEFAULT_N = 50000;

function seedState() {
  return { version: 1, played: seedPlayed.map(p => ({ ...p })), ko: [], N: DEFAULT_N };
}

export function createStore(storage) {
  const store = { state: seedState() };

  store.load = () => {
    const raw = storage.getItem(KEY);
    if (raw) { try { store.state = normalize(JSON.parse(raw)); } catch { store.state = seedState(); } }
    return store.state;
  };
  store.save = () => storage.setItem(KEY, JSON.stringify(store.state));
  store.reset = () => { store.state = seedState(); store.save(); return store.state; };
  store.exportJSON = () => JSON.stringify(store.state, null, 2);
  store.importJSON = (str) => {
    let parsed;
    try { parsed = JSON.parse(str); }
    catch { throw new Error('El archivo no es un JSON válido.'); }
    store.state = normalize(parsed);
    store.save();
    return store.state;
  };

  store.setGroupResult = (group, home, away, hs, as) => {
    store.clearGroupResult(home, away);
    store.state.played.push({ group, home, away, hs:Number(hs), as:Number(as) });
    store.save();
  };
  store.clearGroupResult = (home, away) => {
    store.state.played = store.state.played.filter(
      p => !((p.home===home && p.away===away) || (p.home===away && p.away===home)));
    store.save();
  };
  store.setKO = (round, a, b, winner, sa, sb) => {
    store.clearKO(round, a, b);
    store.state.ko.push({ round, a, b, winner, ...(sa!=null?{sa:Number(sa)}:{}) , ...(sb!=null?{sb:Number(sb)}:{}) });
    store.save();
  };
  store.clearKO = (round, a, b) => {
    store.state.ko = store.state.ko.filter(
      k => !(k.round===round && ((k.a===a&&k.b===b)||(k.a===b&&k.b===a))));
    store.save();
  };
  return store;
}

function normalize(s) {
  return {
    version: 1,
    played: Array.isArray(s.played) ? s.played.map(p => ({ ...p })) : [],
    ko: Array.isArray(s.ko) ? s.ko.map(k => ({ ...k })) : [],
    N: Number(s.N) || DEFAULT_N,
  };
}
