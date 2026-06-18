import assert from 'node:assert/strict';
import { createStore } from './store.js';

const mem = (() => { let v = {}; return { getItem:k=>v[k]??null, setItem:(k,x)=>{v[k]=x;} }; })();
const s = createStore(mem);
s.reset();
assert.ok(s.state.played.length >= 20, 'reset siembra los resultados base');

s.setGroupResult('K', 'Portugal', 'Uzbekistan', 2, 0);
assert.ok(s.state.played.some(p => p.home==='Portugal' && p.hs===2 && p.as===0));
s.clearGroupResult('Portugal', 'Uzbekistan');
assert.ok(!s.state.played.some(p => p.home==='Portugal' && p.away==='Uzbekistan'));

s.setKO('R16', 'France', 'Senegal', 'France', 2, 1);
assert.equal(s.state.ko[0].winner, 'France');
s.save();
const s2 = createStore(mem); s2.load();
assert.equal(s2.state.ko[0].winner, 'France', 'persiste en storage');

const json = s.exportJSON();
const s3 = createStore(mem); s3.importJSON(json);
assert.equal(s3.state.ko[0].winner, 'France', 'import reconstruye el estado');
let threw = false;
try { s3.importJSON('not json{'); } catch (e) { threw = e instanceof Error; }
assert.ok(threw, 'importJSON lanza Error claro ante JSON inválido');
console.log('store smoke OK');
