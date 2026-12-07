/* @family. — tools/checks/list-heads.js A FACET THAT ORDERS A LIST HEADS IT (owner, 7 Dec, 3i: one general Finder rule; the Docket's ONE boundary,
   #1687): on a made-up child's page with the anonymised owner Docket (tools/fixtures/owner-docket.js), the Docket is the Finder over its rows
   (js/learn.js listRows_, the one adapter), drawn by the one card in their plan's order; the heading facet (kinds.json `heading`: dkDay) puts
   today's rows first, unheaded, then one heading ("Later") right before the first later row, and nowhere else; it is never a card pill and
   never a step. No Docket-only screen code is left (tickListPart_). Planted: the heading never drawn, the heading as a pill (a step it is
   kept from twice: kinds.json docket find.facets and view.js nextFacets, so no one plant shows it). because: site.form+word:time */
'use strict';
const PLANTS = {
  quiet: t => t.replace("return v && v !== w && quiet.indexOf(v) === -1 ? pill_('day',", "return false && v && v !== w && quiet.indexOf(v) === -1 ? pill_('day',"),
  /* as the bundle has them: no comments, no indents */
  pill: t => t.replace("open.has(f.field) && !f.heading &&", "open.has(f.field) &&")};
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/owner-docket.js'), cell = F.CELL();
  const answer = q => (q.action === 'docketImport' ? { success: true, todo: JSON.stringify(cell), pools: F.POOLS } : null);
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff article.card'), timeout: 90000 });
  await SB.settled(pg);
  const got = await pg.evaluate(() => {
    const later = sayRaw_({ w: 'dk-later' }), rows = listRows_(stuffItemsBuild_()).filter(x => x._t), F = facetDef_('dkDay'), byK = new Map(rows.map(x => [x._t, x]));
    const seq = [...document.querySelectorAll('#s-stuff > *, #s-stuff .day, #s-stuff article.card')].filter((e, i, a) => a.indexOf(e) === i)
      .map(e => (e.matches('article.card') ? { card: e.dataset.k || '', day: byK.has(e.dataset.k) ? (facetOwn_(F, byK.get(e.dataset.k))[0] || '') : '', pill: !!e.querySelector('[data-f="dkDay"]') }
        : /\bday\b/.test(e.className) ? { head: e.textContent.trim() } : null)).filter(Boolean);
    /* asked of the rule itself, not read off the screen (a card's pills drop a word another pill already says): the Finder's steps over the
       rows, and the facets a card may say (cardSplit_'s own filter over the open facets) */
    const step = nextFacets(rows).some(g => g.some(c => c.facet.field === 'dkDay'));
    const src = String(cardSplit_), pill = !/open\.has\(f\.field\) && !f\.heading/.test(src);
    return { later, seq, step, pill, listPart: typeof tickListPart_ === 'function' };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return got;
}
function faults(plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  const ins = [{ plant: '' }, { plant: 'quiet' }, { plant: 'pill' }], at = ins.findIndex(i => i.plant === (plant || ''));
  const g = require('../lib/site-browser.js').pages(__filename, ins)[at];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [], cards = g.seq.filter(s => 'card' in s), heads = g.seq.map((s, i) => [s, i]).filter(([s]) => 'head' in s);
  if (g.listPart) out.push('the Docket has screen code of its own (tickListPart_)');
  if (!cards.some(c => c.day === g.later)) out.push('no later row on the owner Docket, so the boundary was not tried');
  const firstLater = g.seq.findIndex(s => s.card != null && s.day === g.later), lastToday = g.seq.map(s => s.card != null && s.day !== g.later).lastIndexOf(true);
  if (lastToday > firstLater && firstLater !== -1) out.push('a today row comes after a later row');
  if (firstLater !== -1 && !(heads.length === 1 && heads[0][1] === firstLater - 1 && heads[0][0].head === g.later)) out.push('the one boundary is not one "' + g.later + '" heading right before the first later row: ' + JSON.stringify(heads.map(([s, i]) => [s.head, i])) + ' first later at ' + firstLater);
  if (cards.some(c => c.pill) || g.pill) out.push('a card may say its side of the boundary as a pill');
  if (g.step) out.push('the Finder offers the boundary as a step');
  return out;
}
module.exports = {
  fail: "a list's ordering facet is not its headings", pass: 'the Docket is the Finder over its rows: today unheaded, then one Later heading; never a pill, never a step',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the heading never drawn', p: 'quiet' }, { what: 'the heading as a card pill', p: 'pill' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('list-heads: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('list-heads: a planted break was not caught');
  console.log('list-heads: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
