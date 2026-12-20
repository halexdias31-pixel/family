/* @family. — tools/checks/general-step.js GENERAL FIRST (owner, 11 Dec: signed in, he stayed on Person, offered only a tutor-only detail, min
   hours, and was stuck): the step offered is the detail the most rows in view carry, in the next step (js/view.js nextStepsNow_, the one
   generality rule `gen`: most rows covered, then the fewest groups, the evenest, before the build order). Run, not read (15 Dec): on the guest's
   page (jsdom), six made-up tasks, the detail earlier in the build order (stepOrder_) on two of them and the later one on all six; the step offered
   is the later one, which covers more. Planted: the next step drops `gen` (the build order alone picks the earlier). because: should.now */
'use strict';
const PLANTS = { carry: t => t.replace('held(a[0]) - held(b[0]) || gen(a[0], b[0]) ||', 'held(a[0]) - held(b[0]) ||') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task', js: PLANTS[plant], now: SB.NOW, ready: () => !!document.querySelector('#s-stuff [data-do]'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const was = STUFF.filters; STUFF.filters = [{ detail: 'type', value: 'Task' }];
    try { const o = stepOrder_().map(f => f.detail), [early, late] = ['category', 'subject'].sort((a, b) => o.indexOf(a) - o.indexOf(b));
      const on = (d, v) => (d === 'category' ? { activity: { Pa: 'icon', Qb: 'chess', Ra: 'icon', Sb: 'chess' }[v] } : { [d]: v }); /* what a task is, said by its activity alone (owner, 21 Dec) */
      const t = [1, 2, 3, 4, 5, 6].map(i => Object.assign({ kind: 'task', id: 'GS' + i, title: 'T' + i }, on(late, i % 2 ? 'Pa' : 'Qb'), i < 3 ? on(early, i === 1 ? 'Ra' : 'Sb') : {}));
      const s = nextStepsNow_(t); return { early, late, got: s[0] && s[0][0] ? s[0][0].step.detail : null };
    } catch (e) { return { error: e.message }; } finally { STUFF.filters = was; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'carry'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function run(read, tracked, plant) {
  const g = got(plant && plant.p); if (!g || g.error) return ['the page did not open or nextStepsNow_ threw: ' + ((g && g.error) || '')];
  return g.got === g.late ? [] : ['the next step is not the detail the most rows carry: ' + g.late + ' on all six, ' + g.early + ' on two, offered ' + g.got + ' (js/view.js nextStepsNow_ `gen`)'];
}
module.exports = { run, fail: 'the next step is not the detail most rows carry', pass: 'the next step is the detail the most rows in view carry',
  breaks: [{ what: 'next step ignores coverage', p: 'carry' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = run(); f.forEach(x => console.error('general-step: ' + x)); console.log('general-step: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
