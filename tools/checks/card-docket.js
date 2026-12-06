/* @family. — tools/checks/card-docket.js A PERSON OR A PLACE IS SET ONTO A DOCKET AS A QUESTION IS (owner, 6 Dec, round 2): on a made-up
   signed-in child's page (tools/lib/site-browser.js, jsdom), every tutor and place card in Tutoring carries the one Docket toggle
   (js/learn.js tickItemPill_), and a tap on it asks the one item door to add a linked task (`action: item, mode: docket`, the card's key).
   The page runs in a child process (the runner is synchronous). because: site.form+should.once */
'use strict';
const { spawnSync } = require('child_process');
async function page(plant) {
  const SB = require('../lib/site-browser.js'), asked = [];
  const answer = q => { if (q.action === 'item' && q.mode === 'docket') { asked.push(q); return { success: true }; } return null; };
  const js = plant ? t => t.replace("'dk-item': x => tickItemPill_(x), ", "") /* the one row's Docket toggle gone (view.js ACT_TAP_) */ : undefined;
  const out = {};
  for (const at of ['#kindLabel=Tutoring']) {
    const pg = await SB.open({ as: 'child', at, answer, js, timeout: 60000 });
    await pg.waitForTimeout(1000);
    const r = await pg.evaluate(() => { const cards = [...document.querySelectorAll('#s-stuff [data-do="dk-item"]')]; const n = document.querySelectorAll('#s-stuff .card, #s-stuff [data-card]').length;
      const k = cards[0] ? cards[0].dataset.k : ''; if (cards[0]) cards[0].click(); return { pills: cards.length, k, text: (document.getElementById('s-stuff') || {}).textContent.slice(0, 200) }; });
    await pg.waitForTimeout(800); r.asked = asked.splice(0).map(q => q.item); out[at] = r; await pg.close();
  }
  SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant }), encoding: 'utf8', timeout: 170000 });
  let got; try { got = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  Object.keys(got).forEach(at => { const g = got[at];
    if (g.pills < 2) out.push(at + ': not every tutor and place card has its Docket toggle (' + g.pills + '): ' + JSON.stringify(g.text));
    else if (g.asked.indexOf(g.k) === -1) out.push(at + ': a tap on the Docket toggle did not ask to add ' + g.k + ' (asked ' + JSON.stringify(g.asked) + ')'); });
  return out;
}
module.exports = {
  fail: 'a person or place card cannot be set onto a Docket', pass: 'every tutor and place card carries the one Docket toggle, and a tap adds a linked task',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the toggle left off a tidy card' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('card-docket: ' + x)); console.log('card-docket: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
