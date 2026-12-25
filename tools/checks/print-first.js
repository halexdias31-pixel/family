/* @family. — tools/checks/print-first.js PRINT AND POST WORKS WHEN FIRST OPENED (owner, 25 Dec: blank when opened signed out or with no papers
   chosen): js/learn.js printPills_, run signed out and with nothing chosen, says what to do (a word the settings hold), never nothing.
   Planted: blank again signed out. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let L = read('js/learn.js'); const out = [];
  if (plant && plant.p === 'blank') L = L.replace("if (!USER) return [pill_('said', { text: { w: 'print-sign-in' } })];", 'if (!USER) return [];');
  const i = L.indexOf('function printPills_('), j = L.indexOf('\n}\n', i); if (i < 0) return ['js/learn.js: printPills_ not found'];
  const C = { USER: null, pill_: (is, o) => ({ is, w: o && o.text && o.text.w }), printSel_: () => [], PRINT_SAID: {} };
  vm.runInNewContext(L.slice(i, j + 2) + '\nthis.f = printPills_;', C);
  const S = JSON.parse(read('data/settings/settings.json')), words = JSON.stringify(S);
  [['signed out', null], ['signed in, nothing chosen', { personId: 'P1' }]].forEach(([what, u]) => { C.USER = u; const r = C.f();
    if (!r.length) out.push('Print and post is blank ' + what); else r.forEach(t => { if (t.w && words.indexOf('"' + t.w + '":') === -1) out.push('Print and post says "' + t.w + '", a word the settings do not hold'); }); });
  return out;
}
module.exports = { run, fail: 'Print and post is blank when first opened', pass: 'Print and post says what to do when first opened', breaks: [{ what: 'blank again', p: 'blank' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('print-first: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('print-first: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
