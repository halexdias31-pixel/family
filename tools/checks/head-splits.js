/* @family. — tools/checks/head-splits.js A HEADING SPLITS OR IS NOT DRAWN (owner, 12 Dec: one "No date" heading over his people): js/shell.js
   headFacet_ heads a list only where the cards in view hold two or more values of the heading detail. Planted: any one value heads. because: site.form */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let sh = read('js/shell.js'); if (plant && plant.p === 'one') sh = sh.replace('.slice(0, 1))).size > 1)', '.slice(0, 1))).size > 0)');
  const m = /const headFacet_ = [^\n]+/.exec(sh); if (!m) return ['js/shell.js has no headFacet_'];
  const H = { field: 'day', heading: {} }, ctx = { facetOrder_: () => [H], facetOwn_: (f, x) => (x.day ? [x.day] : []) };
  vm.runInNewContext(m[0] + '\nthis.f = headFacet_;', ctx);
  const out = [];
  if (ctx.f([{ day: 'No date' }, { day: 'No date' }])) out.push('one value over every card in view is drawn as a heading');
  if (!ctx.f([{ day: 'Today' }, { day: 'Later' }])) out.push('two values in view are not headed');
  return out;
}
module.exports = { run, fail: 'a heading that splits nothing is drawn', pass: 'a heading is drawn only where it splits the cards in view', breaks: [{ what: 'one value heads', p: 'one' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('head-splits: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('head-splits: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
