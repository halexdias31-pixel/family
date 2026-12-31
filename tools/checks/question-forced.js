/* @family. — tools/checks/question-forced.js A QUESTION NUMBER OFFERED IS A QUESTION NUMBER TAPPED (live sweep, 26 Dec: AQA › KS4 › Any subject ›
   Foundation, its slices forced, offered question 11; tapped, the address was over the limit unforced, no question was a row, the door stepped
   back and the tap was dead, a fresh load the same). On a guest's page at that address: its question numbers offered, one tapped, the address
   holds it and the next step is offered. js/learn.js learnSlicesAt_. Planted: the question rule gone. because: should.now+site.form */
'use strict';
const AT = '#type=Task&category=Answer&exam=GCSE&madeBy=AQA&keyStage=KS4&subject=%E2%88%97&tier=Foundation&examYear=2019&month=June&paperSide=Question';
const PLANTS = { off: t => t.replace('const qChosen = STUFF.filters.some(', 'const qChosen = false && STUFF.filters.some(') };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, js: PLANTS[o.plant], ready: () => typeof LEARN === 'object' && !!LEARN.index && !!LEARN.index.slices, timeout: 90000 });
  try {
    for (let i = 0; i < 60 && !(await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="filter"]')].some(e => e.dataset.f === 'question' && /^\d+$/.test(e.textContent.trim())))); i++) await pg.waitForTimeout(500);
    const n = await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(e => e.dataset.f === 'question' && /^\d+$/.test(e.textContent.trim())); if (!b) return null; const t = b.textContent.trim(); b.click(); return t; });
    if (!n) return { error: 'no question number offered at ' + AT };
    let held = false;
    for (let i = 0; i < 40 && !held; i++) { await pg.waitForTimeout(250); held = await pg.evaluate(n => STUFF.filters.some(f => f.detail === 'question' && f.value === n) && ![...document.querySelectorAll('#s-stuff [data-do="filter"]')].some(e => e.dataset.f === 'question'), n); }
    return { n, held };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'off' }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  return r.held ? [] : ['question ' + r.n + ' offered and tapped was not held: the address stepped back (js/learn.js learnSlicesAt_)'];
}
module.exports = { run, fail: 'a question number offered from forced slices is dead once tapped', pass: 'a question number offered and tapped is held, its next step offered',
  breaks: [{ what: 'the question rule gone', p: 'off' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
