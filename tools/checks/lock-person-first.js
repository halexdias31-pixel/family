/* @family. — tools/checks/lock-person-first.js A PERSON'S WRITE GOES BEFORE A BACKGROUND ONE (instant feel, 27 Dec: live, while papers were
   imported a chunk of library rows at a time, every New task card add waited the whole 30 s for the script lock and then went ahead unlocked).
   backend/write-lock.gs alone, with a stand-in lock and cache: a person's write that cannot have the lock at once says so in the cache while
   it waits, and drops it once it holds the lock; a background write (`yield`, the library's rows: library-drive.gs libRowsLocked_) naps while
   that is said, and goes ahead once it is not, or after lockWait.try; an uncontended write says no wait; every hold says who holds it while it does. Planted: the yield taken out. because: should.now */
'use strict';
const vm = require('vm');
function box(read, plant) {
  const S = { held: false, cache: {}, puts: 0, naps: 0, onNap: null, t: 1798000000000 }; /* a held clock: each nap moves it on */
  const ctx = { SHARED_SETTINGS: { lockWait: { try: 2000, block: 30000 } }, POST_WROTE: false, String, Math, JSON, Date: Object.assign(function () { return { toISOString: () => 'held' }; }, { now: () => S.t }),
    LockService: { getScriptLock: () => ({ tryLock: () => (S.held ? false : (S.held = true)), waitLock: () => { if (S.held) throw new Error('held'); S.held = true; }, releaseLock: () => { S.held = false; } }) },
    CacheService: { getScriptCache: () => ({ get: k => (k in S.cache ? S.cache[k] : null), put: (k, v) => { S.puts++; S.cache[k] = v; }, remove: k => { delete S.cache[k]; } }) },
    Utilities: { getUuid: () => 'u' + S.t, sleep: ms => { S.naps++; S.t += ms; if (S.onNap) S.onNap(); } }, refuse_: () => 'busy', S: v => (v == null ? '' : String(v)), Error };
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
    let b = box(read, plant); b.W(() => 1, {});
    if (b.K in b.S.cache || b.S.cache['lock:long']) out.push('an uncontended write said it was waiting or held long');
    /* a person's write while a background one holds the lock: says it is waiting, and the saying is gone once it goes ahead */
    b = box(read, plant); b.S.held = true; let saidInside = true;
    b.W(() => { saidInside = b.K in b.S.cache; }, { block: true });
    if (!b.S.puts) out.push('a person\'s write that could not have the lock at once did not say it was waiting');
    if (saidInside || Object.keys(b.S.cache).length) out.push('a person\'s write left its waiting said after it went ahead');
    /* a background write while a person is waiting: naps until the saying is gone */
    b = box(read, plant); b.S.cache[b.K] = 'someone'; let ran = false; b.S.onNap = () => { if (b.S.naps >= 3) delete b.S.cache[b.K]; };
    b.W(() => { ran = true; }, { block: true, yield: true });
    if (b.S.naps < 3) out.push('a background write did not wait while a person\'s write was waiting (' + b.S.naps + ' nap(s))');
    if (!ran) out.push('a background write never ran once the person had gone');
    /* and never for ever: at most lockWait.yield */
    b = box(read, plant); b.S.cache[b.K] = 'stuck'; ran = false;
    b.W(() => { ran = true; }, { block: true, yield: true });
    if (!ran || b.S.naps > 11) out.push('a background write waited past lockWait.try for a person who never came (' + b.S.naps + ' naps)');
    /* a write that went ahead without the lock leaves the holder's note as it was */
    b = box(read, plant); b.S.held = true; b.S.cache['lock:now'] = 'the holder'; b.W(() => 1, { block: true });
    if (b.S.cache['lock:now'] !== 'the holder') out.push('a write that went ahead without the lock overwrote or dropped the holder\'s note');
    /* a long hold is noted (who, how long); a short one is not */
    b = box(read, plant); b.W(() => 1, { block: true });
    if (b.S.cache['lock:long']) out.push('a short hold was noted as long');
    if (b.S.cache['lock:now']) out.push('a blocking hold still says it holds the lock after letting it go');
    b = box(read, plant); let named = ''; b.W(() => { named = b.S.cache['lock:now'] || ''; }, { block: true });
    if (!named) out.push('a blocking hold does not say who holds the lock while it does');
    b = box(read, plant); b.W(() => { b.S.t += 3000; }, { block: true });
    if (!/\[\[/.test(b.S.cache['lock:long'] || '')) out.push('a hold longer than lockWait.try was not noted (who held the lock long)');
  } catch (e) { out.push('backend/write-lock.gs did not run: ' + e.message); }
  return out;
}
module.exports = { run, fail: 'a background write does not let a waiting person go first', pass: 'a waiting person\'s write goes before a background one; uncontended writes cost nothing',
  breaks: [{ what: 'the yield taken out', edit: t => t.replace('if (o.yield) lockYield_(W);', '') }, { what: 'the holder not said', edit: t => t.replace("if (held && !o.brief) lockNow_(true, W);", '') }, { what: 'an unlocked write notes itself', edit: t => t.replace('if (held && !o.brief) lockNow_(true, W);', 'lockNow_(true, W);').replace('if (held && !o.brief) { lockLong_', 'if (true) { lockLong_') }, { what: 'long holds not noted', edit: t => t.replace(/lockLong_\(Date\.now\(\) - h0, W\);/, '') }] };
if (require.main === module) { const f = run(); f.forEach(y => console.error('lock-person-first: ' + y)); const c = module.exports.breaks.every(b => run(null, null, b).length > 0);
  console.log('lock-person-first: ' + (f.length || !c ? 'FAIL' : module.exports.pass)); process.exit(f.length || !c ? 1 : 0); }
