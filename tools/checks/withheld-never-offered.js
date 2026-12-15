/* @family. — tools/checks/withheld-never-offered.js A WITHHELD QUESTION IS NEVER OFFERED (owner, 15 Dec: Edexcel 1MA1 June 2024 1H Q22a was offered
   in the Finder, then vanished once tapped, its words found unfit to show): a question data/question-status.json calls `broken` (each withheld
   one set so at the deploy, js/shared-lost.js lostIds_ over what the Ledger's words say, tools/machine-cards.js) is in no list the site's own page builds (js/learn.js
   learnRowsNow_), so no step, count or card offers it; its neighbours still are. On the guest's page (tools/lib/site-browser.js), every slice
   in hand. Planted: the status not read. because: word:shows (something false shown makes a person know less) */
'use strict';
const CASE = 'Q-1MA1-2406-1H-22a', NEXT = 'Q-1MA1-2406-1H-21';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function', timeout: 90000, settle: 0,
    js: plant ? t => t.replace("const gone = (i, r) => (LEARN.slices[i].status || {})[r.row_id] === 'broken';", 'const gone = (i, r) => false;') : undefined });
  try { return await (await pg.evaluate(async ids => { const wait = ms => new Promise(r => setTimeout(r, ms));
    learnLoad_(); while (!LEARN.index) await wait(100); LEARN.use = null; const n = LEARN.index.slices.length;
    for (let i = 0; i < n; i += 8) await Promise.all(Array.from({ length: Math.min(8, n - i) }, (_, j) => learnSlice_(i + j)));
    const i = Object.keys(LEARN.slices).find(k => (LEARN.slices[k].rows || []).some(r => r.row_id === ids[0])); if (i == null) return { none: true };
    LEARN.slices[i] = Object.assign({}, LEARN.slices[i], { status: Object.assign({}, LEARN.slices[i].status, { [ids[0]]: 'broken' }) }); /* as the deploy sets it */
    const rows = learnRows_().map(r => r.row_id); return { has: rows.indexOf(ids[0]) !== -1, next: rows.indexOf(ids[1]) !== -1 }; }, [CASE, NEXT])); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'blind' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.none) return [CASE + ' is not in the library'];
  /* the deploy's rule over made-up words: Q22a's words refer to a figure it does not hold, and no row of its question holds one */
  const L = require('../../js/shared-lost.js'), q = require('../../data/questions.json'), R = (Array.isArray(q) ? q : q.rows).filter((r, i, a) => r.paper_id === (a.find(x => x.row_id === CASE) || {}).paper_id);
  const has = Object.fromEntries(R.map(r => [r.row_id, 'html'])); has[CASE] = 'html ' + L.lostTokens_({ html: '<p>Work out the length AC in the diagram.</p>' }).join(' ');
  if (L.lostIds_(R, has).join() !== CASE) out.push('the deploy\'s rule does not find exactly ' + CASE + ' over made-up words: ' + L.lostIds_(R, has).join());
  const lent = Object.assign({}, has); R.filter(r => r.question === R.find(x => x.row_id === CASE).question && r.row_id !== CASE).slice(0, 1).forEach(r => { lent[r.row_id] = 'html diagram'; });
  if (L.lostIds_(R, lent).length) out.push(CASE + ' is found lost though a row of its question holds a figure');
  if (g.has) out.push(CASE + ' (withheld) is offered among the site\'s questions');
  if (!g.next) out.push(NEXT + ' (sound) is not offered: the rule hides too much');
  return out;
}
module.exports = { fail: 'a withheld question is offered', pass: 'a question set broken is in no step, count or card; its neighbours are',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the status not read', p: 'blind' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('withheld-never-offered: ' + x)); console.log('withheld-never-offered: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
