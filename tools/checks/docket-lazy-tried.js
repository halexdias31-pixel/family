/* @family. — tools/checks/docket-lazy-tried.js AN ADD DOES NOT READ WHAT WAS TICKED (instant feel, 27 Dec: live, a New task card add held the one
   docket writer's lock 7 s, 3 s of it reading the whole entries log for `tried`, which only a tick, a read or an ask uses). On a made-up book
   (tools/lib/docket-rows.js): the add (post-account.gs postDocketImport_ `words`) must answer success without reading the entries (docketTried_), and a
   tick (docketDo_ `tick`) must still call it. Planted: the plan reads `tried` up front again. because: should.now */
'use strict';
const PROBE = 'let N = 0; const t0 = readKindCols_; readKindCols_ = function (k) { if (k === "entry") N++; return t0.apply(this, arguments); };'
  + ' const j0 = jsonOut; jsonOut = o => ({ getContent: () => JSON.stringify(o) }); let add = {}, addN = 0, tickN = 0;'
  + ' try { add = JSON.parse(String(postDocketImport_({ personId: "POWN", words: "Buy the paper" }, "task", 0).getContent())); addN = N; N = 0;'
  + '   docketDo_(findPerson("", "POWN"), { do: "tick" }); tickN = N; } catch (e) { add = { error: "threw: " + e.message }; } finally { jsonOut = j0; readKindCols_ = t0; }'
  + ' return JSON.stringify({ add, addN, tickN });';
function run(read, tracked, plant) {
  const L = require('../lib/docket-rows.js'), out = [];
  const x = L.book({ v: 1, lists: [{ name: 'Docket', tasks: [{ id: 'k1', title: 'Kept before' }] }] }), f = L.on(x.$);
  if (f) return ['the made-up book did not load: ' + f];
  if (plant && plant.code) x.$(plant.code);
  let r; const raw = x.$(PROBE); try { r = JSON.parse(raw); } catch (e) { return ['the add did not run: ' + raw]; }
  if (!r.add || !r.add.success) out.push('the add did not answer success: ' + JSON.stringify(r.add));
  if (r.addN) out.push('a task add read the entries log for what was ticked (' + r.addN + ' time(s)), under the one docket writer\'s lock');
  if (!r.tickN) out.push('a tick no longer reads what was ticked (it would tick the same occurrence twice)');
  return out;
}
module.exports = { run, fail: 'a task add reads what was ticked under the lock', pass: 'a task add reads nothing it does not use; a tick still reads what was ticked',
  breaks: [{ what: 'the plan reads tried up front', code: 'const p0_ = docketPlanOf_; docketPlanOf_ = function () { const p = p0_.apply(this, arguments); if (p) void p.tried; return p; };' }] };
if (require.main === module) { const f = run(); f.forEach(y => console.error('docket-lazy-tried: ' + y)); console.log('docket-lazy-tried: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
