/* @family. — tools/checks/same-split.js A STEP THAT ONLY RENAMES ONE ON THE PATH IS NEVER ASKED (feature audit, 26 Dec: Answer › Edexcel took
   ten "Any" taps to a question, key stage asked after exam, though GCSE is KS4 and A-Level KS5 in every paper). On the guest's page
   (tools/lib/site-browser.js) under Answer › Edexcel › Mathematics with Any exam, tapping Any at each step to the cards, key stage is never
   offered (js/view.js nextStepsNow_ sameSplit_). Planted: the rule taken out. because: should.now (fewest steps) */
'use strict';
const AT = '#type=Task&category=Answer&madeBy=Edexcel&subject=Mathematics&exam=%E2%88%97&country=United+Kingdom'; /* (the country chosen: no stage is asked before it, owner 27 Dec) */
const PLANTS = { off: t => t.replace('if (pathSplits_.some(p => sameSplit_(p, s))) ok.splice(i, 1);', '') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true, timeout: 120000, settle: 6000 });
  const asked = [];
  try { for (let i = 0; i < 5 && asked.indexOf('keyStage') === -1; i++) { await SB.settled(pg, { timeout: 30000 }).catch(() => {}); /* key stage, if asked, comes among the first (exam just passed): five taps are enough, the Country step first (owner, 27 Dec) */
      const f = await pg.evaluate(() => { const b = document.querySelector('#s-stuff [data-do="filter"][data-any]'); if (!b) return ''; const f = b.dataset.f; b.click(); tapsNow_(); return f; });
      if (!f) break; asked.push(f); }
    return { asked, exam: await pg.evaluate(() => STUFF.filters.some(c => c.detail === 'exam')) };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'off' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.exam || !g.asked.length) return ['the walk did not run from ' + AT + ' (' + JSON.stringify(g) + ')'];
  return g.asked.indexOf('keyStage') !== -1 ? ['key stage asked after exam, though each names the other (' + g.asked.join(' › ') + ')'] : [];
}
module.exports = { fail: 'a step that only renames one on the path is asked', pass: 'no step asks again what one on the path split',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the same-split rule taken out', p: 'off' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
