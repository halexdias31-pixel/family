/* @family. — tools/checks/print-first.js PRINT AND POST WORKS WHEN FIRST OPENED (owner, 25 Dec: blank when opened signed out or with no papers
   chosen): js/learn.js printPills_ says what to do in each case (print-sign-in, print-pick), words in settings.json. Planted: blank again. */
'use strict';
function run(read, tracked, plant) {
  let L = read('js/learn.js'); const out = [];
  if (plant && plant.p === 'blank') L = L.replace("if (!USER) return [pill_('said', { text: { w: 'print-sign-in' } })];", 'if (!USER) return [];');
  if (!/if \(!USER\) return \[pill_\('said', \{ text: \{ w: 'print-sign-in' \} \}\)\];/.test(L)) out.push('js/learn.js printPills_: blank when signed out');
  if (!/if \(!papers\.length\) return \[pill_\('said', \{ text: \{ w: 'print-pick' \} \}\)\];/.test(L)) out.push('js/learn.js printPills_: blank with no papers chosen');
  const S = read('data/settings/settings.json'); ['print-sign-in', 'print-pick'].forEach(w => { if (S.indexOf('"' + w + '":') < 0) out.push('settings.json has no words for ' + w); });
  return out;
}
module.exports = { run, fail: 'Print and post is blank when first opened', pass: 'Print and post says what to do when first opened', breaks: [{ what: 'blank again', p: 'blank' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('print-first: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('print-first: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
