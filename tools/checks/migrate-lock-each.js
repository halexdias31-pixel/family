/* @family. — tools/checks/migrate-lock-each.js A ONE-OFF JOB'S ROWS EACH IN THEIR OWN HOLD (instant feel, 27 Dec: live, svg-out-26dec wrote 40 rows
   of Drive files under one write-lock hold and every task add waited the full 30 s). Run as the backend runs (tools/lib/backend-vm.js): a migrate_
   part marked `lockEach` writes each row in a hold of its own that yields to a person (write-lock.gs `yield`), and a part without it still writes
   all its rows in one hold. Planted: every row in one hold again. because: should.now */
'use strict';
function faults(plant) {
  const out = [];
  const V = require('../lib/backend-vm.js'), bk = V.book();
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const t = bk.tabs[n]; t.getName = () => n; t.setFrozenRows = () => {}; t.getMaxColumns = () => 26; t.getMaxRows = () => 1000; t.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const job = each => '({ id: "x-each", backup: "backup_x_each", parts: [{ tab: "x", read: () => ({ headers: ["id"], rows: [{ id: "a", _row: 2 }, { id: "b", _row: 3 }] }),'
    + ' from: t => t.rows, to: r => ({ id: r.id + "!" }), write: (r, set, t, prep) => { __holds.push(__hold + ":" + (__yield ? "y" : "n")); if (prep !== undefined && prep !== null) __got.push(prep); return ""; }' + (each ? ', lockEach: true, prepare: r => { __prep.push(WRITE_LOCK_DEPTH_); return "P" + r.id; }' : '') + ' }] })';
  let r;
  try {
    r = $('globalThis.__holds = []; globalThis.__prep = []; globalThis.__got = []; globalThis.__hold = 0; globalThis.__yield = false; const w0 = withWriteLock_;'
      + ' withWriteLock_ = function (fn, o) { if (WRITE_LOCK_DEPTH_ > 0) return w0.apply(this, arguments); __hold++; __yield = !!(o && o.yield); return w0.apply(this, arguments); };'
      + ' try { migrate_(' + job(true) + '); const each = __holds.slice(); __holds = []; migrate_(' + job(false).replace('x-each', 'x-one').replace('backup_x_each', 'backup_x_one') + '); return JSON.stringify({ each, one: __holds, prep: __prep, got: __got }); }'
      + ' finally { withWriteLock_ = w0; }');
  } catch (e) { return ['migrate_ did not run: ' + e.message]; }
  const d = JSON.parse(r);
  if (d.each.length !== 2) out.push('a lockEach part did not write both rows (' + d.each.join(' ') + ')');
  else { if (d.each[0].split(':')[0] === d.each[1].split(':')[0]) out.push('a lockEach part wrote its rows in one hold (' + d.each.join(' ') + '): a person waits on every row');
    if (d.each.some(h => !/:y$/.test(h))) out.push('a lockEach row\'s hold does not yield to a person (' + d.each.join(' ') + ')'); }
  if (d.prep.length !== 2 || d.prep.some(x => x > 0)) out.push('a lockEach row\'s slow part (prepare: Drive files) ran inside the write lock (' + d.prep.join(' ') + ')');
  if (d.got.join(' ') !== 'Pa Pb') out.push('a lockEach row\'s write did not get what its prepare made (' + d.got.join(' ') + ')');
  if (d.one.length !== 2 || d.one[0].split(':')[0] !== d.one[1].split(':')[0]) out.push('a part without lockEach no longer writes its rows in one hold (' + d.one.join(' ') + ')');
  return out;
}
module.exports = {
  fail: 'a one-off job holds the write lock across all its rows', pass: 'a lockEach job writes each row in its own yielding hold; others in one hold',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'prepare inside the hold', code: 'const __w = withWriteLock_; const __m2 = migrate_; migrate_ = job => { (job.parts || []).forEach(p => { if (p.prepare) { const pr = p.prepare, wr = p.write; delete p.prepare; p.write = (r, s, t) => wr(r, s, t, pr(r)); } }); return __m2(job); };' }, { what: 'every row in one hold', code: 'const __m = migrate_; migrate_ = job => { (job.parts || []).forEach(p => { delete p.lockEach; }); return __m(job); };' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('migrate-lock-each: ' + x)); console.log('migrate-lock-each: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
