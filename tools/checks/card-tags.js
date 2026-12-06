/* @family. — tools/checks/card-tags.js A CARD'S PILLS ARE THE FACETS THE PATH LEFT OPEN (owner, 6 Dec): on a made-up child's Learn
   (tools/lib/site-browser.js, jsdom; made-up question words), down to a paper's questions, then with each chosen facet in turn set to "Does not
   matter": no card has a left slot; every card's pill row is the facets the path left open (each the card's own value, Q1 its place), each
   once, nothing the path fixed; a tap on a card's pill gives the same address as choosing that value in the Finder; and a task on the Docket
   is drawn by the same card. Planted: a left slot back, a fixed facet said on the card, a card pill that goes somewhere else. because: should.once+site.form */
'use strict';
const { spawnSync } = require('child_process');
const PLANTS = {
  slot: t => t.replace("pill_('body', { join: ''", "pill_('said', { attrs: { class: 'slot' }, text: 'Q' }), pill_('body', { join: ''"),
  fixed: t => t.replace("const fixed = new Set(STUFF.filters.filter(c => c.value !== ANY_).map(c => c.field));", "const fixed = new Set();"),
  away: t => t.replace("return pill_('choice', { do: 'filter', data: { f: f.field, v }, html: esc(say) });", "return pill_('choice', { do: 'filter', data: { f: f.field, v: v + '-x' }, html: esc(say) });"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000 });
  const pick = t => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
  await pick('Learn'); await pg.waitForTimeout(800);
  const words = () => pg.evaluate(() => { learnRows_().forEach(x => { const w = learnWire_(x); if (w) LEARN.words[w] = { html: '<p>Made-up question words</p>', answer: 'A' }; }); LEARN.flying.clear(); paint(); });
  for (let i = 0; i < 12 && (await words(), !(await pg.evaluate(() => !!document.querySelector('#s-stuff textarea.ans-box')))); i++) {
    await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].filter(b => !b.closest('.card .item') && !/·/.test(b.textContent) && !b.dataset.any); const ix = LEARN.index || {}, sliced = x => (ix.at || {})[x.paper_id] != null && !(ix.gen || {})[x.paper_id];
      const leads = btn => kept_(learnRows_()).some(x => sliced(x) && facetOwn_(facetDef_(btn.dataset.f), x).some(w => spellKey_(w) === spellKey_(btn.dataset.v)));
      const b2 = ['Answer', 'Maths'].map(t => b.find(x => x.textContent.trim() === t)).find(Boolean) || b.find(leads) || b[0]; if (b2) b2.click(); });
    await pg.waitForTimeout(800); await words(); await pg.waitForTimeout(300); }
  const read = () => pg.evaluate(() => { const fixed = STUFF.filters.filter(f => f.value !== ANY_);
    const all = stuffItemsBuild_(), byK = new Map(all.map(r => ['q:' + r.row_id, r])), cards = [...document.querySelectorAll('#s-stuff .card')].filter(c => c.querySelector('textarea.ans-box'));
    return cards.slice(0, 6).map(c => { const k = (c.querySelector('textarea.ans-box') || {}).dataset.k || '', row = c.querySelector('.item');
      const pills = row ? [...row.children].map(p => ({ t: p.textContent.trim(), f: p.dataset.f || '', v: p.dataset.v || '' })) : [];
      const rows = cards.map(d => byK.get((d.querySelector('textarea.ans-box') || {}).dataset.k)).filter(Boolean);
      const varied = {}; STUFF.filters.filter(f => f.value === ANY_).forEach(f => { varied[f.field] = new Set(rows.map(r => facetOwn_(facetDef_(f.field), r)[0])).size > 1; });
      return { k, slot: !!c.querySelector('.slot'), pills, varied, fixed: fixed.map(f => [f.field, f.value, chipName_(all, facetDef_(f.field), f.value)]) }; }); });
  const states = [{ at: 'as chosen', cards: await read() }];
  /* A CARD PILL'S TAP = THE FINDER'S CHOICE: the address after tapping the first card's first facet pill, and after choosing that value as the Finder does. */
  const tap = {}; const h0 = await pg.evaluate(() => location.hash);
  const fv = await pg.evaluate(() => { const b = document.querySelector('#s-stuff .card .item [data-do="filter"][data-f="qNumber"]'); if (!b) return null; const k = (b.closest('.card').querySelector('textarea.ans-box') || {}).dataset.k, x = stuffItemsBuild_().find(r => 'q:' + r.row_id === k || learnKeyOf_(r) === k); const o = { f: b.dataset.f, v: x ? String(facetOwn_(facetDef_(b.dataset.f), x)[0]) : '' }; b.click(); return o; }); /* the value the row truly has, as the Finder would offer it */
  if (fv) { await pg.waitForTimeout(500); tap.card = await pg.evaluate(() => location.hash); tap.f = fv.f;
    await pg.evaluate(h => { location.hash = h; }, h0); await pg.waitForTimeout(800);
    tap.finder = await pg.evaluate(([f, v]) => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(b => !b.closest('.card .item') && b.dataset.f === f); if (b && b.dataset.v === v) { b.click(); return null; } pathGo_({ t: 'add', field: f, value: v }); return null; /* the Finder's choice is that same pill (shell.js filterPill_); not offered here, its own step */ }, [fv.f, fv.v]) || '';
    await pg.waitForTimeout(500); if (!tap.finder) { const cv = await pg.evaluate(() => location.hash); tap.finder = cv; }
    await pg.evaluate(h => { location.hash = h; }, h0); await pg.waitForTimeout(800); }
  const fields = await pg.evaluate(() => STUFF.filters.filter(f => f.value !== ANY_ && !/^kind/.test(f.field)).map(f => [f.field, f.value]));
  for (const [f, v] of fields.slice(plant ? -1 : -2)) { /* a plant is caught on the first state; the whole walk once */
    await pg.evaluate(f => { const c = STUFF.filters.find(c => c.field === f); if (c) c.value = ANY_; paint(); }, f); await pg.waitForTimeout(500); await words(); await pg.waitForTimeout(300);
    states.push({ at: f + ' left open', open: f, cards: await read() });
    await pg.evaluate(([f, v]) => { const c = STUFF.filters.find(c => c.field === f); if (c) c.value = v; paint(); }, [f, v]); await pg.waitForTimeout(300); }
  await pg.evaluate(() => { location.hash = '#kindLabel=Docket'; }); await pg.waitForTimeout(1500);
  /* the Docket's task is the same card (its pill row, no slot). */
  const dk = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff .card [data-do="tick"]')].map(b => { const c = b.closest('.card'); return { card: c.tagName === 'ARTICLE' && c.classList.contains('card'), slot: !!c.querySelector('.slot') }; }));
  await pg.close(); SB.closeAll && SB.closeAll();
  return { dk, states, tap: fv ? tap : null };
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.p }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (!g.states[0].cards.length) return ['no question card was drawn'];
  if (!g.dk.length) out.push('no Docket task to compare');
  g.dk.forEach(d => { if (!d.card || d.slot) out.push('a Docket task is not the one card, or has a left slot'); });
  if (!g.tap) out.push('no card pill to tap');
  else if (g.tap.card !== g.tap.finder) out.push('a card pill (' + g.tap.f + ') goes to ' + g.tap.card + ', the Finder to ' + g.tap.finder);
  g.states.forEach(s => s.cards.forEach(c => { const ts = c.pills.map(p => p.t.toLowerCase());
    if (c.slot) out.push(s.at + ': ' + c.k + ' has a left slot');
    if (new Set(ts).size !== ts.length) out.push(s.at + ': ' + c.k + ' says a fact twice: ' + JSON.stringify(ts));
    c.fixed.forEach(([f, v, n]) => { if (c.pills.some(p => p.f === f)) out.push(s.at + ': ' + c.k + ' says again what the path fixed: ' + f + ' = ' + n); });
    if (s.open && c.varied && c.varied[s.open] && !c.pills.some(p => p.f === s.open)) out.push(s.at + ': ' + c.k + ' has no pill for the open facet ' + s.open);
    if (!c.pills.some(p => /^Q\d/.test(p.t))) out.push(s.at + ': ' + c.k + ' has no place pill (Q1)'); }));
  return [...new Set(out)].slice(0, 12);
}
module.exports = {
  fail: "a card's pills are not the facets its path left open", pass: "every card is the one card, no left slot; its pills are the open facets, each once, and tap to the Finder's own address",
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a left slot back', p: 'slot' }, { what: 'a fixed facet said on the card', p: 'fixed' }, { what: 'a card pill that goes elsewhere', p: 'away' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('card-tags: ' + x));
  const bad = module.exports.breaks.filter(b => !faults(b).length); bad.forEach(b => console.error('card-tags: a planted break was not caught: ' + b.what));
  console.log('card-tags: ' + (f.length || bad.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || bad.length ? 1 : 0);
}
