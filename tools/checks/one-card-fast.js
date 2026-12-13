/* @family. — tools/checks/one-card-fast.js A LIST OF ONE CARD DRAWS AS FAST AS A LIST OF TWO (owner, 13 Dec: slowness is the top complaint;
   a list showing one card asked every item of its kind, thousands, which details are open, on every draw: a second a paint). On a made-up
   child's page (jsdom, tools/lib/site-browser.js) at Task › Shared with me, one card (the lesson task shared with her), one paint asks
   pathFacets_ (the one "what is open" reader) of at most the cards in view, not of their siblings. Counted, never timed. Planted: the
   card's siblings asked again. because: should.now */
'use strict';
const MAX_ = 2; /* the cards in view (one) and a margin for the Finder's own step over them */
const PLANTS = { sibs: t => t.replace('const vs = one ? [x] :', 'const vs = one ? view :') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: '#type=Task&whose=Shared%20with%20me', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff .card'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { paint(); TRIED_V_++; /* the answers changed: what is kept for the load is asked afresh */ const P = window.pathFacets_; let asked = 0; window.pathFacets_ = i => { asked = Math.max(asked, (i || []).length); return P(i); };
    paint(); window.pathFacets_ = P; return { asked, cards: document.querySelectorAll('#s-stuff .card').length }; });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'sibs'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.cards !== 1) return ['the list shows ' + g.cards + ' cards, not the one this check reads'];
  return g.asked > MAX_ ? ['a list of one card asked ' + g.asked + ' items what is open in one paint (at most ' + MAX_ + ')'] : [];
}
module.exports = { fail: 'a list of one card reads every sibling\'s details on every paint', pass: 'a list of one card asks only itself what is open',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'the one card\'s siblings asked again', p: 'sibs' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('one-card-fast: ' + x)); console.log('one-card-fast: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
