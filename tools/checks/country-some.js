/* @family. — tools/checks/country-some.js A COUNTRY NARROWS EVEN WHERE ONE IS EVERY CARD'S (live walk, 26 Dec: Questions › Brazil offered nowhere).
   Under Maths › @family › KS3 live, every card has curriculum nodes, so every card is the UK's (its trees') and the country step had one value
   left, Brazil, and was dropped as no choice. On the guest's page at that path, only Maths KS3 cards with nodes kept (as live; all others stay, so above it no country is every card's): Brazil must be offered.
   Planted: that one value passed by itself as one choice (js/shell.js rowReal_). because: should.true+persons */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&keyStage=KS3';
const PLANT = "+ (cs.some(c => c.aside) ? 1 : 0)"; /* js/shell.js rowReal_: where one row is passed by itself */
const ALL = 'const out = listRows_(stuffTasksBuild_().filter(x => kindOf_(x).label && !lostGlyphs_(x) && !unheard_(x)));';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => window.PAYLOAD_IN === true, timeout: 120000, settle: 3000,
    js: t => { t = t.replace(ALL, ALL.replace('!lostGlyphs_(x) && !unheard_(x)', '!lostGlyphs_(x) && !unheard_(x) && (!!x.dfe || x.subject !== \'Maths\' || x.keyStage !== \'KS3\')'));
      return plant ? t.replace(PLANT, '').replace('"before":"set","first":true', '"before":"set"') : t; } /* (and the country's own `first`, kinds.json, which offers it even alone: owner, 27 Dec) */ });
  try { for (let k = 0; k < 60; k++) { await new Promise(r => setTimeout(r, 500)); if (await pg.evaluate(() => !!LEARN.index && !Object.values(LEARN.slices).some(s => s && s.coming) && !!document.querySelector('#s-stuff button[data-do="filter"]'))) break; }
    await SB.settled(pg, { timeout: 30000 });
    return await pg.evaluate(() => ({ shown: [...new Set([...document.querySelectorAll('#s-stuff button[data-do="filter"]')].map(b => b.dataset.f))], offered: [...document.querySelectorAll('#s-stuff button[data-do="filter"][data-f="country"]')].map(b => b.dataset.v), at: location.hash }));
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'all' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  return g.offered.indexOf('Brazil') === -1 ? ['Brazil is not offered where every card is the UK\'s (' + g.at + '; country offered: ' + JSON.stringify(g.offered) + ', steps shown: ' + JSON.stringify(g.shown) + ')'] : [];
}
module.exports = { fail: 'a country is offered only where another is not every card\'s', pass: 'Brazil is offered wherever its cards are, even where every card is the UK\'s',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'one value beside a held-by-all value is no choice', p: 'all' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
