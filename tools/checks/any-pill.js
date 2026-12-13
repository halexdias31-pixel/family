/* @family. — tools/checks/any-pill.js A DOES NOT MATTER IS A PILL ON THE PATH (owner, 7 Dec: "so I can tap it to change my mind"): a fresh load of
   an address holding a chosen Does not matter (`∗`) shows it on the path as "Any <facet>", said from the facet's own label (js/shell.js
   anySay_, never typed per facet); tapped, it is gone from the path and the address, and that step is offered again. Taking a pill off takes
   that pill alone (js/shell.js pathReduce_). Planted: the pill hidden again; taking off a pill takes off another (the reducer). because: site.form */
'use strict';
const vm = require('vm');
const AT = '#type=Task&exam=GCSE&subject=%E2%88%97&_guest=1'; /* under Task › GCSE the subject is the next step (every info card has one since 13 Dec; tools/learn-paths.js) */
const PLANT = t => t.replace('x.value === ANY_ ? (i < STUFF.base.length ?', 'x.value === ANY_ ? (false ?');
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: plant ? PLANT : undefined, ready: () => !!document.querySelector('#s-stuff > p.chips:first-child'), timeout: 90000 });
  await SB.settled(pg);
  const path = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff > p.chips:first-child [data-do="unfilter"]')].map(b => b.textContent.trim()));
  const before = await path(), want = await pg.evaluate(() => sayRaw_({ w: 'any-facet', vars: { facet: anySay_('subject').toLowerCase() } }));
  const tapped = await pg.evaluate(w => { const b = [...document.querySelectorAll('#s-stuff [data-do="unfilter"]')].find(x => x.textContent.trim() === w); if (b) b.click(); return !!b; }, want);
  await SB.settled(pg);
  const after = { path: await path(), hash: await pg.evaluate(() => location.hash), row: await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="subject"]')].length) };
  await pg.close(); SB.closeAll && SB.closeAll();
  return { before, want, tapped, after };
}
function faults(read, plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  const out = [];
  /* the reducer, pure: taking the second of three pills off leaves the other two */
  const sh = plant === 'reducer' ? read('js/shell.js').replace('base.splice(i, 1);', 'base.splice(Math.max(0, i - 1), 1);') : read('js/shell.js'), src = (/^function pathReduce_\(st, act\) \{[\s\S]*?\n\}$/m.exec(sh) || [''])[0], box = { ANY_: '∗' };
  try { vm.runInNewContext(src + '\nthis.r = pathReduce_;', box); } catch (e) { return ['pathReduce_ does not load: ' + e.message]; }
  const base = [{ field: 'type', value: 'Task' }, { field: 'category', value: '∗' }, { field: 'exam', value: '∗' }], r = box.r({ base, make: '' }, { t: 'remove', i: 1 });
  if (JSON.stringify(r.base.map(f => f.field)) !== '["type","exam"]') out.push('taking a Does not matter pill off took ' + JSON.stringify(r.base) + ', not that pill alone');
  const ins = [{ plant: '' }, { plant: 'hide' }], g = require('../lib/site-browser.js').pages(__filename, ins)[plant === 'hide' ? 1 : 0];
  if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  if (!/^Any \S/.test(g.want)) out.push('the pill is not said "Any <facet>": ' + JSON.stringify(g.want));
  if (g.before.indexOf(g.want) === -1) out.push('a fresh load of ' + AT + ' has no "' + g.want + '" pill on the path: ' + JSON.stringify(g.before));
  else if (!g.tapped || g.after.path.indexOf(g.want) !== -1 || /subject=/.test(g.after.hash) || !g.after.row) out.push('tapping "' + g.want + '" did not open that step again: ' + JSON.stringify(g.after));
  return out;
}
module.exports = {
  fail: 'a Does not matter is not a pill to change', pass: 'a chosen Does not matter is an "Any <facet>" pill on the path; tapped, its step opens again; the address keeps it',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'the pill hidden', p: 'hide' }, { what: 'taking off a pill takes off another (moved from path-walk: the reducer, tested pure)', p: 'reducer' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('any-pill: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('any-pill: a planted break was not caught');
  console.log('any-pill: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
