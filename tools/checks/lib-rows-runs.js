/* @family. — tools/checks/lib-rows-runs.js A LIBRARY ROW READ IS ONE SHEETS READ A RUN OF NEIGHBOURS, ITS PLACE KEPT BY ID (live, 31 Dec: an
   uncached get of 20 questions took 3-14 s, one 55 s: one Sheets read a row, and every row's place forgotten whenever the library's generation
   moved). backend/library-tasks.gs libTasksSome_ on a stubbed tab of 40 rows: 20 neighbouring ids cold take the id column and one read; the
   same 20 after the generation moved take one read; a moved row is still found by its id. Planted: a read a row; the place kept by generation. because: should.now */
'use strict';
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], cache = {}, c = { reads: 0 }; let gen = '7';
  const store = { get: k => cache[k] == null ? null : cache[k], getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { cache[k] = v; }, putAll: o => { Object.assign(cache, o); }, remove: k => { delete cache[k]; } };
  const google = { CacheService: { getScriptCache: () => store, getUserCache: () => store }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => gen, setProperty: () => {} }) } };
  const src = {}; if (p) { const fs = require('fs'), path = require('path'); let s = fs.readFileSync(path.join(__dirname, '..', '..', 'backend/library-tasks.gs'), 'utf8');
    s = p === 'each' ? s.replace('u[j + 1] === u[j] + 1', 'false') : s.replace("gk = id => 'lrow:' + def.prefix", "gk = id => 'lrow' + libGen_() + ':' + def.prefix"); src['library-tasks.gs'] = s; }
  const B = require('../lib/backend-vm.js').load({ at: true, google, src, console: { log() {}, warn() {}, error() {} } });
  B.__T = [['id', 'json']].concat(Array.from({ length: 40 }, (_, i) => ['zt:R' + i, '{"html":"r' + i + '"}']));
  B.__C = c;
  B.$("__store = () => ({ sheet: { getLastRow: () => __T.length, getLastColumn: () => 2, getRange: (r, col, n, w) => ({ getValues: () => { __C.reads++; return __T.slice(r - 1, r - 1 + n).map(v => v.slice(col - 1, col - 1 + w)); } }) } }); __head = () => __T[0]; __pure = (def, r) => r.id ? { id: r.id, json: r.json, sum: 's' } : null; LIB_GEN_NOW_ = '';" +
    " libTasksSome_ = eval('(' + String(libTasksSome_).split('storeTasks_([])').join('__store()').split('tabHead_(sh)').join('__head()').split('libTaskRowPure_(').join('__pure(') + ')');");
  const ids = Array.from({ length: 20 }, (_, i) => 'R' + (i + 10)), ask = () => { c.reads = 0; const o = B.$('libTasksSome_({ prefix: "zt" }, ' + JSON.stringify(ids) + ')'); return [Object.keys(o).length, c.reads]; };
  let [n, r] = ask(); if (n !== 20) out.push('20 ids served ' + n + ' rows'); if (r > 2) out.push('20 neighbouring rows cold took ' + r + ' Sheets reads (the id column and one run)');
  gen = '8'; B.$("LIB_GEN_NOW_ = '';"); [n, r] = ask(); if (r > 1) out.push('after the generation moved, 20 known rows took ' + r + ' Sheets reads, not one');
  B.__T.splice(5, 0, ['zt:NEW', '{}']); [n, r] = ask(); if (n !== 20) out.push('rows moved down one were not found by their id (' + n + ' of 20)');
  return out;
}
module.exports = { run, fail: 'a library read is one Sheets read a row, or forgets where rows are', pass: 'a library read is one Sheets read a run of neighbours, each place kept by id',
  breaks: [{ what: 'a read a row', p: 'each' }, { what: 'the place kept by generation', p: 'gen' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('lib-rows-runs: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
