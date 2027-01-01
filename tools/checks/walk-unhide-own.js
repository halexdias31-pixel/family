/* @family. — tools/checks/walk-unhide-own.js THE WALK DROPS ONLY ITS OWN HIDING (live, 1 Jan: STA KS2 2018 P3's empty shared starts, set
   broken by the deploy, were drawn again on the walk's pages, the paper failing on them): tools/paper-cards.js, showing again a paper the last
   walk hid, drops a row's status only where data/question-status.json gives the walk's reason (its paper failed the walk, or a question of it
   was withheld). Planted: every status of the paper dropped; the reasons widened to every cause. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let pc = R('tools/paper-cards.js');
  if (p === 'all') pc = pc.replace('un.has(x.paper_id) && (!own || own.has(x.row_id))', 'un.has(x.paper_id)');
  if (p === 'wide') pc = pc.replace(/const WALK_WHY = \/[^\n]*?\/, OWN/, 'const WALK_WHY = /./, OWN');
  if (!/un\.has\(x\.paper_id\) && \(!own \|\| own\.has\(x\.row_id\)\)\) delete j\.status\[x\.row_id\]/.test(pc)) out.push('the walk drops every status of a paper it shows again, so the deploy\'s other rules do not hold on its pages');
  const m = pc.match(/const WALK_WHY = (\/[^\n]*?\/), OWN/); let W = null; try { W = m && new Function('return ' + m[1])(); } catch (e) { W = null; }
  if (!W || !W.test('its paper failed the walk') || !W.test('its paper has a question withheld') || W.test('no words') || W.test('lost: ~flatkey')) out.push('the walk\'s own reasons are not exactly its own: ' + (m && m[1]));
  if (!/\/data\/question-status\.json'\)\)\.json\(\)\)\.why/.test(pc)) out.push('the walk does not read the deploy\'s reasons');
  return out;
}
module.exports = { run, fail: 'the walk unhides what the deploy withheld', pass: 'the walk drops only its own hiding; every other rule holds on its pages',
  breaks: [{ what: 'every status dropped', p: 'all' }, { what: 'every cause taken as the walk\'s', p: 'wide' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('walk-unhide-own: ' + x));
  console.log('walk-unhide-own: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
