/* @family. — tools/checks/card-tags.js A CARD'S PILLS ARE THE FACETS THE PATH LEFT OPEN (owner, 6 Dec), pure, over made-up rows: js/shell.js
   cardTags_ (with the one pathFacets_) for random paths gives, for each card, exactly the facets no choice fixed, in the facet order, each the
   card's own value, each once (Q1 its place, its marks in words); a card pill is the Finder's own choice (filterPill_: the same `filter` tap,
   field and value, so the same address); the one card (js/view.js itemCard_) has no left slot; and the Docket's task card is the same card
   (js/learn.js tickPills_ draws by itemCard_ with cardTags_). One card in view says only what tells it from its siblings. Planted: a fixed facet said, every open facet on a lone card, a card pill that goes elsewhere, a left slot back. because: should.once+site.form */
'use strict';
const vm = require('vm');
const FACETS = [{ field: 'kindLabel', sort_order: 1 }, { field: 'subject', sort_order: 2 }, { field: 'examBoard', sort_order: 3 }, { field: 'year', sort_order: 4 },
  { field: 'paperId', sort_order: 5 }, { field: 'topic', sort_order: 6 }, { field: 'qNumber', sort_order: 7 }, { field: 'marks', sort_order: 8 }, { field: 'note', sort_order: 9 }];
const ROWS = [];
['AQA', 'Edexcel'].forEach(b => [2018, 2019].forEach(y => ['Paper 1', 'Paper 2'].forEach(p => [1, 2, 3].forEach(q => ROWS.push({
  kind: 'question', kindLabel: 'Learn', subject: 'Maths', examBoard: b, year: String(y), paperId: p, topic: 'Algebra', qNumber: String(q), marks: String(q % 2 + 1), note: b + y + p + q })))));
