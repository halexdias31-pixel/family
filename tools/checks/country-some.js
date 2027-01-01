/* @family. — tools/checks/country-some.js A COUNTRY NARROWS EVEN WHERE ONE IS EVERY CARD'S (live walk, 26 Dec: Questions › Brazil offered nowhere).
   Under Maths › @family › KS3 live, every card has curriculum nodes, so every card is the UK's (its trees') and the country step had one value
   left, Brazil, and was dropped as no choice. On the guest's page at that path, only Maths KS3 cards with nodes kept (as live; all others stay, so above it no country is every card's): Brazil must be offered.
   AND NEVER UNDER A STAGE NOT ITS OWN (owner.json, 26 Dec: "key stage is a UK term, so it is never asked before the country"; decision 1 Jan):
   at Maths › @family › KS3, a stage already chosen, Brazil is not offered (choosing it dropped KS3 and the path stepped back: tap-still;
   js/shell.js stageKeeps_), and the United Kingdom, every card's, is still offered there (the country's own `first`).
   Planted: that one value passed by itself as one choice (js/shell.js rowReal_); a country offered whatever stage is chosen. because: should.true+persons */
'use strict';
const AT_STAGE = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&keyStage=KS3';
const PLANT = "+ (cs.some(c => c.aside) ? 1 : 0)"; /* js/shell.js rowReal_: where one row is passed by itself */
const ALL = 'const out = listRows_(stuffTasksBuild_().filter(x => kindOf_(x).label && !lostGlyphs_(x) && !unheard_(x)));';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT_STAGE, ready: () => window.PAYLOAD_IN === true, timeout: 120000, settle: 3000,
    js: t => { t = t.replace(ALL, ALL.replace('!lostGlyphs_(x) && !unheard_(x)', '!lostGlyphs_(x) && !unheard_(x) && (!!x.dfe || x.subject !== \'Maths\' || x.keyStage !== \'KS3\')'));
      if (plant === 'stage') return t.replace('&& stageKeeps_(step, v)', ''); return plant ? t.replace(PLANT, '').replace('"before":"set","first":true', '"before":"set"') : t; } /* (and the country's own `first`, kinds.json, which offers it even alone: owner, 27 Dec) */ });
  try { for (let k = 0; k < 60; k++) { await new Promise(r => setTimeout(r, 500)); if (await pg.evaluate(() => !!LEARN.index && !Object.values(LEARN.slices).some(s => s && s.coming) && !!document.querySelector('#s-stuff button[data-do="filter"]'))) break; }
    await SB.settled(pg, { timeout: 30000 });
    return await pg.evaluate(() => ({ shown: [...new Set([...document.querySelectorAll('#s-stuff button[data-do="filter"]')].map(b => b.dataset.f))], offered: [...document.querySelectorAll('#s-stuff button[data-do="filter"][data-f="country"]')].map(b => b.dataset.v), at: location.hash }));
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'all' }, { plant: 'stage' }])[plant === 'stage' ? 2 : plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.offered.indexOf('United Kingdom') === -1) out.push('the country every card holds is not offered (' + AT_STAGE + '; country offered: ' + JSON.stringify(g.offered) + ', steps shown: ' + JSON.stringify(g.shown) + ')');
  if (g.offered.indexOf('Brazil') !== -1) out.push('Brazil is offered under KS3, a stage not its own (' + AT_STAGE + ')');
  return out;
}
module.exports = { fail: 'a country is offered only where another is not every card\'s', pass: 'a country every card holds is still offered, and Brazil never under a UK stage',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'one value beside a held-by-all value is no choice', p: 'all' }, { what: 'a country offered under a stage not its own', p: 'stage' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
