/* @family. — tools/checks/list-order.js NO HEADINGS (owner, 13 Dec; supersedes the Due now / Today / Later / No date headings): a list is one
   flat list: js/shell.js draws each card in view in the one order (learn.js listRows_: overdue and now first, then by time, the undated last)
   with no heading row before any card; the day facet orders, never heads. The order itself is proven on a page by docket-one-list.js and docket.js.
   Planted: a heading row drawn before a card; a heading maker back. because: site.form+word:time */
'use strict';
function run(read, tracked, plant) {
  let sh = read('js/shell.js'); const p = plant && plant.p;
  if (p === 'row') sh = sh.replace('shown.map((x, i) => card_(x,', "shown.map((x, i) => pill_('day', { text: 'Later' }) + card_(x,");
  if (p === 'maker') sh += "\nconst headBefore_ = (xs, i) => '';";
  const out = [];
  if (!/shown\.map\(\(x, i\) => card_\(x,/.test(sh)) out.push('js/shell.js draws something before each card in the list (a heading row)');
  if (/\bhead(Before|Facet)_\b/.test(sh)) out.push('js/shell.js still has a heading maker (headBefore_ / headFacet_)');
  return out;
}
module.exports = { run, fail: 'a list draws a heading row', pass: 'every list is one flat list in the one order, no heading row', breaks: [{ what: 'a heading row before a card', p: 'row' }, { what: 'a heading maker back', p: 'maker' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('list-order: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('list-order: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
