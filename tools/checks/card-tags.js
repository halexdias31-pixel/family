/* @family. — tools/checks/card-tags.js A CARD'S TAGS ARE DERIVED FROM THE PATH (owner, 6 Dec): on a made-up child's Learn (tools/lib/site-browser.js,
   jsdom; made-up question words), down to a paper's questions, then with each chosen facet in turn set to "Does not matter": every card's tags
   are exactly the facets the path left open (each the card's own value), then its place (Q1) and marks; nothing the path fixed is said again,
   no fact twice on a card (slot, tags), and no number in the slot. Planted: the slot's number back beside its tag, and a fixed facet said on
   the card. because: should.once+site.form */
'use strict';
const { spawnSync } = require('child_process');
const PLANTS = {
  slot: t => t.replace("const slot = o.code || o.slot || '';", "const slot = o.code || o.slot || ((o.tags || []).find(t => /^Q\\d/.test(t)) || '').slice(1);"),
  fixed: t => t.replace("filter(f => STUFF.filters.some(c => c.field === f.field && c.value === ANY_))", "filter(f => STUFF.filters.some(c => c.field === f.field))"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000 });
  const pick = t => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
  await pick('Learn'); await pg.waitForTimeout(800);
  const words = () => pg.evaluate(() => { learnRows_().forEach(x => { const w = learnWire_(x); if (w) LEARN.words[w] = { html: '<p>Made-up question words</p>', answer: 'A' }; }); LEARN.flying.clear(); paint(); });
  for (let i = 0; i < 12 && (await words(), !(await pg.evaluate(() => !!document.querySelector('#s-stuff textarea.ans-box')))); i++) {
    await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].filter(b => !/·/.test(b.textContent) && !b.dataset.any); const ix = LEARN.index || {}, sliced = x => (ix.at || {})[x.paper_id] != null && !(ix.gen || {})[x.paper_id];
      const leads = btn => kept_(learnRows_()).some(x => sliced(x) && facetOwn_(facetDef_(btn.dataset.f), x).some(w => spellKey_(w) === spellKey_(btn.dataset.v)));
      const b2 = ['Answer', 'Maths'].map(t => b.find(x => x.textContent.trim() === t)).find(Boolean) || b.find(leads) || b[0]; if (b2) b2.click(); });
    await pg.waitForTimeout(800); await words(); await pg.waitForTimeout(300); }
  /* each state: the path as chosen, then each chosen facet alone set to Does not matter. */
  const read = () => pg.evaluate(() => { const open = STUFF.filters.filter(f => f.value === ANY_).map(f => f.field), fixed = STUFF.filters.filter(f => f.value !== ANY_);
    const all = stuffItemsBuild_(), cards = [...document.querySelectorAll('#s-stuff .card')].filter(c => c.querySelector('textarea.ans-box'));
    return cards.slice(0, 6).map(c => { const k = (c.querySelector('textarea.ans-box') || {}).dataset.k || '', x = learnRows_().find(r => 'q:' + r.row_id === k || learnKeyOf_(r) === k);
      const want = x ? facetOrder_().filter(f => open.indexOf(f.field) !== -1).map(f => { const v = facetOwn_(f, x)[0]; return v == null || v === '' ? '' : chipName_(all, f, v); }).filter(Boolean) : null;
      return { k, slot: ((c.querySelector('.slot') || {}).textContent || '').trim(), tags: [...c.querySelectorAll('.item > .pill')].map(p => p.textContent.trim()), want,
        fixed: fixed.map(f => chipName_(all, facetDef_(f.field), f.value)) }; }); });
  const states = [{ at: 'as chosen', cards: await read() }];
  const fields = await pg.evaluate(() => STUFF.filters.filter(f => f.value !== ANY_ && !/^kind/.test(f.field)).map(f => [f.field, f.value]));
  for (const [f, v] of fields.slice(-3)) {
    await pg.evaluate(f => { const c = STUFF.filters.find(c => c.field === f); if (c) c.value = ANY_; paint(); }, f); await pg.waitForTimeout(500); await words(); await pg.waitForTimeout(300);
    states.push({ at: f + ' left open', cards: await read() });
    await pg.evaluate(([f, v]) => { const c = STUFF.filters.find(c => c.field === f); if (c) c.value = v; paint(); }, [f, v]); await pg.waitForTimeout(300); }
  await pg.close(); SB.closeAll && SB.closeAll();
  return states;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.p }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (!g[0].cards.length) return ['no question card was drawn'];
  if (g.length < 2) out.push('no chosen facet to leave open');
  g.forEach(s => s.cards.forEach(c => { const facts = c.tags.concat(c.slot ? [c.slot] : []), norm = facts.map(t => t.replace(/^Q(?=\d)/, ''));
    if (c.slot) out.push(s.at + ': ' + c.k + ' has "' + c.slot + '" in its slot beside its tags');
    if (new Set(norm).size !== norm.length) out.push(s.at + ': ' + c.k + ' says a fact twice: ' + JSON.stringify(facts));
    c.fixed.forEach(v => { if (c.tags.some(t => t.toLowerCase() === String(v).toLowerCase())) out.push(s.at + ': ' + c.k + ' says again what the path fixed: ' + v); });
    if (c.want && JSON.stringify(c.tags.slice(0, c.want.length)).toLowerCase() !== JSON.stringify(c.want).toLowerCase()) out.push(s.at + ': ' + c.k + ' tags ' + JSON.stringify(c.tags) + ', not the open facets ' + JSON.stringify(c.want));
    if (!c.tags.some(t => /^Q\d/.test(t))) out.push(s.at + ': ' + c.k + ' has no place tag (Q1)'); }));
  return [...new Set(out)].slice(0, 12);
}
module.exports = {
  fail: "a card's tags are not the facets its path left open, each once", pass: "every question card's tags are the facets its path left open, then its place and marks, each once",
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the number in the slot beside its tag', p: 'slot' }, { what: 'a fixed facet said on the card', p: 'fixed' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('card-tags: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('card-tags: a planted break was not caught');
  console.log('card-tags: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
