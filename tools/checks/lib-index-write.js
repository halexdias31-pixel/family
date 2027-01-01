/* @family. — tools/checks/lib-index-write.js THE KEPT INDEX FOLLOWS EACH WRITE (1 Jan: a row an import wrote was not in the kept index, so the
   next ask read its book's whole id column, ~12 s, after every write). backend/library.gs libIndexNote_ in the backend's vm, the cache and a
   tab stubbed: a book's kept index, a row written to it, then the index asked: the new row is there at its place, the tab not read; and the
   import (backend/library-drive.gs) notes its writes. Planted: writes not noted; the import not noting. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], cache = {}, c = { reads: 0 };
  const store = { get: k => cache[k] == null ? null : cache[k], getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { cache[k] = v; }, putAll: o => { Object.assign(cache, o); }, remove: k => { delete cache[k]; } };
  const B = require('../lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} },
    google: { CacheService: { getScriptCache: () => store, getUserCache: () => store }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => '7', setProperty: () => {} }) } } });
  if (p === 'note') B.$('libIndexNote_ = () => {};');
  B.__C = c; B.__rows = [['Q-A'], ['Q-B']];
  B.$("LIB_FILES.__t = { tab: 'T', prefix: 'q' }; __sh = { getLastRow: () => __rows.length + 1, getRange: (r, col, n) => ({ getValues: () => { __C.reads++; return __rows.slice(r - 2, r - 2 + n); } }) };");
  B.$("libIndex_(LIB_FILES.__t, __sh, '1', rowCache_(), false, 'b')"); const r0 = c.reads;
  B.$("libIndexNote_([{ key: '__t', book: 'b', row: 9, item: { id: 'Q-NEW' } }])");
  const ix = JSON.parse(B.$("JSON.stringify(libIndex_(LIB_FILES.__t, __sh, '2', rowCache_(), false, 'b'))"));
  if (ix['Q-NEW'] !== 9) out.push('a row written is not in its book\'s kept index at its place (' + ix['Q-NEW'] + ')');
  if (c.reads !== r0) out.push('after a write the index read the tab again (' + (c.reads - r0) + ' read)');
  if (ix['Q-A'] !== 2) out.push('the kept index lost a row it held');
  let d = fs.readFileSync(path.join(ROOT, 'backend/library-drive.gs'), 'utf8'); if (p === 'import') d = d.replace('libIndexNote_(writes)', 'void (writes)');
  if (!/libIndexNote_\(writes\)/.test(d) || !/writes\.push\(\{ key: key, book: to\.key,/.test(d)) out.push('the import does not note its writes in the kept index');
  return out;
}
module.exports = { run, fail: "a row written is not in its book's kept index, so the next ask reads the whole id column", pass: "each row written has its place put in its book's kept index",
  breaks: [{ what: 'writes not noted', p: 'note' }, { what: 'the import not noting', p: 'import' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('lib-index-write: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
