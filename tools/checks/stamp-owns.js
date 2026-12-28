/* @family. — tools/checks/stamp-owns.js THE BACKEND'S OWN WRITES NEVER READ AS A NEW LEDGER (28 Dec: live, a returning sign-in rebuilt its
   payload every minute or two: core.gs ledgerStamp_ remembered only the last own write, so the event flush's own file time, followed by a
   sign-in's own mark, read as a new Ledger and every kept payload was passed over). backend/core.gs ledgerStamp_ and ledgerOwnWrite_ run with a
   made-up cache, clock and Drive: an own write, then another 5 minutes later, then the file's time is the first one's: the stamp holds. And a
   write that is not the backend's own is still a new stamp. Planted: only the last own write remembered. because: should.now */
'use strict';
function faults(plant) {
  const out = [], cache = {}; let now = 1e12, mtime = 1e12 - 3600e3;
  const c = { get: k => (k in cache ? cache[k] : null), getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])), put: (k, v) => { cache[k] = String(v); }, putAll: o => { Object.keys(o).forEach(k => { cache[k] = String(o[k]); }); }, remove: k => { delete cache[k]; } };
  const google = { CacheService: { getScriptCache: () => c }, DriveApp: { getFileById: () => ({ getLastUpdated: () => new Date(mtime) }) } };
  /* (the clock moved by loading the backend again at each moment: one fixed clock a load; the cache is shared, as live) */
  const L = t => { const B = require('../lib/backend-vm.js').load({ at: t, google }), $ = x => { try { return B.$('(() => {' + x + '})()'); } catch (e) { return 'threw: ' + e.message; } };
    $('ledgerId_ = () => "BOOK";'); if (plant && plant.code) $(plant.code); return $; };
  const at = t => { delete cache.LEDGER_STAMP; return L(t)('return ledgerStamp_();'); };
  const s0 = at(now);
  now += 1000; mtime = now; L(now)('ledgerOwnWrite_();'); /* the flush's own write */
  now += 300e3; L(now)('ledgerOwnWrite_();'); /* a sign-in's own mark, five minutes on */
  if (at(now) !== s0) out.push('an earlier own write read as a new Ledger once a later own write was said (every kept payload passed over)');
  now += 900e3; mtime = now - 120e3; /* someone else's write, no own write near it */
  if (at(now) === s0) out.push('a write not the backend\'s own kept the old stamp (a stale payload)');
  return out;
}
module.exports = { run: (t, tr, plant) => faults(plant), fail: 'the backend\'s own writes drop every kept payload, or another\'s write is missed', pass: 'own writes keep the stamp; another\'s moves it',
  breaks: [{ what: 'only the last own write remembered', code: "const __o = ledgerOwnWrite_; ledgerOwnWrite_ = function () { __o(); const c = payloadCache_(), l = JSON.parse(c.get('LEDGER_OWNS') || '[]'); c.put('LEDGER_OWNS', JSON.stringify(l.slice(-1)), CORE_.ownS); };" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('stamp-owns: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('stamp-owns: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('stamp-owns: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
