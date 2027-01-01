/* @family. — tools/checks/status-inactive.js AN INACTIVE QUESTION IS NEVER JUDGED BROKEN (1 Jan: 1,120 of the live withheld were rows already
   off, 741 of them the retired worksheets of 1st Class Maths and Corbett, counted as ~fig papers whose figures no read will bring, so the
   withheld counts and their causes held questions no one is offered): tools/lib/status-why.js broken sets no inactive row broken and names it
   under no cause; an active one still is. Planted: the inactive guard removed.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const F = path.join(__dirname, '..', 'lib', 'status-why.js');
function load(plant) { if (!plant) return require(F); const src = fs.readFileSync(F, 'utf8'), t = src.replace('  if (off().has(String(id))) return false;\n', '');
  if (t === src) throw new Error('plant found nothing to change'); const m = new Module(F, module); m.filename = F; m.paths = Module._nodeModulePaths(path.dirname(F)); m._compile(t, F); return m.exports; }
function run(read, tracked, plant) {
  const W = load(plant && plant.p), out = [];
  W.offOf([{ row_id: 'Q-W-1', active: 'False' }, { row_id: 'Q-P-1', active: 'True' }]);
  const st = { status: {} };
  W.broken(st, 'Q-W-1', 'lost: ~fig'); W.broken(st, 'Q-P-1', 'lost: ~fig');
  if (st.status['Q-W-1']) out.push('an inactive question is set broken (' + st.status['Q-W-1'] + ')');
  if (Object.values(st.why || {}).flat().includes('Q-W-1')) out.push('an inactive question is named under a cause');
  if (st.status['Q-P-1'] !== 'broken' || !(st.why['lost: ~fig'] || []).includes('Q-P-1')) out.push('an active question is no longer set broken under its cause');
  W.fresh();
  return out;
}
module.exports = { run, fail: 'inactive questions are counted as withheld', pass: 'an inactive question is judged by no rule; an active one still is',
  breaks: [{ what: 'the inactive guard removed', p: 'guard' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('status-inactive: ' + x));
  miss.forEach(b => console.error('status-inactive: break not caught: ' + b.what));
  const bad = o.length || miss.length; console.log('status-inactive: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
