/* @family. — tools/checks/kept-paints.js A KEPT COPY IS DRAWN AT ONCE, SIGNED IN TOO (js/store.js load; 1 Jan, WebKit signed: Task › Any › ENEM ›
   2024 and OCR › Ancient History waited 7 s, the backend's time, because a signed load drew its kept copy only once its asks had come back):
   js/store.js load, run with a kept copy for a made-up signed-in person and asks that never answer, paints before it returns. Planted: the
   paint left to the asks again. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = { asks: s => s.replace("try { paint(); if (USER && typeof kindAsks_ === 'function') kindAsks_(tag); }", "try { if (USER && typeof kindAsks_ === 'function') kindAsks_(tag); else paint(); }") };
function run(read, tracked, P0) {
  const plant = P0 && (P0.p || P0), src0 = read('js/store.js'), src = plant ? PLANTS[plant](src0) : src0;
  if (plant && src === src0) return ['the plant ' + plant + ' found nothing to undo'];
  const who = { personId: 'made-up' }, store = {}, box = { console, window: {}, paint: () => { box.painted++; }, painted: 0, kindAsks_: () => new Promise(() => {}),
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
    fetch: () => new Promise(() => {}), setTimeout: () => 0, clearTimeout: () => {}, navigator: { onLine: true }, document: { getElementById: () => null, addEventListener: () => {} },
    addEventListener: () => {}, stuffDirty_: () => {}, outboxFlush_: () => {}, AbortSignal: undefined, setInterval: () => 0, SHARED_SETTINGS: { backendBase: { use: '', worker: '' } } };
  box.window = box; const key = (/const DATA_KEEP_ = '([^']+)'/.exec(src) || [])[1], me = (/localStorage\.getItem\('([^']+)'\) \|\| 'null'\); \} catch \(e\) \{ USER = null/.exec(src) || [])[1];
  if (!key || !me) return ['js/store.js keeps no copy under DATA_KEEP_, or reads no signed-in person'];
  store[me] = JSON.stringify(who); store[key] = JSON.stringify({ p: who.personId, d: { tasks: [] }, m: {} });
  try { vm.runInNewContext(src + '\nthis.load = load;', box); } catch (e) { return ['js/store.js does not load on its own: ' + e.message]; }
  try { box.load(); } catch (e) { /* the fresh load's own steps need the page; the kept copy's draw comes first */ }
  return box.painted ? [] : ['a signed-in load with a kept copy drew nothing until its asks came back (the backend\'s time)'];
}
module.exports = { run, fail: 'a signed-in kept copy waits for its asks before it is drawn', pass: 'a kept copy is drawn at once, signed in or not', breaks: [{ what: 'the paint left to the asks again', p: 'asks' }] };
