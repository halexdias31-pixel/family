/* @family. — tools/checks/collections.js A COLLECTION IS NEVER A CARD (owner, 6 Dec: Learn › 2022 › Maths › Edexcel › Higher drew three papers as
   task cards): on a made-up child's Learn (tools/lib/site-browser.js, jsdom), down the path until papers are offered, every value that holds
   other things (a paper: its questions name it) is a plain choice in the row, and no card in the screen is one; the cards drawn are things
   nothing else names as its parent. Planted: a paper drawn as a card again. because: site.form */
'use strict';
const { spawnSync } = require('child_process');
const PLANT = t => t.replace('const filterPill_ = (all, f, v) => pill_(', "const filterPill_ = (all, f, v) => f.field === 'paperId' ? itemCard_({ title: esc(String(v)), do: 'filter', data: { f: f.field, v } }) : pill_(");
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', js: plant ? PLANT : undefined, ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000 });
  const out = { seen: false, cards: [] };
  const pick = t => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
  await pick('Learn'); await require('../lib/site-browser.js').settled(pg);
  /* A WALK WITH BACKTRACKING (7 Dec: the first chip at each step sometimes led to a branch with no paper, so main went red on chip order alone):
     depth first, preferred words first, a dead end (no chip left, no paper) stepped back from by its last path chip; 40 taps at most. */
  const snap = () => pg.evaluate(() => (document.getElementById('s-stuff') || {}).innerHTML || '');
  const settle = async was => { await pg.waitForFunction(w => ((document.getElementById('s-stuff') || {}).innerHTML || '') !== w, was, { timeout: 8000, polling: 100 }).catch(() => {}); await pg.waitForTimeout(200); };
  const tried = {};
  const here = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="unfilter"]')].map(b => b.textContent.trim()).join('/'));
  for (let i = 0; i < 40; i++) {
    const r = await pg.evaluate(() => { const parents = new Set(stuffItemsBuild_().map(x => x.paper_id).filter(Boolean).map(String));
      const offered = [...document.querySelectorAll('#s-stuff [data-f="paperId"]')].filter(b => b.dataset.v !== ANY_);
      const cards = [...document.querySelectorAll('#s-stuff .card')].map(c => ({ f: c.dataset.f || '', v: c.dataset.v || '', t: c.textContent.trim().slice(0, 60) }));
      return { offered: offered.length, cards, parents: cards.filter(c => c.f === 'paperId' || parents.has(c.v)).length }; });
    const at = await here(); out.trail = (out.trail || []).concat(at);
    if (r.offered) { out.seen = true; out.cards = r.cards; out.bad = r.parents; break; }
    const was = await snap(), seen = tried[at] = tried[at] || [];
    const went = await pg.evaluate(seen => { const b = [...document.querySelectorAll('#s-stuff > p.chips:not(:first-child) [data-do="filter"]')].filter(b => !b.dataset.any && seen.indexOf(b.textContent.trim()) < 0);
      const b2 = ['Answer', 'Maths', 'Question'].map(t => b.find(x => x.textContent.trim() === t)).find(Boolean) || b[0];
      if (b2) { b2.click(); return b2.textContent.trim(); }
      const back = [...document.querySelectorAll('#s-stuff [data-do="unfilter"]')]; if (back.length > 1) { back[back.length - 2].click(); return '<back>'; } return ''; }, seen);
    if (!went) break;
    if (went !== '<back>') seen.push(went);
    await settle(was);
  }
  await pg.close(); SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  /* each page beside the others (tools/lib/site-browser.js pages): the run and every break, opened once, two at a time */
  const ins = [{ plant: false }].concat(module.exports.breaks.map(b => (b => ({ plant: !!(b && b.p) }))(b))), want = JSON.stringify((b => ({ plant: !!(b && b.p) }))(plant)), at = ins.findIndex(i => JSON.stringify(i) === want);
  const got = require('../lib/site-browser.js').pages(__filename, ins)[at], r = got && got.error ? { stdout: '', stderr: got.error } : { stdout: JSON.stringify(got) };
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!g.seen) return ['no path offered papers to choose; the walk: ' + JSON.stringify(g.trail || []).slice(0, 600)];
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
