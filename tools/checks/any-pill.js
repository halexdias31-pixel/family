/* @family. — tools/checks/any-pill.js A CHOSEN DOES NOT MATTER IS A TAG ON THE PATH (owner, 14 Dec, reversing 13 Dec): a fresh load of an
   address holding a chosen Does not matter (`∗`) shows "Any <detail>" on the path at the top, one tag for each step the person chose so,
   never one for an unchosen step (no row of Any); under the path the next step's choices. Taking a tag off takes that tag alone (js/shell.js
   pathReduce_). Planted: the chosen Does not matter missing from the path; an Any tag for every step; taking off a tag takes off another. because: site.form */
'use strict';
const vm = require('vm');
const AT = '#type=Task&exam=GCSE&subject=%E2%88%97&_guest=1'; /* under Task › GCSE the subject is the next step (every info card has one since 13 Dec; tools/learn-paths.js) */
const PLANTS = {
  missing: t => t.replace("x.value === ANY_ ? (i < STUFF.base.length ? pill_(", "x.value === ANY_ ? (false ? pill_("),
  every: t => t.replace("x.value === ANY_ ? (i < STUFF.base.length ? pill_(", "true ? (i < STUFF.base.length ? pill_(") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff > p.chips:first-child'), timeout: 90000 });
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
  const base = [{ detail: 'type', value: 'Task' }, { detail: 'category', value: '∗' }, { detail: 'exam', value: '∗' }], r = box.r({ base, make: '' }, { t: 'remove', i: 1 });
  if (JSON.stringify(r.base.map(f => f.detail)) !== '["type","exam"]') out.push('taking a Does not matter pill off took ' + JSON.stringify(r.base) + ', not that pill alone');
  const ins = [{ plant: '' }, { plant: 'missing' }, { plant: 'every' }], g = require('../lib/site-browser.js').pages(__filename, ins)[{ missing: 1, every: 2 }[plant] || 0];
  if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  const anys = g.before.filter(t => /^Any /.test(t));
  if (anys.indexOf('Any subject') === -1) out.push('a fresh load of ' + AT + ' does not show the chosen Does not matter as "Any subject" on the path: ' + JSON.stringify(g.before));
  if (anys.length !== 1) out.push('the path shows ' + anys.length + ' Any tags, not one for the one step chosen so: ' + JSON.stringify(g.before));
  if (!g.next) out.push('a fresh load of ' + AT + ' offers no next step under the path');
  return out;
}
module.exports = {
  fail: 'a chosen Does not matter is missing from the path, or an unchosen one is drawn', pass: 'a chosen Does not matter is an Any tag on the path, only for chosen steps; the next step\'s choices below',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'a chosen Does not matter missing from the path', p: 'missing' }, { what: 'an Any tag for a step not answered Does not matter', p: 'every' }, { what: 'taking off a pill takes off another (moved from path-walk: the reducer, tested pure)', p: 'reducer' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('any-pill: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('any-pill: a planted break was not caught');
  console.log('any-pill: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
