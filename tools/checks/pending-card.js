/* @family. — tools/checks/pending-card.js A ROW WHOSE WORDS HAVE NOT REACHED THE LEDGER STAYS A CARD (live, 23 Dec: Astronomy › Space Physics
   offered the textbook's chapters, the Ledger answered no words, they were withheld and the path stepped back): on a guest's page, at a
   textbook topic whose chapters are lib_pending (their words newer than this clone, answered with none by the stand-in as the Ledger did),
   the topic stays on the path and its chapters are drawn. Planted: such a row withheld like a question without its words. because: should.now */
'use strict';
const AT = '#type=Task&category=Info+cards&subject=Biology&book=GCSE+Biology,+point+by+point&topic=Cell+Biology';
const BOOK = 'TB-AQA-8461'; /* GCSE Biology, point by point */
const PLANTS = { withheld: t => t.replace("if (/^true$/i.test(String(x.lib_pending || '')) && !learnAsk_(x)) return false;", '') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[plant], answer: q => q.action === 'task' && q.door === 'get' ? { success: true, tasks: {} } : null /* the Ledger answers no words, as live did */, ready: () => !!document.querySelector('#s-stuff > p.chips:first-child'), timeout: 120000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => ({ path: STUFF.filters.map(c => c.detail + '=' + c.value), cards: document.querySelectorAll('#s-stuff .card').length }));
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'withheld'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.path.indexOf('topic=Cell Biology') === -1) out.push('the topic fell off the path (' + g.path.join(' › ') + ')');
  if (!g.cards) out.push('no chapter drawn at the topic');
  /* EVERY PENDING ROW DRAWN, not the topic alone (a chapter with words held the topic on the path while the pending ones were withheld) */
  const tb = require('../../data/textbooks.json'), pend = (tb.rows || tb).filter(x => x.book_id === BOOK && /(^|,\s*)Cell Biology(\s*,|$)/.test(x.topics || '') && /^true$/i.test(String(x.lib_pending || '').trim())).length;
  if (g.cards < pend) out.push(g.cards + ' cards drawn at the topic, which holds ' + pend + ' pending rows');
  return out;
}
module.exports = { fail: 'a row whose words have not reached the Ledger is withheld', pass: 'a row whose words are still on their way stays a card, and its topic on the path', run: (r, t, p) => faults(p && p.p), breaks: [{ what: 'a pending row withheld like a question without its words', p: 'withheld' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('pending-card: ' + x)); console.log('pending-card: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
