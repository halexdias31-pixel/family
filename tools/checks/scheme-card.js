/* @family. — tools/checks/scheme-card.js A MARK SCHEME OPENS (owner, 13 Dec, live: Maths › @family › Mark scheme › KS1 › a worksheet › 1
   drew no card and dropped the 1): a generated set's mark-scheme item asks its words under its question's own row (js/learn.js learnWords_,
   `same_as`), so once its number is chosen its card is drawn. On a made-up page (tools/lib/site-browser.js) the guest opens that address
   with a question chosen and a card must be drawn, on the Question side and the Mark scheme side alike. Its break asks the words under the
   mark scheme's own id again. A rule of tools/ci.js. */
'use strict';
const BASE = '#type=Task&category=Questions&subject=Maths&madeBy=%40family&keyStage=KS1&paperId=A+two-digit+number+and+ones&question=1&paperSide=';
const SIDES = ['Question', 'Mark+scheme'];
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: BASE + o.side, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000,
    js: o.plant ? t => t.replace('.push([t, x.same_as || x.row_id])', '.push([t, x.row_id])') : undefined });
  await SB.settled(pg, { timeout: 60000 }).catch(() => {});
  const r = await pg.evaluate(() => ({ cards: document.querySelectorAll('#s-stuff .card').length, chosen: STUFF.filters.some(f => f.detail === 'question') }));
  await pg.close(); return r;
}
function run(text, tracked, plant) {
  const SB = require('../lib/site-browser.js'), got = SB.pages(__filename, SIDES.map(side => ({ side, plant: !!(plant && plant.scheme) }))), out = [];
  got.forEach((g, i) => { const w = SIDES[i].replace('+', ' ') + ' side';
    if (g.error) out.push(w + ': the page did not open: ' + g.error);
    else if (!g.chosen || !g.cards) out.push(w + ': question 1 of the worksheet ' + (g.chosen ? 'drew no card' : 'was dropped from the path')); });
  return out;
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }));
}
module.exports = { run, breaks: [{ what: 'a mark scheme asking its words under its own id', scheme: true }],
  fail: 'a chosen question draws no card on one side: a mark scheme asks its words under its question', pass: 'a worksheet question opens on the Question and Mark scheme sides' };
