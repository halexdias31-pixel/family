/* @family. — tools/checks/collections.js A COLLECTION IS NEVER A CARD (owner, 6 Dec: Learn › 2022 › Maths › Edexcel › Higher drew three papers as
   task cards): on a made-up child's Learn (tools/lib/site-browser.js, jsdom), at a path where papers are offered, every value that holds
   other things (a paper: its questions name it) is a plain choice in the row, and no card in the screen is one; the cards drawn are things
   nothing else names as its parent. Planted: a paper drawn as a card again. because: site.form */
'use strict';
const { spawnSync } = require('child_process');
const PLANT = t => t.replace('const filterPill_ = (all, f, v) => pill_(', "const filterPill_ = (all, f, v) => f.field === 'paperId' ? itemCard_({ title: esc(String(v)), do: 'filter', data: { f: f.field, v } }) : pill_(");
/* THE OWNER'S PATH, NOT A RANDOM WALK (CI under load: a walk of fixed pauses ended before papers were offered): Learn › Answer › GCSE ›
   1st Class Maths › Question, year and tier open, where its worksheets are offered. Waits until nothing is still coming, up to 60 s. */
const AT = '#kindLabel=Learn&itemAct=Answer&exam=GCSE&examBoard=1st+Class+Maths&paperSide=Question&examYear=%E2%88%97&tier=%E2%88%97';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: AT, js: plant ? PLANT : undefined, ready: () => !!document.querySelector('#s-stuff'), timeout: 90000 });
  const out = { seen: false, cards: [] };
  for (let i = 0; i < 240; i++) { await pg.waitForTimeout(250);
    const r = await pg.evaluate(() => { if (Object.values(LEARN.slices).some(s => s && s.coming)) return null;
      const parents = new Set(stuffItemsBuild_().concat(learnRows_()).map(x => x.paper_id).filter(Boolean).map(String));
      const offered = [...document.querySelectorAll('#s-stuff [data-f="paperId"]')].filter(b => b.dataset.v !== ANY_);
      const cards = [...document.querySelectorAll('#s-stuff .card')].map(c => ({ f: c.dataset.f || '', v: c.dataset.v || '', t: c.textContent.trim().slice(0, 60) }));
      return { offered: offered.length, cards, parents: cards.filter(c => c.f === 'paperId' || parents.has(c.v)).length }; });
    if (r && (r.offered || r.parents)) { out.seen = true; out.cards = r.cards; out.bad = r.parents; break; } }
  await pg.close(); SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!(plant && plant.p) }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!g.seen) return ['GCSE › 1st Class Maths offered no papers to choose'];
  return g.bad ? [g.bad + ' collection(s) drawn as a card: ' + JSON.stringify(g.cards.slice(0, 3))] : [];
}
module.exports = {
  fail: 'a collection is drawn as a card', pass: 'papers are plain choices; only things with nothing under them are cards',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a paper drawn as a card', p: 1 }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('collections: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('collections: a planted break was not caught');
  console.log('collections: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
