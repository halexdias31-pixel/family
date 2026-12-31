/* @family. — tools/checks/figs-many.js MANY ROWS' PICTURES IN ONE ROUND (live, 31 Dec, a get's `took`: figs 7.6-19.4 s of a cold get of 20
   questions, each row's pictures read alone). backend/library-figs.gs figsWarm_ in the backend's vm, the pictures' own reading counted: 20
   texts holding 20 pictures read them in one round, then each text's figsIn_ reads none; and backend/library.gs libContent_ warms the held
   rows and each run of rows read. Planted: no warming; libContent_ not warming the rows read. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = [], B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} } });
  if (p === 'none') B.$("figsWarm_ = () => {};");
  B.$("__N = 0; figsResolve_ = hs => { __N++; const o = {}; hs.forEach(h => { o[h] = { type: 'png', b64: 'AAAA' + h }; }); return o; };");
  B.__T = Array.from({ length: 20 }, (_, i) => JSON.stringify({ html: '<img src="fig:png:' + String(i).padStart(32, 'a') + '">' }));
  let r; try { r = JSON.parse(B.$("FIGS_MEM_ = {}; (() => { const hs = figsRefs_(__T[0]); figsWarm_(__T); const n1 = __N; __T.forEach(x => figsIn_(x)); return JSON.stringify([hs.length, n1, __N - n1]); })()")); }
  catch (e) { return ['the pictures could not be read: ' + e.message]; }
  if (!r[0]) out.push('the made-up reference is not read as one (figsRefs_)');
  else { if (r[1] > 1) out.push('20 rows\' pictures took ' + r[1] + ' rounds, not one'); if (r[2] > 0) out.push('after warming, the rows read their pictures again ' + r[2] + ' time(s)'); }
  let lib = fs.readFileSync(path.join(ROOT, 'backend/library.gs'), 'utf8'); if (p === 'rows') lib = lib.replace('figsWarm_(got.map(', 'void (got.map(');
  if (!/figsWarm_\(ids\.map\(t => hit\[keyOf\(t\)\]\)\)/.test(lib)) out.push('libContent_ does not warm the held rows\' pictures');
  if (!/getValues\(\)\);\s*figsWarm_\(got\.map\(/.test(lib)) out.push('libContent_ does not warm each run of rows read');
  return out;
}
module.exports = { run, fail: "a row's pictures are read alone, one round a row", pass: "many rows' pictures are read in one round",
  breaks: [{ what: 'no warming', p: 'none' }, { what: 'the rows read not warmed', p: 'rows' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-many: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
