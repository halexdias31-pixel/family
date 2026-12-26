/* @family. — tools/checks/saved-refusal.js A REFUSAL IS SAID AS THE BACKEND SAID IT (live walk, 26 Dec: New task › People named nobody, the
   backend answered "No account is called …", and the card said "Offline · retrying" and sent it again and again). js/store.js saved_, the one
   save path, run as written: an answer with `error` says that error, hands it to the caller's undo and is not sent again; no answer at all
   still says no connection and may be sent again. Planted: a refusal said as no connection; a refusal sent again. because: should.now */
'use strict';
const vm = require('vm');
/* A PROMISE THAT SETTLES AT ONCE, so the rule runs whole and synchronously (tools/ci.js reads a rule's faults as it returns). */
const now = (ok, v) => (v && v.__now ? v : { __now: true, ok, v,
  then(f, g) { const h = ok ? f : g; if (!h) return this; try { return now(true, h(v)); } catch (e) { return now(false, e); } },
  catch(g) { return this.then(null, g); }, finally(f) { f && f(); return this; } });
const NOW = { resolve: v => now(true, v), reject: e => now(false, e) };
function check(read, plant) {
  let s = read('js/store.js');
  if (plant === 'offline') s = s.replace("STORE.said = said || { w: 'no-connection-retry' }", "STORE.said = { w: 'no-connection-retry' }");
  if (plant === 'again') s = s.replace('SAVE.again = said ? null : o.again || null', 'SAVE.again = o.again || null');
  const line = (s.match(/^const saved_ = [\s\S]*?return null; \}\); \};$/m) || [''])[0];
  if (!line) return ['js/store.js: saved_ not found'];
  const C = { STORE: {}, SAVE: {}, WAIT: {}, STORE_: { undoMs: 1, waitMs: 1 }, stuffDirty_: () => {}, waitPaint_: () => {}, setTimeout: () => {}, Promise: NOW, Object, Error, String, Date };
  try { vm.runInNewContext(line + '\nthis.f = saved_;', C); } catch (e) { return ['saved_ does not run: ' + e.message]; }
  const out = []; let got = 'none';
  C.f(NOW.resolve({ error: 'No account is called X.' }), { again: () => {}, undo: e => { got = e; } });
  if (C.STORE.said !== 'No account is called X.') out.push('a refusal is said as ' + JSON.stringify(C.STORE.said) + ', not as the backend said it');
  if (got !== 'No account is called X.') out.push('the caller\'s undo is not told the refusal');
  if (C.SAVE.again) out.push('a refusal is sent again');
  C.STORE.said = null; C.f(NOW.reject(new Error('net')), { again: () => {}, undo: () => {} });
  if (!C.STORE.said || C.STORE.said.w !== 'no-connection-retry' || !C.SAVE.again) out.push('no answer is no longer said as no connection, to be sent again');
  return out;
}
module.exports = { run: (read, tracked, plant) => check(read, plant && plant.p), fail: 'a refusal is said as no connection', pass: 'a refusal is said as the backend said it, and only no answer is no connection',
  breaks: [{ what: 'a refusal said as no connection', p: 'offline' }, { what: 'a refusal sent again', p: 'again' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = check(read); o.forEach(x => console.error('saved-refusal: ' + x)); const caught = module.exports.breaks.every(b => check(read, b.p).length > 0);
  console.log('saved-refusal: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
