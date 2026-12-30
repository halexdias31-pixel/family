/* @family. — tools/checks/test-sessions-out.js ONLY THE MADE-UP ACCOUNTS' OLD SESSIONS END (30 Dec; backend/access-job-testSessionsOut30Dec.gs):
   on a made-up session store, the test account's and a walk sign-up's sessions older than six hours end; a real person's sessions, a gone
   account's, and a made-up account's recent ones stay; the counts say each kind. Planted: the job ending a real person's sessions; the job
   ending a recent session. because: persons+should.safe */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const SRC = () => fs.readFileSync(path.join(ROOT, 'backend/access-job-testSessionsOut30Dec.gs'), 'utf8');
function faults(plant) {
  const store = {}, now = 1e12, H = 3600000;
  const put = (k, id, ageH) => { store['AUTH_S_' + k] = JSON.stringify({ id, made: now - ageH * H }); };
  put('t1', 'P-TEST', 30); put('t2', 'P-TEST', 1); put('w1', 'P-WALK', 30); put('r1', 'P-REAL', 30); put('r2', 'P-REAL', 400); put('g1', 'P-GONE', 30);
  store.LIVE_CHECK_ACCOUNT = 'P-TEST';
  const P = { getProperties: () => Object.assign({}, store), getProperty: k => (k in store ? store[k] : null), setProperty: (k, v) => { store[k] = v; }, deleteProperty: k => { delete store[k]; }, setProperties: (o, only) => { if (only) Object.keys(store).forEach(k => { delete store[k]; }); Object.assign(store, o); } };
  const rows = [{ id: 'P-TEST' }, { id: 'P-WALK', came_from: 'sweep-test' }, { id: 'P-REAL' }];
  const ctx = { S: x => (x == null ? '' : String(x)), N: x => Number(x) || 0, JSON, Object, Error, Date: Object.assign(function () { return new Date(now); }, { now: () => now }), DELETED_F: 'deleted', SO_: { prefix: 'AUTH_S_' },
    CORE_: { cacheS: 21600, ownMs: 20000 }, SWEEP_CAME: 'sweep-test', SWEEP_OLD_HANDLES_: [], sweepHandleSum_: x => x, key: x => String(x || ''),
    authSessions_: () => P, COPY: {}, bookBackupName_: (k, w) => k + ' ' + w, bookBackupFolder_: () => ({ createFile: (n, t) => { ctx.COPY.text = t; return { setTrashed: v => { ctx.COPY.trashed = v; } }; } }), withWriteLock_: f => f(), authWhoForget_: () => {}, readKind_: () => ({ rows }), pidOf_: r => r.id, colName_: n => (n === 'cameFrom' ? 'came_from' : n) };
  vm.createContext(ctx);
  try { vm.runInContext((plant && plant.src) || SRC(), ctx); } catch (e) { return ['the job does not run: ' + e.message]; }
  const out = [], before = ctx.tsoCount_();
  if (JSON.stringify(before) !== JSON.stringify({ test: 2, walk: 1, gone: 1, real: 2, oldMadeUp: 2 })) out.push('the counts by kind are wrong: ' + JSON.stringify(before));
  let threw = ''; try { ctx.tsoRun_(); } catch (e) { threw = e.message; }
  if (threw && !/written back/.test(threw)) out.push('the job failed: ' + threw);
  const left = Object.keys(store).filter(k => k.indexOf('AUTH_S_') === 0).sort().join(',');
  if (left !== 'AUTH_S_g1,AUTH_S_r1,AUTH_S_r2,AUTH_S_t2') out.push('after the job the sessions left are ' + left + ' (a real person\'s, a gone account\'s and a recent one stay; the old made-up ones end)');
  if (!ctx.COPY.text || JSON.parse(ctx.COPY.text).AUTH_S_r1 === undefined) out.push('no copy of the whole store was kept before the write');
  if (!out.length && !ctx.COPY.trashed) out.push('the copy was kept after the check held');
  if (ctx.proofTestSessionsOut_()) out.push('the proof does not hold after the job: ' + ctx.proofTestSessionsOut_());
  return out;
}
module.exports = { fail: "a made-up account's old session is kept, or another session ended", pass: "only the made-up accounts' old sessions end; a real person's stay",
  run: (t, tr, p) => faults(p),
  breaks: [{ what: "the job ending a real person's sessions", src: SRC().replace("if (old && (kind === 'test' || kind === 'walk')) gone[k] = 1;", "if (old && kind !== 'gone') gone[k] = 1;") },
    { what: 'the job ending a recent session', src: SRC().replace("if (old && (kind === 'test' || kind === 'walk')) gone[k] = 1;", "if (kind === 'test' || kind === 'walk') gone[k] = 1;") },
    { what: 'the write losing a real session, left as it is', write: true, src: SRC().replace('P.setProperties(keep, true);', "delete keep.AUTH_S_r1; P.setProperties(keep, true);").replace('if (lost) {', 'if (false) {') },
    { what: 'a real session lost and never written back', src: SRC().replace('P.setProperties(keep, true);', "delete keep.AUTH_S_r1; P.setProperties(keep, true);").replace('P.setProperties(all, true);', '') },
    { what: 'no copy first', src: SRC().replace("createFile(bookBackupName_('user-properties', new " + "Date().toISOString()), JSON.stringify(all), 'application/json')", "createFile('x', '{}', 'application/json')") },
    { what: 'the job dropping the keys it does not end', src: SRC().replace("if (!gone[k]) keep[k] = all[k];", "if (!gone[k] && k.indexOf('AUTH_S_r') !== 0) keep[k] = all[k];") }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('test-sessions-out: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('test-sessions-out: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('test-sessions-out: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