function load(read, plant) {
  const sh = read('js/shell.js'), grab = (src, re) => { const m = re.exec(src); if (!m) throw new Error('not found: ' + re); return m[0]; };
  let code = [grab(sh, /^function pathFacets_\(items\) \{[\s\S]*?\n\}$/m), grab(sh, /^const CARD_PILL_SAY_ = .*$/m), grab(sh, /^const CARD_OPEN_ = .*$/m), grab(sh, /^const cardSibs_ = .*$/m), grab(sh, /^const CARD_COUNT_ = .*$/m),
    grab(sh, /^const cardCount_ = [\s\S]*?return m\.get\(k\)\.get\(spellKey_\(v\)\) \|\| 0; \};$/m), grab(sh, /^const CARD_PLACE_ = .*$/m),
    grab(sh, /^const cardSplit_ = [\s\S]*?\}; \/\*[^\n]*$/m), grab(sh, /^const cardTags_ = .*$/m), grab(sh, /^const filterPill_ = .*$/m)].join('\n');
  if (plant === 'single') code = code.replace('view = view && view.length === 1 ? cardSibs_(x, all) : view;', '');
  if (plant === 'titlepill') code = code.replace("if (L && CARD_PLACE_.test(f.field)) { if (f.field === 'paperId') title.push(say); return; }", '');
  if (plant === 'unique') code = code.replace('if (cardCount_(pool, f, x, v) <= 1) { title.push(say); return; }', '');
  if (plant === 'fixed') code = code.replace('!set.has(fd)', 'true');
  if (plant === 'away') code = code.replace("data: { f: f.field, v }, html: esc(say)", "data: { f: f.field, v: v + '-x' }, html: esc(say)");
  const ctx = { kept_: (items, but) => items.filter(x => ctx.STUFF.filters.filter(f => f.value !== ctx.ANY_ && f.field !== but).every(f => x[f.field] === f.value)), STUFF: { filters: [] }, ANY_: '∗', ROW_SKIP_: /^(id|.*Id|topic)$/, ROW_LAST_: /^(paperId|qNumber|marks)$/, ROW_NOT_: /^(true|false)$/,
    facetOrder_: () => FACETS, facetDef_: fd => FACETS.find(f => f.field === fd) || { field: fd }, facetOwn_: (f, x) => (x[f.field] == null || x[f.field] === '' ? [] : [String(x[f.field])]),
    spellKey_: v => String(v).toLowerCase(), partName_: () => '', chipName_: (a, f, v) => v, stuffItemsBuild_: () => ROWS, esc: s => String(s),
    sayRaw_: o => (o.w === 'one-mark' ? '1 mark' : o.vars.n + ' marks'), paperCard_: (a, f, v) => JSON.stringify({ do: 'filter', data: { f: f.field, v } }), doneUnder_: () => false,
    cardNumber_: x => x.qNumber, pill_: (is, o) => JSON.stringify({ do: o.do, data: o.data, text: o.html || o.text }) };
  vm.runInNewContext(code + '\nthis.tags = cardTags_; this.split = cardSplit_; this.fp = filterPill_;', ctx);
  return ctx;
}
function faults(read, plant) {
  const out = []; let C; try { C = load(read, plant); } catch (e) { return ['js/shell.js cardTags_ does not load: ' + e.message]; }
  let seed = 7; const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
  for (let k = 0; k < 40; k++) {
    /* a random path: some facets fixed to a row's value, some Does not matter, the rest not chosen. */
    const pick = ROWS[rnd(ROWS.length)], filters = [{ field: 'kindLabel', value: 'Learn' }], lone = k % 4 === 0; /* every fourth path narrows to one card */
    FACETS.slice(1).forEach(f => { const r = lone ? (/^(examBoard|year|paperId|qNumber)$/.test(f.field) ? 0 : 1) : rnd(3); if (r === 0) filters.push({ field: f.field, value: pick[f.field] }); else if (r === 1) filters.push({ field: f.field, value: C.ANY_ }); });
    C.STUFF.filters = filters;
    const fixed = filters.filter(f => f.value !== C.ANY_), view = ROWS.filter(x => fixed.every(f => x[f.field] === f.value));
    view.slice(0, 4).forEach(x => { const sp = C.split(x, {}, ROWS, view.slice()), pills = sp.pills.map(h => JSON.parse(h)), fs = pills.map(p => p.data.f);
      if (sp.title.indexOf('Q' + x.qNumber) === -1 || (!fixed.some(c => c.field === 'note') && sp.title.indexOf(x.note) === -1)) out.push('the title is not its name (its paper and place, its own value): ' + sp.title);
      pills.forEach(p => { if (ROWS.filter(y => y[p.data.f] === x[p.data.f]).length < 2) out.push('a pill says a value no other thing shares: ' + p.data.f + ' = ' + p.text); if (sp.title.split(' \u00b7 ').indexOf(p.text) !== -1) out.push('the title is drawn as a pill: ' + p.text); });
      /* one card in view: its siblings (its last choice left open) say what tells it apart. */
      const sib = view.length === 1 && fixed.length > 1 ? ROWS.filter(y => fixed.slice(0, -1).every(f => y[f.field] === f.value)) : view;
      const want = FACETS.filter(f => !fixed.some(c => c.field === f.field) && !/^kind|^topic$|^paperId$|^qNumber$|^note$/.test(f.field) && !(sib.length > 1 && sib.every(y => y[f.field] === x[f.field]))).map(f => f.field);
      if (JSON.stringify(fs) !== JSON.stringify(want)) out.push('path ' + JSON.stringify(filters.map(f => f.field + '=' + f.value)) + ': pills ' + JSON.stringify(fs) + ', not the open facets ' + JSON.stringify(want));
      if (new Set(pills.map(p => p.text)).size !== pills.length) out.push('a fact said twice: ' + JSON.stringify(pills.map(p => p.text)));
      pills.forEach(p => { const fp = JSON.parse(C.fp(ROWS, C.facetDef_(p.data.f), x[p.data.f]));
        if (p.do !== fp.do || JSON.stringify(p.data) !== JSON.stringify(fp.data)) out.push('a card pill ' + JSON.stringify(p) + ' is not the Finder\'s choice ' + JSON.stringify(fp)); });
      }); }
  /* THE ONE CARD: no left slot; the Docket's card is it, with the same pills. */
  const view = plant === 'slot' ? read('js/view.js').replace("pill_('body', { join: ''", "pill_('slot', { text: o.slot }), pill_('body', { join: ''") : read('js/view.js');
  const card = (/^const itemCard_ = [\s\S]*?\n\/\* A RECORD'S OWN MARKUP/m.exec(view) || [''])[0];
  if (!card) out.push('js/view.js itemCard_ not found'); else if (/'slot'|class: 'slot'/.test(card) || /slot: \[/.test(view)) out.push('the one card has a left slot');
  const tp = (/^const tickPills_ = [\s\S]*?\]; \};$/m.exec(read('js/learn.js')) || [''])[0];
  if (!/itemCard_\(\{ title: esc\(sp\.title\), tags: sp\.pills/.test(tp) || !/cardSplit_\(x,/.test(tp)) out.push("the Docket's task is not drawn by the one card with the path's pills (js/learn.js tickPills_)");
  return [...new Set(out)].slice(0, 10);
}
module.exports = {
  fail: "a card's pills are not the facets its path left open", pass: "for 40 random paths every card's pills are the open facets, each once, each the Finder's own choice; one card, no slot",
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a fixed facet said on the card', p: 'fixed' }, { what: 'a card pill that goes elsewhere', p: 'away' }, { what: 'a left slot back', p: 'slot' }, { what: 'one card in view says every open facet', p: 'single' }, { what: 'the title drawn as pills', p: 'titlepill' }, { what: 'a value no other thing shares made a pill', p: 'unique' }],
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('card-tags: ' + x));
  const bad = module.exports.breaks.filter(b => !faults(read, b.p).length); bad.forEach(b => console.error('card-tags: a planted break was not caught: ' + b.what));
  console.log('card-tags: ' + (f.length || bad.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || bad.length ? 1 : 0);
}
