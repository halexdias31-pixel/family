/* @family. — tools/checks/lock-person-first.js A PERSON'S WRITE GOES BEFORE A BACKGROUND ONE (instant feel, 27 Dec: live, while papers were
   imported a chunk of library rows at a time, every New task card add waited the whole 30 s for the script lock and then went ahead unlocked).
   backend/write-lock.gs alone, with a stand-in lock and cache: a person's write that cannot have the lock at once says so in the cache while
   it waits, and drops it once it holds the lock; a background write (`yield`, the library's rows: library-drive.gs libRowsLocked_) naps while
   that is said, and goes ahead once it is not, or after lockWait.yield; an uncontended write touches no cache. Planted: the yield taken out. because: should.now */
'use strict';
const vm = require('vm');
function box(read, plant) {
  const S = { held: false, cache: {}, puts: 0, naps: 0, onNap: null };
  const ctx = { SHARED_SETTINGS: { lockWait: { try: 5000, block: 30000, yield: 2000, nap: 250 } }, POST_WROTE: false, String, Math, Date, JSON,
    LockService: { getScriptLock: () => ({ tryLock: () => (S.held ? false : (S.held = true)), waitLock: () => { if (S.held) throw new Error('held'); S.held = true; }, releaseLock: () => { S.held = false; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in S.cache ? S.cache[k] : null), put: (k, v) => { S.puts++; S.cache[k] = v; }, remove: k => { delete S.cache[k]; } }) },
    Utilities: { sleep: () => { S.naps++; if (S.onNap) S.onNap(); } }, refuse_: () => 'busy' };
  let src = read('backend/write-lock.gs');
  if (plant && plant.edit) src = plant.edit(src);
  vm.createContext(ctx); vm.runInContext(src + '\nthis.W = withWriteLock_; this.K = LOCK_WANT_KEY_;', ctx);
  return { S, W: ctx.W, K: ctx.K };
}
function run(read, tracked, plant) {
  read = read || (f => require('fs').readFileSync(require('path').join(__dirname, '../..', f), 'utf8'));
  const out = [];
  try {
    /* uncontended: no cache touched */
    let b = box(read, plant); b.W(() => 1, { block: true });
    if (b.S.puts) out.push('an uncontended write wrote to the cache (' + b.S.puts + ' time(s)); it should cost nothing');
    /* a person's write while a background one holds the lock: says it is waiting, and the saying is gone once it goes ahead */
    b = box(read, plant); b.S.held = true; let saidInside = true;
    b.W(() => { saidInside = Object.keys(b.S.cache).length > 0; }, { block: true });
    if (!b.S.puts) out.push('a person\'s write that could not have the lock at once did not say it was waiting');
    if (saidInside || Object.keys(b.S.cache).length) out.push('a person\'s write left its waiting said after it went ahead');
    /* a background write while a person is waiting: naps until the saying is gone */
    b = box(read, plant); b.S.cache[b.K] = 'someone'; let ran = false; b.S.onNap = () => { if (b.S.naps >= 3) delete b.S.cache[b.K]; };
    b.W(() => { ran = true; }, { block: true, yield: true });
    if (b.S.naps < 3) out.push('a background write did not wait while a person\'s write was waiting (' + b.S.naps + ' nap(s))');
    if (!ran) out.push('a background write never ran once the person had gone');
    /* and never for ever: at most lockWait.yield */
    b = box(read, plant); b.S.cache[b.K] = 'stuck'; ran = false; const t0 = Date.now(); b.S.onNap = () => { const e = Date.now() + 300; while (Date.now() < e) { /* time passes */ } };
    b.W(() => { ran = true; }, { block: true, yield: true });
    if (!ran || Date.now() - t0 > 6000) out.push('a background write waited past lockWait.yield for a person who never came');
  } catch (e) { out.push('backend/write-lock.gs did not run: ' + e.message); }
  return out;
}
module.exports = { run, fail: 'a background write does not let a waiting person go first', pass: 'a waiting person\'s write goes before a background one; uncontended writes cost nothing',
  breaks: [{ what: 'the yield taken out', edit: t => t.replace('if (o.yield) lockYield_(W);', '') }] };
if (require.main === module) { const f = run(); f.forEach(y => console.error('lock-person-first: ' + y)); const c = module.exports.breaks.every(b => run(null, null, b).length > 0);
  console.log('lock-person-first: ' + (f.length || !c ? 'FAIL' : module.exports.pass)); process.exit(f.length || !c ? 1 : 0); }
