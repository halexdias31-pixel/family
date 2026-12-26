/* @family. — tools/checks/gen-set-refresh.js A KEPT GENERATED SET WITHOUT THE QUESTION ASKED IS READ AGAIN (26 Dec: sets now kept the cache's
   longest, since reading one from the site took Apps Script 20-35 s): backend/post-marks.gs marksGenTasks_, with a kept set that lacks the
   asked question, reads the set fresh once and answers from it; with a kept set that holds it, reads nothing more; two of one set's schemes
   read it once. Planted: the fresh read left out. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let b = read('backend/post-marks.gs'); const out = [];
  if (plant && plant.p === 'nofresh') b = b.replace('if (!g[q] && !g.__fresh)', 'if (false)');
  const i = b.indexOf('function marksGenTasks_('), j = b.indexOf('\n}\n', i); if (i < 0) return ['backend/post-marks.gs: marksGenTasks_ not found'];
  const go = (kept, ids) => { const C = { reads: [], marksSchemeBase_: id => id.split('|')[0], marksGenSet_: (p, fresh) => { C.reads.push(fresh ? 'fresh' : 'kept'); return fresh ? { A: { a: 1 }, B: { b: 1 } } : Object.assign({}, kept); } };
    vm.runInNewContext(b.slice(i, j + 3) + '\nthis.r = marksGenTasks_(ids, {}, papers);', Object.assign(C, { ids, papers: Object.fromEntries(ids.map(x => [x, 'P1'])) })); return C; };
  const a = go({ A: { a: 1 } }, ['q:B|Mark scheme']);
  if (!a.r['q:B']) out.push('a kept set without the asked question was not read again: the scheme stays missing');
  const c = go({ A: { a: 1 }, B: { b: 1 } }, ['q:A|Mark scheme', 'q:B|Mark scheme']);
  if (c.reads.join() !== 'kept') out.push('two schemes of one kept set read it ' + c.reads.join(', ') + ', not once from what is kept');
  return out;
}
module.exports = { run, breaks: [{ what: 'the fresh read left out', p: 'nofresh' }],
  fail: 'a kept generated set without the question asked is not read again', pass: 'a kept generated set is read again only when it lacks the question asked, once a request' };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = run(read); f.forEach(x => console.error('gen-set-refresh: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, null, b).length); miss.forEach(b => console.error('gen-set-refresh: planted break not caught: ' + b.what));
  console.log('gen-set-refresh: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
