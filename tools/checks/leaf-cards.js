/* @family. — tools/checks/leaf-cards.js NO CARD BEFORE THE LEAF (owner, 13 Dec: "None of the actual tasks need to show until the branch is
   fully completed"): on a made-up page (tools/lib/site-browser.js, the made-up child with the fuller Docket, and a guest) at addresses where
   a step is still offered, no card is drawn under the row, the Sign in card too (owner, 15 Dec: no Sign in exception; reached through Person's steps, tools/lib/own-card.js SIGN_STEP); one's own card too waits for its
   branch (owner, 14 Dec: no own-card exception). Its breaks draw the step's records it cannot place at once again (as PR #2180's unplaced_
   did), and one's own card before its branch again. A rule of tools/ci.js. */
'use strict';
const AT = [['child', 'type=Task'], ['child', 'type=Person'], ['none', 'type=Person']]; /* the made-up child's own uncategorised tasks under Task's category step; Person's first step, with the child's own card among the people */
const PLANT = "const cardEarly_ = (x, f) => false;";
async function page(o) {
  process.env.SITE_DOCKET = 'full';
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: o.as, at: '#' + o.at, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000,
    js: o.plant ? t => t.replace(PLANT, o.plant === 'own' ? 'const cardEarly_ = (x, f) => ownCardOf_(x);' : o.plant === 'sign' ? 'const cardEarly_ = (x, f) => signTaskOf_(x);' : 'const cardEarly_ = (x, f) => !x.activity && !detailOwn_(f, x).length;') : undefined });
  await SB.settled(pg, { timeout: 60000 }).catch(() => {});
  const r = await pg.evaluate(() => ({ chips: document.querySelectorAll('#s-stuff > p.chips:not(:first-child) [data-do="filter"]').length,
    cards: (STUFF.sel || []).length, early: stuffTasksBuild_().filter(x => cardEarly_(x, detailDef_('type'))).length /* no record of any kind, the Sign in task among them, is let before its branch */ /* the records drawn as cards (path-walk reads the same) */ }));
  await pg.close(); return r;
}
function run(text, tracked, plant) {
  const SB = require('../lib/site-browser.js'), got = SB.pages(__filename, AT.map(([as, at]) => ({ as, at, plant: plant ? plant.leaf ? 'leaf' : plant.own ? 'own' : plant.sign ? 'sign' : '' : '' })));
  const out = [];
  got.forEach((g, i) => { const w = AT[i].join(' at #');
    if (g.error) out.push(w + ': the page did not open: ' + g.error);
    else if (g.early) out.push(w + ': ' + g.early + ' record(s) drawn before their branch, whatever step is offered');
    else if (g.chips && g.cards) out.push(w + ': ' + g.cards + ' card(s) drawn while a step still offers ' + g.chips + ' choice(s)'); });
  return out;
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }));
}
module.exports = { run, breaks: [{ what: 'a step\'s records drawn before the leaf', leaf: true }, { what: 'one\'s own card drawn before its branch', own: true }, { what: 'the Sign in card drawn at once', sign: true }],
  fail: 'cards are drawn while a step is still offered: draw only the choices until no step is left', pass: 'no card before the leaf (the Sign in card and one\'s own card wait too)' };
