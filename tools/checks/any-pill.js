/* @family. — tools/checks/any-pill.js A DOES NOT MATTER IS NO PILL (owner, 13 Dec, superseding 7 Dec: "only the next Finder step's choices
   at the top, not a row of every Any"; his own list showed 19): a fresh load of an address holding a chosen Does not matter (`∗`) shows no
   "Any <facet>" pill on the path, only the real choices, and under them the next step's choices. Taking a pill off takes that pill alone
   (js/shell.js pathReduce_). Planted: an Any pill drawn again; taking off a pill takes off another (the reducer). because: site.form */
'use strict';
const vm = require('vm');
const AT = '#type=Task&exam=GCSE&subject=%E2%88%97&_guest=1'; /* under Task › GCSE the subject is the next step (every info card has one since 13 Dec; tools/learn-paths.js) */
const PLANT = t => t.replace("x.value === ANY_ ? ''", "x.value === ANY_ ? pill_('choice', { do: 'unfilter', data: { i }, on: true, text: 'Any ' + x.field })");
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: plant ? PLANT : undefined, ready: () => !!document.querySelector('#s-stuff > p.chips:first-child'), timeout: 90000 });
  await SB.settled(pg);
  const path = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff > p.chips:first-child [data-do="unfilter"]')].map(b => b.textContent.trim()));
  const before = await path(), next = await pg.evaluate(() => document.querySelectorAll('#s-stuff > p.chips:not(:first-child) [data-do="filter"]').length);
  await pg.close(); SB.closeAll && SB.closeAll();
  return { before, next };
}
function faults(read, plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  const out = [];
  /* the reducer, pure: taking the second of three pills off leaves the other two */
  const sh = plant === 'reducer' ? read('js/shell.js').replace('base.splice(i, 1);', 'base.splice(Math.max(0, i - 1), 1);') : read('js/shell.js'), src = (/^function pathReduce_\(st, act\) \{[\s\S]*?\n\}$/m.exec(sh) || [''])[0], box = { ANY_: '∗' };
  try { vm.runInNewContext(src + '\nthis.r = pathReduce_;', box); } catch (e) { return ['pathReduce_ does not load: ' + e.message]; }
  const base = [{ field: 'type', value: 'Task' }, { field: 'category', value: '∗' }, { field: 'exam', value: '∗' }], r = box.r({ base, make: '' }, { t: 'remove', i: 1 });
  if (JSON.stringify(r.base.map(f => f.field)) !== '["type","exam"]') out.push('taking a Does not matter pill off took ' + JSON.stringify(r.base) + ', not that pill alone');
  const ins = [{ plant: '' }, { plant: 'show' }], g = require('../lib/site-browser.js').pages(__filename, ins)[plant === 'show' ? 1 : 0];
  if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  if (g.before.some(t => /^Any /.test(t))) out.push('a fresh load of ' + AT + ' shows a Does not matter as a pill on the path: ' + JSON.stringify(g.before));
  if (!g.next) out.push('a fresh load of ' + AT + ' offers no next step under the path');
  return out;
}
module.exports = {
  fail: 'a Does not matter is drawn as a pill on the path', pass: 'no Any pill on the path: the real choices, then the next step\'s choices',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'an Any pill drawn again', p: 'show' }, { what: 'taking off a pill takes off another (moved from path-walk: the reducer, tested pure)', p: 'reducer' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('any-pill: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('any-pill: a planted break was not caught');
  console.log('any-pill: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
