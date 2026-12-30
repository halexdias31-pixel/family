/* @family. — tools/checks/inside-whole.js INSIDE A CHOSEN WHOLE, ONLY ITS PARTS (live check, 30 Dec: 3.1 Chemical Measurements' full address, its set
   chosen and its question Any, stopped at a topic choice once its rows gained topics; Pages went red). On a guest's page, the address with a set
   chosen and its question named reaches that set's cards, with no choice but a part's or an attempt's left. Planted: the rule taken out.
   because: site.form */
'use strict';
const AT = '#type=Task&category=Answer&subject=Chemistry&madeBy=AQA&exam=GCSE&tier=Foundation&examYear=2024&month=June&set=%E2%88%97&paperSide=Question&question=%E2%88%97&outOf=%E2%88%97'; /* an AQA paper whose questions span several topics (the first case, a Physics & Maths Tutor set, is off the site: owner, 30 Dec) */
const PLANTS = { off: t => t.replace('if (inside && !step.under && !step.attempt) return;', '') };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[o.plant], ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do], #s-stuff article.card'), timeout: 90000 });
  try { await SB.settled(pg, { timeout: 40000 });
    return await pg.evaluate(() => { const S = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].map(b => b.dataset.f).filter(f => f && f !== 'question' && f !== 'outOf');
      const defs = new Map(stepOrder_().map(f => [f.detail, f])), wrong = [...new Set(S)].filter(f => { const d = defs.get(f); return d && !d.under && !d.attempt; });
      return { cards: document.querySelectorAll('#s-stuff article.card').length, wrong }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'off' }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  const out = [];
  if (!r.cards) out.push('a full address (set chosen, its question named) shows no cards');
  if (r.wrong.length) out.push('inside a chosen set, asked again: ' + r.wrong.join(', '));
  return out;
}
module.exports = { run, fail: 'a full address stops at a choice it has already passed', pass: 'inside a chosen whole only its parts are asked; a full address reaches its cards',
  breaks: [{ what: 'the rule taken out', p: 'off' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
