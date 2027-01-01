/* @family. — tools/checks/figs-ids-kept.js THE PICTURE IDS KEPT FOR GOOD (1 Jan: kept only in the cache, they lapsed within hours and a cold get
   looked ten or more pictures up by name, 6-13 s). backend/library-figs.gs in the backend's vm, the cache and the Figures book stubbed: an id
   said is written to the id tab; the cache then emptied (lapsed) and the request fresh, the id is still found, from the tab, read once.
   Planted: the id said to the cache only; a lapsed id not read from the tab; the tab in the full Figures book. because: should.now */
'use strict';
function tab(rows) { return { rows, getLastRow: () => rows.length, getRange: (r, c, n, w) => ({
  getValues: () => { tab.reads++; return rows.slice(r - 1, r - 1 + n).map(x => x.slice(c - 1, c - 1 + w)); },
  setValues: v => { v.forEach((x, i) => { rows[r - 1 + i] = x.slice(); }); } }) }; }
tab.reads = 0;
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], cache = {}, tabs = {};
  const store = { get: k => cache[k] == null ? null : cache[k], getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { cache[k] = v; }, putAll: o => { Object.assign(cache, o); }, remove: k => { delete cache[k]; } };
  const B = require('../lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { CacheService: { getScriptCache: () => store, getUserCache: () => store } } });
  B.__tabs = tabs; B.__tab = tab;
  B.$("__ss = { insertSheet: n => (__tabs[n] = __tab([])) }; __main = { getParent: () => __ss }; tabFind_ = (ss, ns) => __tabs[ns[0]] || null;");
  B.$("__P = {}; scriptProps_ = () => ({ getProperty: k => __P[k] || null, setProperty: (k, v) => { __P[k] = v; } }); SpreadsheetApp = { create: () => ({ getId: () => 'book-1', insertSheet: __ss.insertSheet }), openById: () => __ss };");
  if (p === 'say') B.$("figsIdsSay_ = eval('(' + String(figsIdsSay_).split('const t = figsIdTab_(true);').join('return;').split('if (!add.length) return;').join('') + ')');");
  if (p === 'read') B.$("figsIdsOf_ = eval('(' + String(figsIdsOf_).split('if (lapsed.length)').join('if (false)') + ')');");
  B.$("figsIdsSay_({ h1: 'id-1', h2: 'id-2' })");
  const t0 = tabs[B.$('FIGS_.idTab')];
  if (!t0 || t0.rows.filter(r => r[0] === 'h1' && r[1] === 'id-1').length !== 1) out.push('an id found was not written to the Figures book\'s id tab');
  Object.keys(cache).forEach(k => { delete cache[k]; }); B.$('requestFresh_()'); tab.reads = 0;
  const got = JSON.parse(B.$("JSON.stringify(figsIdsOf_(['h1', 'h2', 'h3']))"));
  if (got.h1 !== 'id-1' || got.h2 !== 'id-2') out.push('with the cache lapsed the ids were not found (' + JSON.stringify(got) + ')');
  if (got.h3) out.push('an id never said was found');
  B.$("figsIdsOf_(['h1', 'h3'])"); if (!p && tab.reads > 1) out.push('the id tab was read ' + tab.reads + ' times in one request, not once');
  B.$("figsIdsSay_({ h1: 'id-1' })"); if (t0 && t0.rows.length !== 3) out.push('an id already kept was written again (' + (t0.rows.length - 1) + ' rows)');
  let src = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'backend/library-figs.gs'), 'utf8'); if (p === 'full') src = src.replace('function figsIdTab_(make) { const props', 'function figsIdTab_(make) { figsSheet_(make); const props');
  const fn = (src.split('function figsIdTab_(make) {')[1] || '').split('\n}')[0].split('\nfunction ')[0];
  if (/figsSheet_\(/.test(fn)) out.push('the id tab is in the Figures book, which is at Google\'s size limit and cannot be written');
  return out;
}
module.exports = { run, fail: 'picture ids are kept in the cache only, so they lapse and cold gets look pictures up by name', pass: "picture ids are kept for good in the Figures book's id tab",
  breaks: [{ what: 'the id said to the cache only', p: 'say' }, { what: 'a lapsed id not read from the tab', p: 'read' }, { what: 'the id tab in the full Figures book', p: 'full' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-ids-kept: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
