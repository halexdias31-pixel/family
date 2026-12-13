/* @family. — tools/checks/card-tags.js A CARD'S PILLS ARE THE FACETS THE PATH LEFT OPEN (owner, 6 Dec), pure, over made-up rows: js/shell.js
   cardTags_ (with the one pathFacets_) for random paths gives, for each card, exactly the facets no choice fixed, in the facet order, each the
   card's own value, each once (Q1 its place, its marks in words); a card pill is the Finder's own choice (filterPill_: the same `filter` tap,
   field and value, so the same address); the one card (js/view.js itemCard_) has no left slot; and the Docket's task card is the same card
   (js/learn.js draws each by shell.js card_, its pills cardSplit_'s). One card in view says only what tells it from its siblings. Planted: a fixed facet said, every open facet on a lone card, a card pill that goes elsewhere, a left slot back. because: should.once+site.form */
'use strict';
const ITEM_CARD_SRC = /^const itemCard_ = [\s\S]*?\n\/\* A RECORD'S OWN MARKUP/m;
const vm = require('vm');
const FACETS = [{ field: 'type', sort_order: 1 }, { field: 'subject', sort_order: 2 }, { field: 'documentType', sort_order: 2.5 }, { field: 'examBoard', sort_order: 3 }, { field: 'madeBy', sort_order: 3.5 }, { field: 'year', sort_order: 4 },
  { field: 'paperId', sort_order: 5 }, { field: 'topic', sort_order: 6 }, { field: 'questionNumber', sort_order: 7 }, { field: 'marks', sort_order: 8 }, { field: 'note', sort_order: 9 }, { field: 'taskKind', sort_order: 9.5 }];
const ROWS = [];
['AQA', 'Edexcel'].forEach(b => [2018, 2019].forEach(y => ['Paper 1', 'Paper 2'].forEach(p => [1, 2, 3].forEach(q => ROWS.push({
  kind: 'question', type: 'Task', subject: 'Maths', documentType: q === 3 ? 'Practice paper' : 'Past paper', examBoard: b, madeBy: b, year: String(y), paperId: p, topic: 'Algebra', questionNumber: String(q), marks: String(q % 2 + 1), note: b + y + p.replace(' ', '') + q, taskKind: q === 3 ? 'Lesson' : 'Task' })))));
