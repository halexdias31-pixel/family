/* @family. — tools/checks/net-after-lock.js AN ANSWER IS NETTED AFTER THE LOCK (instant feel, 27 Dec: live, a task add's answer ran the
   child-name net (people.gs viewerNet_) inside the docket lock, and the net re-read the whole people tab the write had just dropped, ~1 s that
   every other writer waited). On a made-up book (tools/lib/docket-rows.js): the New task card's add (post-account.gs postDocketImport_) runs
   the net never while the write lock is held, at least once after, and answers a finished entry (never the kept one, core.gs jsonLater_).
   Planted: jsonOut nets inside the lock again. because: should.now */
'use strict';
const PROBE = 'const J0 = jsonOut; jsonOut = function (o) { const r = J0.apply(this, arguments); return WRITE_LOCK_DEPTH_ > 0 ? r : { done: true, getContent: () => JSON.stringify(o) }; }; let inside = 0, after = 0; const v0 = viewerNet_; viewerNet_ = function (o) { if (WRITE_LOCK_DEPTH_ > 0) inside++; else after++; return v0.apply(this, arguments); };'
  + ' let r = null, d = {}; try { r = postDocketImport_({ personId: "POWN", words: "Buy the paper" }, "task", 0); d = JSON.parse(String(r.getContent())); } catch (e) { d = { error: "threw: " + e.message }; } finally { viewerNet_ = v0; jsonOut = J0; }'
  + ' return JSON.stringify({ inside, after, kept: !(r && r.done === true), d });';
function run(read, tracked, plant) {
  const L = require('../lib/docket-rows.js'), out = [];
  const x = L.book({ v: 1, lists: [{ name: 'Docket', tasks: [{ id: 'k1', title: 'Kept before' }] }] }), f = L.on(x.$);
  if (f) return ['the made-up book did not load: ' + f];
  if (plant && plant.code) x.$(plant.code);
  let r; const raw = x.$(PROBE); try { r = JSON.parse(raw); } catch (e) { return ['the add did not run: ' + raw]; }
  if (!r.d || !r.d.success) out.push('the add did not answer success: ' + JSON.stringify(r.d));
  if (r.inside) out.push('the answer was netted inside the write lock (' + r.inside + ' time(s)): every other writer waits on its reads');
  if (!r.after) out.push('the answer was never netted (no child-name net on what leaves)');
  if (r.kept) out.push('the add answered the kept entry, not a finished one');
  return out;
}
module.exports = { run, fail: 'an answer is netted inside the write lock', pass: 'an answer made under the write lock is netted once, after it is let go',
  breaks: [{ what: 'the net inside the lock', code: 'jsonLater_ = function (o) { viewerNet_(o); return { getContent: () => JSON.stringify(o) }; };' }] };
if (require.main === module) { const f = run(); f.forEach(y => console.error('net-after-lock: ' + y)); console.log('net-after-lock: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
