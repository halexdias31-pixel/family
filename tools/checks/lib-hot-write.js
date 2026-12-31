/* @family. — tools/checks/lib-hot-write.js THE HOT LIST IS WRITTEN ONLY WITH NEWS (live, 31 Dec: a guest's mark took 3-15 s, 2-10 s of it a
   cache write of the hot list only to move an id it already held to the front): backend/library.gs libHotAdd_, run on a made-up cache, writes
   nothing when every id asked is already in the list, and adds an id it lacks. Planted: the guard taken out. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let s = read('backend/library.gs'); const out = [];
  if (plant && plant.p === 'always') s = s.replace('if (now.every(t => old.indexOf(t) !== -1)) return;', '');
  const i = s.indexOf('function libHotAdd_('), j = s.indexOf('\n}\n', i), src = i === -1 ? '' : s.slice(i, j + 2);
  const call = (had, ids) => { const put = {}; const C = { S: x => String(x == null ? '' : x), LIB_HOT_KEY: 'hot', LIB_HOT_MAX: 50, libCacheGet_: () => ({ hot: JSON.stringify(had) }), libCachePut_: () => { put.direct = 1; }, libCacheChunks_: (o, k, v) => { o[k] = v; } };
    try { vm.runInNewContext(src + '\nlibHotAdd_({}, ' + JSON.stringify(ids) + ', P);', Object.assign(C, { P: put })); } catch (e) { return { error: e.message }; } return put; };
  const same = call(['q:1', 'q:2'], ['q:2']), fresh = call(['q:1'], ['q:3']);
  if (same.error || fresh.error) out.push('backend/library.gs libHotAdd_ does not run: ' + (same.error || fresh.error));
  else { if (Object.keys(same).length) out.push('backend/library.gs libHotAdd_: the hot list is written though every id asked is in it already (a 2-10 s cache write per mark)');
    if (!fresh.hot || JSON.parse(fresh.hot)[0] !== 'q:3') out.push('backend/library.gs libHotAdd_: an id the list lacks is not added'); }
  return out;
}
module.exports = { run, fail: 'the hot list is rewritten with no news', pass: 'the hot list is written only when an id is new', breaks: [{ what: 'the guard taken out', p: 'always' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('lib-hot-write: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('lib-hot-write: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
