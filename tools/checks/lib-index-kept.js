/* @family. — tools/checks/lib-index-kept.js A BOOK'S ID INDEX IS KEPT ACROSS LIBRARY GENERATIONS (live, 31 Dec, a get's `took`: a cold get of 20
   questions spent up to 11.8 s rebuilding a book's whole id column, every library write forgetting it). backend/library.gs libIndex_ with
   a stubbed cache and tab: built once, then read from the cache after the generation moved (no read of the tab); and libContent_ asks an
   id the kept index lacks again with the index fresh (a row added since is found, never said missing). Planted: the index keyed by
   generation; a lacking id said missing. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], cache = {}, c = { reads: 0 };
  let lib = fs.readFileSync(path.join(ROOT, 'backend/library.gs'), 'utf8');
  if (p === 'gen') lib = lib.replace('const key = libIndexKey_(def, book);', "const key = 'lbi' + gen + ':' + def.tab + (book ? ':' + book : '');");
  const ASKED_AGAIN = /else \(fresh[^\n]{0,80}? \? missing : moved\)\.push\(/;
  if (p === 'missing') lib = lib.replace(ASKED_AGAIN, 'else missing.push(');
  const store = { get: k => cache[k] == null ? null : cache[k], getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; },
    put: (k, v) => { cache[k] = v; }, putAll: o => { Object.assign(cache, o); }, remove: k => { delete cache[k]; } };
  const B = require('../lib/backend-vm.js').load({ at: true, src: { 'library.gs': lib }, console: { log() {}, warn() {}, error() {} },
    google: { CacheService: { getScriptCache: () => store, getUserCache: () => store }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => '7', setProperty: () => {} }) } } });
  B.__C = c; B.__rows = [['Q-A'], ['Q-B']];
  B.$("__sh = { getLastRow: () => __rows.length + 1, getRange: (r, col, n) => ({ getValues: () => { __C.reads++; return __rows.slice(r - 2, r - 2 + n); } }) };");
  B.$("libIndex_({ tab: 'T' }, __sh, '1', rowCache_(), false, 'b')"); const r1 = c.reads;
  B.$("libIndex_({ tab: 'T' }, __sh, '2', rowCache_(), false, 'b')"); if (c.reads !== r1) out.push('after the generation moved, the id index was read from the tab again (' + (c.reads - r1) + ' read)');
  if (p === 'miss') lib = lib.replace("libCacheWrite_(cache, lost); }", "}");
  /* AN ID FOUND NOWHERE IS LOOKED FOR ONCE A GENERATION: libContent_ end to end, an id no book holds asked twice, the index read once */
  B.$("libDefOf_ = t => ({ key: '__t', id: t.slice(2) }); LIB_FILES.__t = { prefix: 'q', tab: 'T' }; figsIn_ = s => s; libRowIn_ = r => ({ id: r[0], json: '{}' });" +
    " libWhere_ = (def, gen, cache, fresh, ids) => { __C.where = (__C.where || 0) + (fresh ? 1 : 0); return { at: {}, sheets: {}, shelves: [] }; };");
  B.$("libContent_ = eval('(' + String(libContent_).split('libInTasks_(def)').join('false')" + (p === 'miss' ? ".split('libCacheWrite_(cache, lost); }').join('}')" : '') + " + ')');");
  B.$("libContent_(['q:NOWHERE']); libContent_(['q:NOWHERE']);"); if (c.where !== 1) out.push('an id no book holds rebuilt the index ' + c.where + ' times in two asks (once a generation)');
  if (!ASKED_AGAIN.test(lib)) out.push('libContent_ says an id the kept index lacks missing, not asked again fresh');
  return out;
}
module.exports = { run, fail: "a book's id index is rebuilt at every library write, or a new row is said missing", pass: "a book's id index is kept across generations, a lacking id asked again fresh",
  breaks: [{ what: 'the index keyed by generation', p: 'gen' }, { what: 'a lacking id said missing', p: 'missing' }, { what: 'a miss not kept', p: 'miss' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('lib-index-kept: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