function load(read, plant) {
  const sh = read('js/shell.js'), grab = (src, re) => { const m = re.exec(src); if (!m) throw new Error('not found: ' + re); return m[0]; };
  let code = [grab(sh, /^function pathFacets_\(items\) \{[\s\S]*?\n\}$/m), grab(sh, /^const facetSay_ = [\s\S]*?: null\);$/m), grab(sh, /^const CARD_PILL_SAY_ = .*$/m), grab(sh, /^const CARD_KIND_ = .*$/m), grab(sh, /^const CARD_OPEN_ = .*$/m), grab(sh, /^const cardSibs_ = .*$/m), grab(sh, /^const cardAlike_ = .*\n.*$/m),
    grab(sh, /^const CARD_NAME_FIELD_ = .*$/m), grab(sh, /^const cardOwnName_ = .*$/m), grab(sh, /^const CARD_WORD_GAP_ = .*$/m), grab(sh, /^const cardAtoms_ = [\s\S]*?\.filter\(Boolean\); \};$/m),
    grab(sh, /^const cardSplit_ = [\s\S]*?\}; \/\*[^\n]*$/m), grab(sh, /^const cardTags_ = .*$/m), grab(sh, /^const filterPill_ = .*$/m)].join('\n');
  if (plant === 'kind') code = code.replace('!CARD_KIND_.test(f.field)', 'true');
  if (plant === 'single') code = code.replace('view = view && view.length === 1 ? cardSibs_(x, all) : view;', '');
  if (plant === 'heading') code = code.replace("(!x || learnAsk_(x) && !tickListed_(x) ? ''", "(!x ? ''");
  if (plant === 'repeat') code = code.replace('pills: cardAtoms_(pills)', 'pills: pills');
  if (plant === 'combined') code = code.replace("questionNumber: v => 'Q' + v", "questionNumber: v => 'Paper 1H \\u00b7 Q' + v");
  if (plant === 'fixed') code = code.replace('!set.has(fd)', 'true');
  if (plant === 'again') code = code.replace("if (!f.attempt && STUFF.filters.some(c => c.value !== ANY_", 'if (false && STUFF.filters.some(c => c.value !== ANY_');
  if (plant === 'mark') code = code.replace(' || f.attempt /*', ' /*');
  if (plant === 'away') code = code.replace("pill_('said', { data: { f: a.f }, html: esc(a.say) })", "pill_('choice', { do: 'filter', data: { f: a.f, v: a.v }, html: esc(a.say) })");
  const ctx = { kept_: (items, but) => items.filter(x => ctx.STUFF.filters.filter(f => f.value !== ctx.ANY_ && f.field !== but).every(f => x[f.field] === f.value)), STUFF: { filters: [] }, ANY_: '∗', stepNot_: f => /^(id|topic)$/.test(f.field), attemptLast_: f => (f && f.attempt ? 1 : 0), ROW_NOT_: vm.runInNewContext(/^const ROW_NOT_ = (.*);$/m.exec(read('js/view.js'))[1]), /* the page's own */
    facetOrder_: () => FACETS, facetDef_: fd => FACETS.find(f => f.field === fd) || { field: fd }, facetOwn_: (f, x) => (x[f.field] == null || x[f.field] === '' ? [] : [String(x[f.field])]),
    spellKey_: v => String(v).toLowerCase(), partName_: () => '', chipName_: (a, f, v) => v, stuffItemsBuild_: () => ROWS, esc: s => String(s),
    sayRaw_: o => (o.w === 'one-mark' ? '1 mark' : o.vars.n + ' marks'), doneUnder_: () => false,
    cardNumber_: x => x.questionNumber, tickListed_: () => false, learnAsk_: () => true, nameOf_: x => x.paperId + ' Q' + x.questionNumber, pill_: (is, o) => JSON.stringify({ do: o.do, data: o.data, text: o.html || o.text }) };
  vm.runInNewContext(code + '\nthis.tags = cardTags_; this.split = cardSplit_; this.fp = filterPill_; this.gap = CARD_WORD_GAP_;', ctx);
  return ctx;
}
function faults(read, plant) {
  const out = []; let C; try { C = load(read, plant); } catch (e) { return ['js/shell.js cardTags_ does not load: ' + e.message]; }
  let seed = 7; const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
  for (let k = 0; k < 40; k++) {
    /* a random path: some facets fixed to a row's value, some Does not matter, the rest not chosen. */
    const pick = ROWS[rnd(ROWS.length)], filters = [{ field: 'type', value: 'Task' }], lone = k % 4 === 0; /* every fourth path narrows to one card */
    FACETS.slice(1).forEach(f => { const r = lone ? (/^(examBoard|year|paperId|questionNumber)$/.test(f.field) ? 0 : 1) : rnd(3); if (r === 0) filters.push({ field: f.field, value: pick[f.field] }); else if (r === 1) filters.push({ field: f.field, value: C.ANY_ }); });
    C.STUFF.filters = filters;
    const fixed = filters.filter(f => f.value !== C.ANY_), view = ROWS.filter(x => fixed.every(f => x[f.field] === f.value));
    view.slice(0, 4).forEach(x => { const sp = C.split(x, {}, ROWS, view.slice()), pills = sp.pills.map(h => JSON.parse(h)), fs = pills.map(p => p.data.f);
      if (sp.title) out.push('a name line on a thing with no name of its own: ' + sp.title);
      const ws = pills.flatMap(p => String(p.text).toLowerCase().split(C.gap).filter(t => t && !/^\d+$/.test(t))); if (new Set(ws).size !== ws.length) out.push('a word repeats across a card\'s pills: ' + JSON.stringify(pills.map(p => p.text)));
      pills.forEach(p => { if (/\u00b7/.test(p.text) || /^\d+[A-Z]$/.test(p.text)) out.push('a combined pill: ' + p.text); });
      const pp = pills.find(p => p.data.f === 'paperId'); if (pp && pills.some(p => p.data.f === 'documentType') && pp.text !== x.paperId.split(' ').pop()) out.push('the paper pill is not its atom: ' + pp.text);
      /* one card in view: its siblings (its last choice left open) say what tells it apart. */
      const sib = view.length === 1 && fixed.length > 1 ? ROWS.filter(y => fixed.slice(0, -1).every(f => y[f.field] === f.value)) : view;
      const said = f => (f.field === 'questionNumber' ? 'Q' + x[f.field] : f.field === 'marks' ? '' : String(x[f.field]).toLowerCase()); /* what the pill would say */
      const want = FACETS.filter(f => !fixed.some(c => c.field === f.field) && !fixed.some(c => String(c.value).toLowerCase() === said(f)) /* a value the path fixed, under another facet: said once, in the path */ && !/^kind|Kind$|^topic$/.test(f.field) && !(sib.length > 1 && sib.every(y => y[f.field] === x[f.field]))).filter((f, i, a) => !said(f) || a.findIndex(g => said(g) === said(f)) === i) /* two facets of one value: said once */.map(f => f.field);
      if (JSON.stringify(fs) !== JSON.stringify(want)) out.push('path ' + JSON.stringify(filters.map(f => f.field + '=' + f.value)) + ': pills ' + JSON.stringify(fs) + ', not the open facets ' + JSON.stringify(want));
      if (new Set(pills.map(p => p.text)).size !== pills.length) out.push('a fact said twice: ' + JSON.stringify(pills.map(p => p.text)));
      /* CARD PILLS ARE NOT TAPPED (owner, 7 Dec): they say; the Finder alone narrows. */
      pills.forEach(p => { if (p.do) out.push('a card pill is tappable: ' + JSON.stringify(p)); });
      }); }
  /* THE MARK TAG ON EVERY CARD THAT CAN BE DONE (owner, 13 Dec card spec): an `attempt` facet ("of 2") every card in view shares, or the path
     chose, is said all the same (3D Trig and Pythagoras Q1: its parts, each of 2, showed no mark tag). */
  { const of = { field: 'outOf', attempt: true }, keep = C.facetOrder_; C.facetOrder_ = () => FACETS.concat([of]); C.facetOwn_ = (f, x) => (f.field === 'outOf' ? ['of 2'] : x[f.field] == null || x[f.field] === '' ? [] : [String(x[f.field])]);
    C.STUFF.filters = [{ field: 'type', value: 'Task' }, { field: 'outOf', value: 'of 2' }]; const v = ROWS.slice(0, 3); /* the path chose "of 2": still said on each card */
    v.forEach(x => { if (!C.split(x, {}, ROWS, v).pills.some(h => JSON.parse(h).data.f === 'outOf')) out.push('a card that can be done has no mark tag when every card in view shares it'); });
    C.facetOrder_ = keep; }
  /* A QUESTION'S NAME TAG (owner, 13 Dec card spec): js/shell.js card_ names a question by its place in its paper, 1(a), when it has no name of its own. */
  { let sh = read('js/shell.js'); if (plant === 'noname') sh = sh.replace("esc(sp.title || (L && asked ? cardNumber_(x, L) : ''))", 'esc(sp.title)');
    if (!/esc\(sp\.title \|\| \(L && asked \? cardNumber_\(x, L\) : ''\)\)/.test(sh)) out.push('js/shell.js card_: a question card has no name tag (its place, cardNumber_)'); }
  /* THE SCORE LAST IN THE ONE ORDER (js/shell.js facetOrder_, owner 7 Dec): fewest values first, but a score after every other facet. */
  { let sh = read('js/shell.js'); if (plant === 'score') sh = sh.replace('last(a[0]) - last(b[0]) || ', '');
    const fo = (/^const facetOrder_ = [\s\S]*?\.map\(x => x\[0\]\); \};$/m.exec(sh) || [''])[0], c = { ITEM_KINDS: { facets: [{ field: 'dkPart' }, { field: 'outOf', attempt: true }, { field: 'whenDue' }] }, FACET_N_: { outOf: 1, dkPart: 2, whenDue: 5 }, attemptLast_: f => (f && f.attempt ? 1 : 0) };
    try { vm.runInNewContext(fo + '\nthis.o = facetOrder_().map(f => f.field);', c); } catch (e) { out.push('facetOrder_ does not load: ' + e.message); }
    if (!c.o || c.o[c.o.length - 1] !== 'outOf') out.push('the score is not last in the one order: ' + JSON.stringify(c.o)); }
  /* THE ONE CARD: no left slot; the Docket's card is it, with the same pills. */
  const view = plant === 'slot' ? read('js/view.js').replace("pill_('body', { join: ''", "pill_('slot', { text: o.slot }), pill_('body', { join: ''") : read('js/view.js');
  const card = (ITEM_CARD_SRC.exec(view) || [''])[0];
  const vw = plant === 'title' ? view.replace("o.title ? pill_('name-tag', { html: o.title }) : ''", "o.title ? pill_('title', { html: o.title }) : ''") : view, cd = (ITEM_CARD_SRC.exec(vw) || [''])[0];
  if (/o\.title \? pill_\('title'/.test(cd) || (cd.match(/pill_\('title'/g) || []).length !== 1) out.push('a card draws a title or heading outside its body (js/view.js itemCard_)');
  if (!card) out.push('js/view.js itemCard_ not found'); else if (/'slot'|class: 'slot'/.test(card) || /slot: \[/.test(view)) out.push('the one card has a left slot');
  /* the Docket's task is the one card (shell.js card_, its pills cardSplit_'s): the Finder draws the list's rows (learn.js listRows_) by it, no card of its own */
  const cardSrc = (/^const card_ = [\s\S]*?actsPart_\(x\)\] \}\); \};/m.exec(read('js/shell.js')) || [''])[0];
  const shSrc = read('js/shell.js');
  if (!/listRows_\(stuffItemsBuild_\(\)/.test(shSrc) || !/shown\.map\(\(x, i\) => card_\(x,/.test(shSrc) || !/cardSplit_\(x, L, all, view\)/.test(cardSrc) || /const tickPills_ = |function tickListPart_/.test(read('js/learn.js'))) out.push("the Docket's task is not drawn by the one card with the path's pills (js/learn.js listRows_, js/shell.js paintPath_ and card_)");
  return [...new Set(out)].slice(0, 10);
}
module.exports = {
  fail: "a card's pills are not the facets its path left open", pass: "for 40 random paths every card's pills are the open facets, each once, each the Finder's own choice; one card, no slot",
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a fixed value said again under another facet (1st Class Maths as the source)', p: 'again' }, { what: 'a kind pill (Task) on a card', p: 'kind' }, { what: 'the score not last in the one order', p: 'score' }, { what: 'a fixed facet said on the card', p: 'fixed' }, { what: 'a card pill tappable again', p: 'away' }, { what: 'no mark tag when every card shares it', p: 'mark' }, { what: 'a question card with no name tag', p: 'noname' }, { what: 'a left slot back', p: 'slot' }, { what: 'one card in view says every open facet', p: 'single' }, { what: 'a heading on a question', p: 'heading' }, { what: 'a title element on the card', p: 'title' }, { what: 'a word repeated across pills', p: 'repeat' }, { what: 'a combined pill (1H, Paper · Q)', p: 'combined' }],
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('card-tags: ' + x));
  const bad = module.exports.breaks.filter(b => !faults(read, b.p).length); bad.forEach(b => console.error('card-tags: a planted break was not caught: ' + b.what));
  console.log('card-tags: ' + (f.length || bad.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || bad.length ? 1 : 0);
}
