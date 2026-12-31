/* @family. — tools/checks/lib-index-stale.js A KEPT INDEX THAT POINTS AT ANOTHER ROW IS READ AGAIN, NOT SAID MISSING (deploy walk, 28 Dec:
   AQA 8145 June 2022 1AD's Mark scheme opened to nothing once, then opened: rows moved under a kept index while an import ran). backend/library.gs
   libContent_ on stand-ins: the kept index says row 2, the book now holds the id at row 3; the answer must carry it. Planted: no second read. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
function faults(plant) {
  let b = fs.readFileSync(path.join(__dirname, '../../backend/library.gs'), 'utf8');
  if (plant === 'once') b = b.replace('if (moved.length) {', 'if (false) {');
  const i = b.indexOf('function libContent_('), j = b.indexOf('\n}\n', i); if (i < 0) return ['backend/library.gs: libContent_ not found'];
  const rows = { 2: ['q:B', '{"w":"b"}'], 3: ['q:A', '{"w":"a"}'] };
  const C = { libGen_: () => '1', rowCache_: () => ({}), libHotAdd_: () => {}, libCacheGet_: () => ({}), libCachePut_: () => {}, libCacheChunks_: o => o, libCacheWrite_: () => {}, figsIn_: x => x, libTook_: (n, f) => f(), figsWarm_: () => {},
    libDefOf_: t => ({ key: 'q', id: t.slice(2) }), LIB_FILES: { q: { prefix: 'q' } }, libInTasks_: () => false, LIB_PARTS: 1,
    libWhere_: (def, gen, cache, fresh) => ({ at: { A: { key: 'k', row: fresh ? 3 : 2 } }, sheets: { k: { getRange: r => ({ getValues: () => [rows[r]] }) } } }),
    libRowIn_: v => ({ id: v[0].slice(2), json: v[1] }) };
  vm.runInNewContext(b.slice(i, j + 2) + '\nthis.f = libContent_;', C);
  const got = C.f(['q:A'], false);
  return got.tasks['q:A'] && !got.missing.length ? [] : ['a row moved under the kept index is said missing: ' + JSON.stringify(got)];
}
module.exports = { run: (t, tr, b) => faults(b && b.plant), fail: 'a stale kept index makes a present row read as missing', pass: 'a row moved under a kept index is read again, fresh',
  breaks: [{ what: 'no second read', plant: 'once' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('lib-index-stale: ' + x));
  if (!faults('once').length) { console.error('lib-index-stale: break not caught'); process.exitCode = 1; }
  console.log('lib-index-stale: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
