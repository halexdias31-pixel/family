/* @family. — tools/checks/throttle-clear.js A SIGN-IN WITH NO WRONG TRIES WRITES NO THROTTLE (30 Dec, cold sign-in: the throttle key was
   deleted on every sign-in though it was never there, ~0.45 s live; backend/booking.gs authThrottle_, authClearThrottle_): on a made-up
   store the throttle is read once a request; a clear with nothing stored deletes nothing; a clear after wrong tries deletes the key, and
   a failed read still deletes. Planted: the clear deleting unread; the clear never deleting. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const fn = (t, name) => { const m = new RegExp('^function ' + name + '\\([^\\n]*\\}$', 'm').exec(t) || new RegExp('(?:function ' + name + '\\([\\s\\S]*?\\n\\}|const ' + name + ' = [^\\n]*)').exec(t); return m ? m[0] : ''; };
function faults(plant) {
  const src = (plant && plant.booking) || fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
  const code = ['authThrottleKey_', 'authTriesMemo_', 'authThrottle_', 'authClearThrottle_'].map(n => fn(src, n));
  if (code.some(c => !c)) return ['backend/booking.gs lacks the throttle code'];
  const store = {}, n = { get: 0, del: 0 }, P = { getProperty: k => { n.get++; if (P.blip) throw new Error('blip'); return k in store ? store[k] : null; }, deleteProperty: k => { n.del++; delete store[k]; } };
  const ctx = { _cache: {}, S: x => (x == null ? '' : String(x)), JSON, Object, colName_: x => x, personDisplayName: () => '', authProps_: () => P };
  vm.createContext(ctx); vm.runInContext(code.join('\n'), ctx);
  const me = { personId: 'P1' }, out = [];
  ctx.authThrottle_(me); ctx.authClearThrottle_(null, me);
  if (n.get !== 1) out.push('the throttle was read ' + n.get + ' times in one request (once)');
  if (n.del) out.push('a sign-in with no wrong tries deleted the throttle key');
  ctx._cache = {}; store.AUTH_TRIES_P1 = '{"n":2}'; n.del = 0; ctx.authThrottle_(me); ctx.authClearThrottle_(null, me);
  if (!n.del || store.AUTH_TRIES_P1) out.push('a sign-in after wrong tries left the throttle in place');
  ctx._cache = {}; store.AUTH_TRIES_P1 = '{"n":2}'; P.blip = true; n.del = 0; ctx.authClearThrottle_(null, me); P.blip = false;
  if (!n.del) out.push('a failed throttle read kept the throttle (a clear must still delete)');
  return out;
}
const B = () => fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
module.exports = { fail: 'a sign-in writes the throttle needlessly, or keeps it after wrong tries', pass: 'the throttle read once; cleared only when it is there',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the clear deleting unread', booking: B().replace('if (!Object.keys(authThrottle_(r)).length) return; ', '') },
    { what: 'the clear never deleting', booking: B().replace('if (!Object.keys(authThrottle_(r)).length) return; ', 'return; ') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('throttle-clear: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('throttle-clear: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('throttle-clear: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
