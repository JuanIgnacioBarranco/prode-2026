import { createStore } from './store.js';
import { renderEditor, bindEditor, editorSignature } from './editor.js';
import { renderTitleRace, renderModelVsMarket, renderGroups, renderBracket, renderCalibration } from './render.js';
import * as m from '../model.js';

const store = createStore(window.localStorage);
store.load();

const $ = id => document.getElementById(id);
const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });

let busy = false, pending = false;

function paintDashboard(msg) {
  m.setParams(msg.params);
  const results = store.state;
  $('dashboard').innerHTML = [
    `<div class="card"><h2>La carrera por el título</h2>${renderTitleRace(msg.S)}</div>`,
    `<div class="card"><h2>Modelo · Mercado · Blend</h2>${renderModelVsMarket(msg.S, msg.market)}</div>`,
    `<div class="card"><h2>Fase de grupos</h2>${renderGroups(msg.S, results)}</div>`,
    `<div class="card"><h2>Llave eliminatoria</h2>${renderBracket(msg.S, results)}</div>`,
    renderCalibration(msg.calibration),
  ].join('');
}

worker.onmessage = (e) => {
  if (e.data.type === 'progress') { $('bar').style.width = `${Math.round(e.data.pct * 100)}%`; return; }
  if (e.data.type === 'done') {
    paintDashboard(e.data);
    $('progress').hidden = true;
    busy = false;
    if (pending) { pending = false; recompute(); }
  }
};

function recompute() {
  if (busy) { pending = true; return; }
  busy = true;
  $('progress').hidden = false; $('bar').style.width = '0%';
  worker.postMessage({ type: 'run', results: { played: store.state.played, ko: store.state.ko }, N: store.state.N });
}

let debounceTimer = null;
function onChange() { clearTimeout(debounceTimer); debounceTimer = setTimeout(recompute, 300); }

let editorSig = '';

// Rebuilds the editor DOM, preserving which <details> the user had open so a
// structural re-render (KO section appears, a KO round is revealed) doesn't
// collapse their place. Newly revealed sections keep their default open state.
function mountEditor() {
  const wasOpen = {};
  $('editor').querySelectorAll('details[data-key]').forEach(d => { wasOpen[d.dataset.key] = d.open; });

  $('editor').innerHTML = renderEditor(store);
  $('editor').querySelectorAll('details[data-key]').forEach(d => {
    if (d.dataset.key in wasOpen) d.open = wasOpen[d.dataset.key];
  });

  editorSig = editorSignature(store.state);
  bindEditor($('editor'), store, onEditorChange);
}

// Called after every editor mutation. Only re-render when the editor's structure
// actually changed (a section/round appeared or disappeared); otherwise leave the
// DOM untouched so open groups and input focus survive while loading scores.
function onEditorChange() {
  if (editorSignature(store.state) !== editorSig) mountEditor();
  onChange();
}

$('sel-n').value = String(store.state.N);
$('sel-n').addEventListener('change', e => { store.state.N = Number(e.target.value); store.save(); recompute(); });

$('btn-export').addEventListener('click', () => {
  const blob = new Blob([store.exportJSON()], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'prode-2026.json'; a.click();
});

$('file-import').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try { store.importJSON(await file.text()); mountEditor(); recompute(); }
  catch (err) { alert('No se pudo importar el archivo: ' + err.message); }
  finally { e.target.value = ''; }
});

$('btn-reset').addEventListener('click', () => { store.reset(); mountEditor(); recompute(); });

mountEditor();
recompute();
