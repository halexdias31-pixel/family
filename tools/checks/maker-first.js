/* @family. — tools/checks/maker-first.js A SUBJECT IS ASKED AFTER ITS MAKER (owner, 25 Dec: "subjects belong to whoever made them"; under
   @family the web's own roots, school subject names only under boards; the same name never twice within one maker). The schema's subject detail
   says `belongs: madeBy` (data/settings/settings.json), and js/view.js nextStepsNow_ holds a detail behind the one its values belong to while
   that one splits the cards. Before this, the order fell to the generality rule's counts (cover, then fewest groups): as makers and subjects were
   added deploy by deploy, Task › Answer's first step flipped between Made by and Subject. Run, not read (jsdom guest page): six made-up tasks,
   three makers and two subjects, so Subject has the fewer groups; and four where each subject has two makers, so the part rule would hold
   the maker behind the subject (that rule flipped it live as subjects were added); Made by is offered first both times. Planted: the hold
   dropped; the maker held behind its subjects again. because: should.once */
'use strict';
const PLANTS = { loose: t => t.replace(' || f.belongs === g.detail ||', ' ||'), part: t => t.replace('g !== f && g.belongs !== f.detail', 'g !== f') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task', js: PLANTS[plant], now: SB.NOW, ready: () => !!document.querySelector('#s-stuff [data-do]'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const was = STUFF.filters; STUFF.filters = [{ detail: 'type', value: 'Task' }];
    try { const sub = (TASK_KINDS.steps || []).find(f => f.detail === 'subject');
      const t = [0, 1, 2, 3, 4, 5].map(i => ({ kind: 'task', id: 'MF' + i, title: 'T' + i, activity: 'question', company: ['MFa', 'MFb', 'MFc'][i % 3], subject: ['MFx', 'MFy'][i % 2] }));
      /* and each subject made by two makers, not the same two: the part rule (a detail taking several values inside most values of a whole)
         would hold the maker behind the subject */
      const u = [['MFa', 'MFx'], ['MFb', 'MFx'], ['MFb', 'MFy'], ['MFc', 'MFy']].map(([c, sj], i) => ({ kind: 'task', id: 'MG' + i, title: 'U' + i, activity: 'question', company: c, subject: sj }));
      const s = nextStepsNow_(t), s2 = nextStepsNow_(u), d = x => (x[0] && x[0][0] ? x[0][0].step.detail : null); return { belongs: sub && sub.belongs, got: d(s), both: d(s2) };
    } catch (e) { return { error: e.message }; } finally { STUFF.filters = was; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'loose', 'part'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function run(read, tracked, plant) {
  const g = got(plant && plant.p); if (!g || g.error) return ['the page did not open or nextStepsNow_ threw: ' + ((g && g.error) || '')];
  const out = [];
  if (g.belongs !== 'madeBy') out.push('the subject step does not say whose its values are (schema subject `belongs`: ' + g.belongs + ')');
  if (g.got !== 'madeBy') out.push('three makers and two subjects offered ' + g.got + ' first, not Made by (js/view.js nextStepsNow_ `held`)');
  if (g.both !== 'madeBy') out.push('each subject made by two makers offered ' + g.both + ' first, not Made by: the maker was held behind its subjects (js/view.js nextStepsNow_ `held`)');
  return out;
}
module.exports = { run, fail: 'the Finder can ask a subject before its maker', pass: 'a subject is asked after its maker, whatever the counts',
  breaks: [{ what: 'the subject no longer held behind its maker', p: 'loose' }, { what: 'the maker held behind its subjects again', p: 'part' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = run(); f.forEach(x => console.error('maker-first: ' + x)); console.log('maker-first: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
