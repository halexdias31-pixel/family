/* @family. — js/shell.js THE SHELL (owner, 1 Dec: chop the trunk): every kind's records from the payload (its own name or its sheet's tab,
   kinds.json), as `sees_` allows (access.js); the next question by `nextFacet` and each card's fields by `fieldPart_` (view.js). Nothing else. because: should.now */
const STUFF = { filters: [], pick: '', make: '' };
/* A PERSON LOOKS OVER A SET IN TURNS (persons, refined 2 Dec: notices only a few things at once, and noticing takes time, so a person
   looks over many in turns): the site never hides a choice to fit a count, never a More or a page. Every choice shows, ordered by what its
   values share (`share`: the end of a kind, the concept of a topic in its web, the month of a date), then by an order that means something to
   a person (names A-Z, numbers, dates), so the eye finds the one it wants. because: should.now+persons */
const byName_ = (say) => (a, b) => String(say(a)).localeCompare(String(say(b)), undefined, { numeric: true, sensitivity: 'base' });
/* the keeper's settled way (data/settings/settings.json choices): choices:order. because: keeper */
const orderOf_ = (l, say, share) => { const sh = Array.isArray(share) ? share[0] : share, at = v => { const h = sh && sh(v); return h ? h.at || 0 : Infinity; };
  return l.slice().sort((a, b) => (at(a) - at(b)) || byName_(say)(a, b) || 0); };
/* THE ROW: all of it, in order. because: should.now+persons (a person notices only a few things at once) */
const rowOf_ = (of, l, key, say, share) => ({ some: orderOf_(l, say, share) });
/* WHAT A FACET'S VALUES SHARE: a kind its end (ITEM_KINDS.endOf, tools/kinds.js), a topic its concept's web and place (js/topic-order.js), a date its month. */
const shareOf_ = (f, items) => { const ends = ITEM_KINDS.ends || [];
  if (f.field === 'kindLabel') { const end = {}, kinds = {}; items.forEach(x => { const e = (ITEM_KINDS.endOf || {})[x.kind]; end[kindSay_(x)] = e; (kinds[e] = kinds[e] || new Set()).add(kindSay_(x)); });
    /* an own list with no rows yet (the Docket) stands at its kind's end too. because: persons+site.form */
    Object.keys(KINDS_()).forEach(k => { const v = kindSay_({ kind: k }), e = (ITEM_KINDS.endOf || {})[k]; if (!end[v] && e) { end[v] = e; (kinds[e] = kinds[e] || new Set()).add(v); } });
    return v => end[v] ? { k: end[v], at: ends.indexOf(end[v]), say: endSay_(end[v], [...kinds[end[v]]]) } : null; }
  /* the ends in should's order (tools/kinds.js ENDS), each its own share. because: should.grow */
  if (f.field === 'kindEnd') { const at = {}; items.forEach(x => { at[endName_(x)] = ends.indexOf((ITEM_KINDS.endOf || {})[x.kind]); }); return v => (v in at ? { k: v, at: at[v], say: '' } : null); }
  /* A PART IN ITS PARENT'S ORDER (facets `at`: the column holding its place, a book's in its work). because: site.form */
  if (f.at) { const at = new Map(); items.forEach(x => facetOwn_(f, x).forEach(v => { const n = Number(x[f.at]); if (isFinite(n) && !(at.get(v) <= n)) at.set(v, n); }));
    return v => (at.has(v) ? { k: v, at: at.get(v), say: '' } : null); }
  /* ONE SORT (owner, 4 Dec: Library's subjects were topics first, then A–Z): only a topic facet sorts by its concept's web. because: site.form */
  const web = /^(topic|subTopic|topicPart|topicDetail|topicPoint|specTopic|specPoint)$/.test(f.field);
  return v => { const t = web && topicAt_(v); if (t && t[2]) return { k: t[0] + ':' + t[2], at: t[0] * 1e4 + t[1], say: t[2] }; /* because: should.now+persons (a person notices only a few things at once) */
    const m = /^(\d{4})-(\d\d)/.exec(String(v)); return m ? { k: m[0], at: Number(m[1] + m[2]), say: sayRaw_({ when: m[0] + '-01T12:00', opts: { month: 'long', year: 'numeric' } }) } : null; }; }; /* because: should.now+persons */
/* AN END'S NAME: the root's own words for it (ITEM_KINDS.endSay, tools/kinds.js), else its kinds' own names. because: should.now (show only what a person needs now; fewest things) */
const endSay_ = (e, kinds) => (ITEM_KINDS.endSay || {})[e] || kinds.join(' · ');
/* A TIMED CARD'S SHARE: its day (Today, Tomorrow, else its weekday and date), else its month, the grain that splits them into a few. because: should.now+persons (a person notices only a few things at once) */
const dayOf_ = t => { const d = new Date(t.slice(0, 'YYYY-MM-DD'.length) + 'T12:00'), n = Math.round((d - new Date(new Date().toISOString().slice(0, 'YYYY-MM-DD'.length) + 'T12:00')) / 864e5); /* because: world:standards */
  return n === 0 ? sayRaw_({ w: 'today' }) : n === 1 ? sayRaw_({ w: 'tomorrow' }) : sayRaw_({ when: d, opts: { weekday: 'short', day: 'numeric', month: 'short' } }); };
const timeShare_ = (grain) => x => { const t = timeOf_(x); if (!/^\d{4}-\d\d-\d\d/.test(t)) return { k: '~', at: 9e15, say: sayRaw_({ w: 'no-time' }) };
  const k = t.slice(0, grain); return { k, at: Date.parse(t.slice(0, 'YYYY-MM-DD'.length)), say: grain > 'YYYY-MM'.length ? dayOf_(t) : sayRaw_({ when: k + '-01T12:00', opts: { month: 'long', year: 'numeric' } }) }; }; /* because: world:standards */
/* A CARD'S SHARE: its kind's end, else its kind, else (timed) its day, then its month; never A–Z for timed things. */
const cardShare_ = [x => { const e = (ITEM_KINDS.endOf || {})[x.kind]; return e ? { k: e, at: (ITEM_KINDS.ends || []).indexOf(e), say: endSay_(e, [kindSay_(x)]) } : null; }, x => ({ k: x.kind, say: kindSay_(x) }), timeShare_('YYYY-MM-DD'.length), timeShare_('YYYY-MM'.length)];
let AT = 'stuff';
const KINDS_ = () => ITEM_KINDS.kinds || {};
const kindMap_ = () => ({});
const kindOf_ = x => (KINDS_()[x && x.kind] || {}).find || {};
/* EVERY RECORD THE VIEWER MAY SEE: a kind's rows are DATA[<kind>s] or DATA[<its sheet tab>]. */
function stuffItemsBuild_() {
  const out = [];
  Object.keys(KINDS_()).forEach(k => {
    const K = KINDS_()[k], rows = K.rows ? kindRows_(K.rows) : DATA[k + 's'] || DATA[(K.sheet || {}).tab];
    if (Array.isArray(rows)) rows.forEach(r => { const x = Object.assign({}, seenRow_(r, k), { kind: k }); if (sees_(x)) out.push(x); });
  });
  /* the library and the questions (learn.js), as any kind's records. because: should.grow (what a person learns from is found like any other thing) */
  learnRows_().forEach(r => { const x = Object.assign({}, seenRow_(r, r.kind), { kind: r.kind }); if (sees_(x)) out.push(x); });
  /* WHAT SERVES THE SAME END BELONGS TOGETHER: the records grouped by their kind's end (tools/kinds.js `endsOf`, derived), so the kinds'
     chips and the cards come end by end; in an end, each after another as they came. because: persons */
  const at = x => (ITEM_KINDS.ends || []).indexOf((ITEM_KINDS.endOf || {})[x.kind]), ek = {};
  out.forEach(x => { const e = (ITEM_KINDS.endOf || {})[x.kind]; if (e) (ek[e] = ek[e] || new Set()).add(kindSay_(x)); });
  END_KINDS_ = {}; Object.keys(ek).forEach(e => { END_KINDS_[e] = [...ek[e]].sort(); });
  return out.map((x, i) => [at(x), i, x]).sort((a, b) => a[0] - b[0] || byTime_(a[2], b[2]) || a[1] - b[1]).map(e => e[2]);
}
/* THE QUESTIONS Find may ask, in kinds.json's facet order (because: word:derive (least work: code does it, not a person)); a record answers by its field (the kind's own label for `kindLabel`). */
const facetOrder_ = () => (ITEM_KINDS.facets || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
/* A FACET'S FIELD ON A ROW: its own name, else that name as the rows spell columns (examBoard is exam_board, topic is topics), else the column it reads (`read.col`). because: word:derive (least work: code does it, not a person) */
const facetCol_ = (f, x) => { const s = String(f.field).replace(/[A-Z]/g, c => '_' + c.toLowerCase());
  return [f.field, s, s + 's', f.read && f.read.by === 'row' ? f.read.col : null].find(c => c && x[c] != null && x[c] !== ''); };
/* a word means one thing: a comma-joined value ("Maths, English") is that many values, in every facet. because: word:word (the site uses each word in one sense only) */
/* ONE WORD, ONE SENSE (isced.json school.uk): a school word in a record's level, key stage or exam is a key stage when the school years
   name it a stage, an exam when they name it an exam, else a qualification (the Level); so each is its own question, whatever cell it was
   typed in (facets.json `school`). An exam says the stage it ends; once an exam is chosen, a record answers only the stages that exam ends. because: word:word (the site uses each word in one sense only), true-now, world:isced */
const schoolSense_ = v => (SCHOOL_STAGES.indexOf(v) !== -1 ? 'stage' : EXAM_ORDER_.indexOf(v) !== -1 ? 'exam' : 'qualification');
const examStages_ = e => SCHOOL_STAGES.filter(st => SCHOOL_.exams[st] === e);
/* a record's school words: every cell a facet with a `school` sense reads, split at commas. */
const schoolWords_ = x => [...new Set([].concat(...(ITEM_KINDS.facets || []).filter(f => f.school).map(f => String(x[f.field] == null ? '' : x[f.field]).split(',').map(t => t.trim()))).filter(Boolean))];
/* ONE LEVEL, ONE WORD (owner, 4 Dec: A-Level/GCSE/SATs and KS1–KS5 were two facets for one idea): a record's level is each of its school
   words, a key stage said as the exam that ends it (isced.json school.uk `exams`: KS4 is GCSE) else as itself (KS3), each once; the key stage
   and exam cells are read into it (facets.json school `cell`) and never asked apart. because: should.word+world:isced */
const levelOwn_ = x => [...new Set(schoolWords_(x).map(v => schoolSense_(v) === 'stage' ? (SCHOOL_.exams[v] || v) : v))];
const schoolOwn_ = (f, x) => { if (f.school === 'cell') return []; if (f.school === 'qualification') return levelOwn_(x);
  const all = schoolWords_(x), exams = all.filter(v => schoolSense_(v) === 'exam');
  if (f.school !== 'stage') return all.filter(v => schoolSense_(v) === f.school);
  const chosen = STUFF.filters.map(c => c.value).filter(e => exams.indexOf(e) !== -1);
  const st = [...new Set(all.filter(v => schoolSense_(v) === 'stage').concat(...exams.map(examStages_)))];
  return chosen.length ? st.filter(v => chosen.some(e => examStages_(e).indexOf(v) !== -1)) : st; };
/* A KIND'S NAME, ONE CASING: the kind's label (else its key) in sentence case, wherever it is said. because: word:word (the site uses each word in one sense only) */
/* A RECORD NAMED FOR A PERSON IS REACHED THROUGH THAT PERSON (owner, 4 Dec: no Answers menu or kind row; teachers and carers reach a learner's
   answers through the learner): a kind whose rows are `named` (kinds.json answer `rows.named`) says, where a kind is said, the person it is of. because: persons */
const kindSay_ = x => { const n = ((KINDS_()[x && x.kind] || {}).rows || {}).named; if (n && x[n.as]) return String(x[n.as]); const s = String(kindOf_(x).label || x.kind || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
/* THE FIRST CHOICE IS WHAT A THING IS FOR (owner, 3 Dec: "what fact derives this layout?"). persons: a person acts for an end, and a thing
   belongs with the end it was made for; should names the ends the site serves (to know, to do again and again, to teach). So the first
   row is those ends, each said in should's own words (tools/kinds.js endSay), and each kind is found inside its end: Library and Questions
   under Know, Staff and Venues under Teach. An end should does not name is said by its kinds' own names (endSay_). An end holding one kind
   asks nothing more, since a choice of one is no choice (view.js nextFacet: a question only where it splits; the kinds nest in their end).
   because: persons+should.grow */
const endName_ = x => { const e = (ITEM_KINDS.endOf || {})[x.kind]; if (!e) return '';
  return endSay_(e, END_KINDS_[e] || [kindSay_(x)]); };
/* the kinds of each end among the records the viewer holds, A–Z (stuffItemsBuild_). */
let END_KINDS_ = {};
/* A RECORD IS ABOUT ITS FIRST TOPIC: a facet marked `primary` (facets.json) is answered by the first value of its list only, the topic the
   record is written for; the rest are mentions, never a chip that opens it. because: word:shows (a false thing shown makes a person know less) */
const facetOwn_ = (f, x) => { if (f.school) return schoolOwn_(f, x);
  /* A FACET READ BY A FUNCTION (facets `read.by: fn`, col 'fn.prop': a part and sub-part split from the row's own part), else its column: what the thing itself says. because: site.form */
  const fn = f.read && f.read.by === 'fn' && String(f.read.col).split('.'), c = facetCol_(f, x), w = f.field === 'kindLabel' ? kindSay_(x) : f.field === 'kindEnd' ? endName_(x)
    : fn ? (typeof self[fn[0]] === 'function' ? (self[fn[0]](x) || {})[fn[1]] : '') : x[c];
  const v = typeof w === 'string' && f.field !== 'kindLabel' ? w.split(',').map(t => t.trim()) : w;
  const l = (Array.isArray(v) ? v : [v]).filter(s => s != null && s !== '' && typeof s !== 'object').map(String);
  return f.primary && !Array.isArray(w) ? l.slice(0, 1) : l; }; /* a list (a paper's topics) is each of them; a record's own words, its first. because: persons (a person notices only a few things at once) */
const facetDef_ = field => (ITEM_KINDS.facets || []).find(f => f.field === field) || { field };
/* A TOPIC'S PLACE: a value that is a linked topic (js/topic-order.js, tools/topic-order.js) sorts by its concept's place in its web, before
   the unlinked, which keep their share order. because: should.grow */
const topicAt_ = v => (typeof TOPIC_ORDER === 'object' && TOPIC_ORDER[v]) || null;
const byTopic_ = (a, b) => { const x = topicAt_(a), y = topicAt_(b); return !x || !y ? (x ? -1 : y ? 1 : 0) : x[0] - y[0] || x[1] - y[1]; };
/* ONE NAME, ONE CHIP: values that spell the same name (spellKey_: case, spaces, marks) are one answer, said as first met. because: word:word (the site uses each word in one sense only) */
const facetValues = (items, f) => { const m = new Map(); items.forEach(x => facetOwn_(f, x).forEach(v => { const k = spellKey_(v); if (!m.has(k)) m.set(k, v); })); return [...m.values()].sort(byTopic_); };
const facetWhy_ = () => '';
const writingWeights_ = items => items.map(() => 1);
/* A RECORD JOINED ONTO OTHERS IS NOT ONE OF THEM (kinds.json `lib.joined`: a paper's fields are joined onto its questions): while any record it
   is joined onto is in view, its own row is their summary, said by the chips, never a card among them. because: word:word (the site uses each word in one sense only), persons */
const joinedOf_ = items => { const on = new Set(); items.forEach(y => { const j = ((((KINDS_()[y.kind] || {}).sheet) || {}).lib || {}).joined;
    if (j && y[j.by] != null) on.add(j.kind + '\u0000' + y[j.by]); });
  return items.filter(x => !Object.keys(KINDS_()).some(k => { const j = ((((KINDS_()[k] || {}).sheet) || {}).lib || {}).joined;
    return j && j.kind === x.kind && x[j.by] != null && on.has(x.kind + '\u0000' + x[j.by]); })); };
/* EVERY CHOICE IS ADDED, NONE TAKEN BACK BUT BY THE PERSON (should+form): a person may choose more than one value of a kind, each its own pill
   on the path; what shows is every thing that has, for each kind chosen, any of the values chosen for it. because: should.still+site.form */
/* DOESN'T MATTER (owner, 4 Dec: in every facet row): a choice that the facet does not matter keeps every thing, and that facet is not asked again. because: should.still (never choose for them) */
const ANY_ = '\u2217';
const kept_ = (items, but) => { const by = new Map(); STUFF.filters.forEach(f => { if (f.field !== but && f.value !== ANY_) by.set(f.field, (by.get(f.field) || new Set()).add(spellKey_(f.value))); });
  return items.filter(x => [...by].every(([fd, vs]) => facetOwn_(facetDef_(fd), x).some(v => vs.has(spellKey_(v))))); };
const anyPill_ = f => pill_('choice', { do: 'filter', data: { f: f.field, v: ANY_, any: '1' }, text: { w: 'doesnt-matter' } });
/* DONE IS THE WHOLE PILL FILLED (owner, 4 Dec), wherever it shows: a next choice whose things are all questions the person has answered is filled too. because: site.form+should.true */
let DONE_KEPT_ = null; /* what the path keeps, once a paint (one pass, not one per pill). because: persons (noticing takes time) */
const doneUnder_ = (all, f, v) => { if (typeof learnWire_ !== 'function' || f.field === 'kindLabel' || !Object.keys(LEARN.tried).length) return false; const k = spellKey_(v);
  if (!DONE_KEPT_ || DONE_KEPT_.all !== all || DONE_KEPT_.at !== JSON.stringify(STUFF.filters)) DONE_KEPT_ = { all, at: JSON.stringify(STUFF.filters), xs: kept_(all) };
  const xs = DONE_KEPT_.xs.filter(x => facetOwn_(f, x).some(w => spellKey_(w) === k)); return xs.length > 0 && xs.every(x => learnAsk_(x) && LEARN.tried[learnWire_(x)]); };
const filterPill_ = (all, f, v) => pill_('choice', { do: 'filter', data: { f: f.field, v }, on: doneUnder_(all, f, v), text: partName_(f, v) || chipName_(all, f, v) });
/* A NUMBERED PART AS THE PAPER PRINTS IT (1.1's part is .1, js/find-parts-numerals.js qPartName_), never a second "1" beside its question. because: should.word */
const partName_ = (f, v) => (f.field === 'qPart' && /^\d+$/.test(String(v)) ? '.' + v
  : f.field === 'marks' && /^\d+$/.test(String(v)) ? { w: 'n-marks', vars: { n: v } } : ''); /* marks say they are marks, never a second "1" beside question 1 */ /* done filled. because: site.form */
/* THE NEXT CHOICES (form): one row, the pills in should's order of their ends (the next narrowing choices, then the values of a chosen
   facet still to add: pills a person can choose). because: site.form */
/* TWO PILLS OF ONE NAME IN THE ROW (a subject and a topic both "Chemistry", two papers both "Paper 3 — June 2019"): a person cannot tell them
   apart, so the first, in the door order, stands. because: should.word (each thing one name) */
/* EACH OWN LIST KIND (kinds.json `list.order`: the Docket) the signed-in person may see. because: persons */
function ownLists_() { return USER ? Object.keys(KINDS_()).filter(k => ((KINDS_()[k] || {}).list || {}).order && sees_({ kind: k })) : []; }
/* AN OWN LIST CHOSEN: its list, even with no rows (an empty Docket is an empty list). because: persons+site.form */
const ownListChosen_ = () => STUFF.filters.some(x => x.field === 'kindLabel' && ownLists_().some(k => kindSay_({ kind: k }) === x.value));
/* ONLY THE NEXT FACET (owner, 4 Dec: Library › Maths showed four facets' rows at once): the path, then one row of the next facet's values,
   the first in the door order (facetOrder_) whose real values are two or more; never a facet with fewer. A fixed order, not a score: the site
   chooses nothing for the person. because: site.facet+should.now */
const oneFacet_ = (next, items) => { const has = new Map(); next.forEach(g => g.forEach(c => has.set(c.facet, (has.get(c.facet) || 0) + c.values.length)));
  const first = [...has.keys()].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)).find(fc => has.get(fc) >= 2);
  return next.map(g => Object.assign(g.filter(c => c.facet === first), { end: g.end })).filter(g => g.length); };
function nextRows_(all, items, f, listed) { const rows = new Map(), said = new Set(), next = f ? oneFacet_(nextFacets(items), items) : [];
  const put = (e, h) => { const n = (/>([^<]*)<\/button>$/.exec(h) || [])[1]; if (said.has(n)) return; said.add(n); (rows.get(e) || rows.set(e, []).get(e)).push(h); };
  /* ONE DOESN'T MATTER, ALWAYS FIRST (owner, 4 Dec): the row's one facet has exactly one, before its values. because: should.still+site.form+site.facet */
  const putAny = (e, facet) => (rows.get(-1) || rows.set(-1, []).get(-1)).length || rows.get(-1).push(anyPill_(facet));
  next.forEach(g => g.forEach(({ facet, values }) => { if (facet.field !== 'kindLabel' && facet.field !== 'kindEnd') putAny(g.end, facet); rowOf_(facet.field, values, spellKey_, v => chipName_(all, facet, v), shareOf_(facet, items)).some.forEach(v => put(g.end, filterPill_(all, facet, v))); }));
  /* ONLY WHAT NARROWS (owner, 4 Dec; CI: the funnel ended at 0 questions): no other value of a facet already chosen is offered beside the next
     choices; such a value, added, left none of what the other choices keep. Every pill offered comes from what is in view. because: site.form */
  /* A PERSON'S OWN LIST IS ALWAYS A CHOICE (owner, 4 Dec: the Docket never depends on having rows): nothing chosen, each own list kind the
     person may see is a pill, empty or not. because: persons+site.form */
  if (!STUFF.filters.length && !STUFF.pick) ownLists_().forEach(k => put(endAt_({ kind: k }), filterPill_(all, { field: 'kindLabel' }, kindSay_({ kind: k }))));
  return [...rows.keys()].sort((a, b) => a - b).flatMap(e => rows.get(e)); } /* the ends in the order should names them. because: site.form */
/* A CARD: its name, then every other field as `fieldPart_` draws it. */
/* A record's own `html` is drawn as itself (learnHtml_), and an asked record's key waits for the child's answer (learn.js). because: should.grow */
const cardHides_ = x => { const A = learnAsk_(x); return ['html'].concat(((KINDS_()[x.kind] || {}).card || {}).hide || []).concat(A && !LEARN.tried[learnWire_(x)] ? [A.key, A.accept] : []); };
/* PLAY (kinds.json `card.link`, media): the record's link opened in its own site's official player, in its own tab; nothing is downloaded. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const playPart_ = x => { const f = ((KINDS_()[x.kind] || {}).card || {}).link, u = f && String(x[f] || '');
  return u && /^https?:\/\//i.test(u) ? pill_('row', { html: [pill_('go', { attrs: { href: u, target: '_blank', rel: 'noopener noreferrer' }, text: { w: 'play' } })] }) : ''; }; /* because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
/* A CARD (view.js cardFace_): its heading and next times; a tap chooses it (card_). because: word:notice (a person can notice only a few things at once) */
/* A FIELD WHOSE VALUE IS MARKUP (a figure's <svg>, a record's own html) IS DRAWN AS ITSELF on the card's face, made safe as `html` is (learnHtml_);
   a value said as markup is a picture, never a line of text. Known by the value, not a field list. because: persons+should.now */
const cardMarkup_ = v => typeof v === 'string' && /^\s*<(svg|[a-z][a-z0-9]*[\s>])/i.test(v);
const cardPics_ = x => Object.keys(x).filter(p => p !== 'html' && cardMarkup_(x[p]) && cardHides_(x).indexOf(p) === -1 && sees_(x, p));
/* A RECORD'S OWN WORDS ARE ITS FACE (a Library chapter's text): the fields its \`lib_has\` names, once arrived, drawn as words, never a line
   of metadata; an asked record keeps its words to its answer box. because: should.grow, least-noticing */
const cardWords_ = x => (learnAsk_(x) ? [] : String(x.lib_has || '').split(/\s+/).filter(p => p && p !== 'html' && typeof x[p] === 'string' && x[p].trim() && cardHides_(x).indexOf(p) === -1));
/* A RECORD'S KEY for choosing it: its kind and id (else its title). */
const pickKey_ = x => x.kind + ':' + (x.id || x.person_id || (learnAsk_(x) && learnWire_(x)) || x.title || x.name || x.full_name || ''); /* a question has no id of its own and shares its paper's name: its wire id, so each opens itself. because: should.word */
/* ONE WAY TO CHANGE WHAT IS SHOWN (should: the site changes what it shows only as what follows from a person's choice): a card's face is its
   heading and next times; tapping it chooses it, as a chip is chosen, and the view becomes that one record (`whole`): every field the viewer
   may see and every act they may do, as ordinary lines. Nothing opens in place. because: word:notice, persons (a person can notice only a few things at once) */
const card_ = (x, same, bare, whole, one) => { const pics = cardPics_(x).filter(p => cardWords_(x).indexOf(p) === -1), hid = cardHides_(x).concat(pics, cardWords_(x)), f = cardFace_(x, same, hid), rest = whole && mayMake_(x.kind) ? [] : cardRest_(x, hid, same).filter(b => b.text !== f.head), h = [say_(f.head)].concat(f.when.map(w => ' · ' + pill_('time', { text: w }))).join('');
  /* ACTS ONLY ON THE CHOSEN RECORD: what can be done to it is shown once it is chosen. because: word:goal, persons (a person does things for a goal) */
  const acts = whole ? (mayMake_(x.kind) ? changePills_(x) : '') + actsPart_(x) : ''; /* ONE WAY TO CHANGE (owner, 4 Dec): a thing one may change shows each field as a pill to tap and pick anew (view.js changePills_). because: should.oneway */
  /* ONE QUESTION ASKED (`bare`): its place, n / N, says which it is; no heading says it again. because: word:notice (a person can notice only a few things at once) */
  /* A CARD'S OWN PILL (form: no heading, each thing a pill saying itself): tapping it chooses the record; chosen, the pill above is its own,
     so the card itself starts with its fields, each a pill. because: site.form */
  /* ONE ORDER OF PARTS (form, owner 4 Dec), the same for every kind: its words, then its fields, then its own parts, then its last part (the
     answer, or the pill that says it is done). (pills) because: site.form */
  const P = cardParts_(x, pics);
  return pill_('card', { join: '', html: [bare || whole ? '' : pill_('row', { html: [pill_('choice', { do: 'pick', data: { k: pickKey_(x) }, html: h })] }),
    /* ONE PILL PER THING (owner, 4 Dec, like a task list): its words and every filled field, each a line, inside the one pill; only choices are one value per pill. because: site.form */
    /* ONE WAY TO SEPARATE DETAILS (owner, 4 Dec): a new line between kinds of detail, " · " between details of one kind; DONE FILLS THE WHOLE THING. because: site.form */
    P.words.length || (whole && !bare && rest.length) ? pill_('reading', { on: LEARN.tried[learnKeyOf_(x)] ? true : null, join: '', html: P.words.concat(whole && !bare ? detailLines_(rest).map(t => pill_('line', { text: t })) : []) }) : '',
    P.parts, acts, playPart_(x), P.last, whole ? dkDidPill_(x) : '', whole || one ? dkItemPill_(x) : '', whole ? itemPills_(x) : ''] }); }; /* the one thing in view, or chosen: its Docket toggle. because: site.form */
/* A THING'S DETAILS AS LINES: details of one kind (one field) on one line, joined by " · "; each kind its own line. because: site.form */
const detailLines_ = rest => rest.reduce((ls, b) => { const l = ls[ls.length - 1]; if (l && l.f === b.f) l.t.push(b.text.slice(b.text.indexOf(': ') + 2)); else ls.push({ f: b.f, t: [b.text] }); return ls; }, []).map(l => l.t.join(' \u00b7 '));
/* A RECORD'S OWN PARTS, EACH ONCE, IN ITS OWN ORDER (form; a question's order is its kind's `answer.form.parts`, the paper's): its words, the
   fields its `lib_has` names, its pictures, then the answer place; what marks it only once answered. A part an earlier one already shows (a
   figure the stem draws, the figure the drawing surface lies over) is not drawn again. because: site.form */
const cardParts_ = (x, pics) => { const P = learnForm_(x).parts || {}, B = P.before || [], after = P.after || [], ans = learnAnswerPart_(x), shown = [];
  const rank = f => (B.indexOf(f) === -1 ? B.length : B.indexOf(f)), done = !!LEARN.tried[learnKeyOf_(x)];
  const grid = x.cells && !cardMarkup_(x.cells) && cardHides_(x).indexOf('cells') === -1 && sees_(x, 'cells') ? ['cells'] : []; /* a table given as its blanks (`cells`, not markup) is shown as its own parts, its labels only: the ways are the answer. because: site.form */
  const fields = (x.html ? ['html'] : []).concat(cardWords_(x).filter(f => grid.indexOf(f) === -1), grid, pics.filter(p => after.indexOf(p) === -1)).map((f, i) => [f, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(a => a[0]);
  const draw = f => { const h = f === 'cells' && !cardMarkup_(x[f]) ? pill_('table', { join: '', html: cellsOf_(x).map(c => pill_('tr', { join: '', html: [pill_('td', { text: c.label }), pill_('td')] })) }) : cardMarkup_(x[f]) ? learnHtml_(x[f]) : String(x[f]).split(/\n+/).map(t => pill_('line', { text: t })).join('');
    if (partSeen_(h, shown) || (f === learnForm_(x).figure && ans.indexOf('class="ans-fig"') !== -1)) return '';
    shown.push(h); return pics.indexOf(f) !== -1 && !partMarks_(h).words.length ? pill_('figure', { html: h }) : h; };
  const drawn = fields.map(draw).filter(Boolean);
  return { words: drawn.filter(h => !/^<figure/.test(h)), parts: drawn.filter(h => /^<figure/.test(h)).join(''),
    last: ans + (done ? after.filter(f => x[f] != null && x[f] !== '' && sees_(x, f)).map(draw).join('') : '') }; }; /* because: site.form */
/* A CHIP SAYS A PROPER NAME, NEVER AN ID: among every record the viewer holds that answers this facet with this value, the one name they
   share (a paper's id is its paper's name; a question carries no name of its own); else the value as it is. Chosen chips alike. because: word:word (the site uses each word in one sense only) */
const chipName_ = (all, f, v) => { if (f.field === 'kindLabel' || !fieldMachine_(f.field, v)) return v; /* the kind row says kinds only, and a value that is already words (a subject) is itself, never one record's name standing for it (Greek is not 'Paper 1: Listening'). because: should.word */ const ns = chipNames_(all, f.field).get(v) || [];
  return ns.length === 1 ? (f.field === 'paperId' ? paperSay_(chosenOff_(ns[0])) : chosenOff_(ns[0])) : v; };
/* A PAPER SAYS ITS PAPER ONLY (owner, 4 Dec: "OCR AS, Paper 01 — June 2022"): board, level, month and year are their own facets, so the pill
   is "Paper 1", then its title, one form (no leading 0, no colon, no dash). because: should.word (each word in one sense only) */
const paperSay_ = n => { const m = /\b(Paper)\s*0*(\d+)([A-Z]?)\b\s*[:.]?\s*([^\u2013\u2014]*)/i.exec(String(n)); if (!m) return n;
  const t = m[4].trim(); return m[1] + ' ' + m[2] + m[3] + (t ? ' ' + t : ''); }; /* the record's own word for a paper, kept */
/* A PILL DOES NOT SAY AGAIN WHAT THE PATH SAYS (screen-walk mark: "Biology Paper 2" under Biology): a chosen subject that begins a name is left off it. because: should.now */
const chosenOff_ = n => STUFF.filters.filter(f => f.field === 'subject').reduce((a, f) => (a.indexOf(f.value + ' ') === 0 && a.length > f.value.length + 1 ? a.slice(f.value.length + 1) : a), String(n));
/* EACH VALUE'S PROPER NAMES, read once per list and field (one pass, not one per pill: a row of three thousand papers). because: persons (noticing takes time) */
const CHIP_NAMES_ = new WeakMap();
const chipNames_ = (all, field) => { const by = CHIP_NAMES_.get(all) || CHIP_NAMES_.set(all, new Map()).get(all); if (by.has(field)) return by.get(field);
  const m = new Map(), fd = facetDef_(field); all.forEach(x => { if (!(x.name || x.title)) return; const n = properName_(x); [...new Set(facetOwn_(fd, x))].forEach(v => { const l = m.get(v) || m.set(v, []).get(v); if (l.indexOf(n) === -1) l.push(n); }); });
  /* TWO VALUES, ONE NAME (a Paper 3 of each subject): those names say the subject as well, so each pill differs. because: should.word */
  const said = new Map(); m.forEach(l => { if (l.length === 1) said.set(l[0], (said.get(l[0]) || 0) + 1); });
  if ([...said.values()].some(n => n > 1)) all.forEach(x => { if (!(x.name || x.title)) return; const n = properName_(x); const by = [x.exam_board, x.level, x.tier, x.subject].filter(p => p && n.indexOf(p) === -1 && !STUFF.filters.some(f => f.value === p)); /* never the site's own name (company), never what the path chose. because: site.form */ if (said.get(n) > 1 && by.length)
    [...new Set(facetOwn_(fd, x))].forEach(v => { const l = m.get(v); if (l && l.length === 1 && l[0] === n) l[0] = [...new Set(by)].join(' ') + ', ' + n; }); });
  by.set(field, m); return m; };
/* A THING'S PROPER NAME (owner, 3 Dec: P-1MA1-1705-1H is no name; 4 Dec: no "@family GCSE Foundation, …" before every topic): its own
   words alone, first letter capital; who set it, level, tier and subject join it only where two values would otherwise share one name (chipNames_). because: site.form+should.word */
const properName_ = x => String(x.name || x.title).replace(/^[a-z]/, c => c.toUpperCase());
/* NO FACTS, NO SITE (owner, 2 Dec): with no brute fact (js/shared.js FACTS, from data/settings/axioms.json) the page is a black screen,
   nothing in it and nothing loaded; tools/black-screen.js proves it. because: should.now (show only what a person needs now; fewest things) */
const factless_ = () => { if (typeof FACTS !== 'undefined' && FACTS.length) return false;
  pillBlank_(); return true; };
function paint() {
  if (factless_()) return;
  addrWrite_();
  const s = document.getElementById('s-stuff');
  if (!s) return;
  /* A PERSON'S OWN SETTINGS are the path [their handle]: nothing of Find stands beside it. because: site.form */
  /* SIGNED OUT, NOTHING CHOSEN: the path is the mark alone, the one row Guest and the name box (form: sign-in is the one path). ONE SCREEN
     (owner, 4 Dec): the door and a person's own settings are drawn by the one assignment below, never a page of their own. because: site.form */
  const mine = !!(USER && SIGN.me), door = !USER && !SIGN.step && !STUFF.filters.length && !STUFF.pick;
  /* SIGNED OUT IS A GUEST: the questions and library show at once; only typing a PIN hides them. because: word:uses (the site helps each person who uses it) */
  const asking = (!USER && SIGN.step === 'pin') || mine;
  if (!asking) { learnLoad_(); learnSeed_(); }
  const all = asking || door ? [] : stuffItemsBuild_(), items = joinedOf_(kept_(all)), listed = (items.length > 0 && items.every(dkListed_)) || (!items.length && ownListChosen_()), f = items.length > 1 && !listed ? nextFacet(items) : null; /* one person's own list is one plain list, never split by a facet (learn.js dkListPart_). because: should.now */ /* the next menu while it still splits what is in view. because: should.now */
  learnWant_(items);
  /* ONLY THE FIRST QUESTION UNTIL ONE IS ANSWERED: before any choice the person sees the question alone, never records they did not ask for. because: word:notice (a person can notice only a few things at once) */
  /* THE PATH NARROWS, THE END SHOWS ALL (owner, 2 Dec): while a menu still splits what is in view, the menu alone; at the path's end every
     card there, together, in order. No one-at-a-time stepping, no list. because: should.now+persons */
  const cards = f || listed ? { some: [] } : rowOf_('cards', items, pickKey_, x => cardFace_(x, [], cardHides_(x)).head, cardShare_), shown = cards.some || [];
  learnWords_(STUFF.pick ? shown.concat(all.filter(x => pickKey_(x) === STUFF.pick)) : shown); /* a chosen question's words too, so it is asked whole. because: should.now */
  const coming = learnComing_(items, shown); /* because: should.now (show only what a person needs now; fewest things) */
  CARD_TWINS_ = new Map(); const same = cardSame_(shown); CARD_TWINS_ = cardTwins_(shown, x => cardFace_(x, same, cardHides_(x)).head); /* because: word:notice (a person can notice only a few things at once) */
  const picked = STUFF.pick ? all.find(x => pickKey_(x) === STUFF.pick) : null; if (STUFF.pick && !picked) STUFF.pick = '';
  /* THE SITE'S NAME only where a person meets it, signed out and not answering; once signed in, or at work on a question, they know where they are. because: word:notice (notices only a few things at once; does one thing now) */
  /* THE SITE'S MARK IS THE PATH'S ROOT (owner, 4 Dec: one path, form): the first pill of the path, never a row of its own. because: site.form */
  const logo = document.querySelector('#topbar .logo'); if (logo) logo.hidden = true; /* [hidden] is display:none !important (css/020-base.css). because: site.form */
  const dk = !picked && listed ? /^(<p class="chips" data-toggles>[\s\S]*?<\/p>)([\s\S]*)$/.exec(dkListPart_(items)) || ['', '', ''] : ['', '', ''];
  /* ONE LAYOUT (view.js screen_): the path, the one row, the thing's parts. LOAD BEFORE SHOWING (form): while a thing a person asked for is
     on its way, the path and the waiting pill alone. (pills) because: site.form */
  /* SIGNED IN, THE NAME STAYS ON THE PATH (owner, 4 Dec): [@f.] [their handle], filled; tapped, signed out. because: site.form */
  const path = [MARK_(), guestPill_(), USER && !mine ? pill_('choice', { do: 'signout', on: true, text: handleSay_(USER) }) : '']
    .concat(STUFF.filters.map((x, i) => pill_('choice', { do: 'unfilter', data: { i }, on: true, text: x.value === ANY_ ? { w: 'doesnt-matter' } : partName_(x, x.value) || chipName_(all, { field: x.field }, x.value) })))
    /* THE CHOSEN RECORD IS A PILL, filled; tapped again, it is not chosen (form). because: word:choice */
    .concat(picked ? [pill_('choice', { do: 'unpick', on: true, text: cardFace_(picked, [], cardHides_(picked)).head })] : [])
    .concat(mine ? [signRow_(false)] : signPath_() || [waitPill_()]);
  const busy = WAIT.n > 0 || (!!USER && !window.PAYLOAD_IN); /* LOAD BEFORE SHOWING (form). because: site.form */
  /* ONE ROW OF NEXT CHOICES (owner, 4 Dec), in should's order of their ends; then what is not a next choice (a guest signing in, a carer's allowing). because: site.form */
  const row = busy ? [] : (!picked && !mine && !door ? nextRows_(all, items, f || (listed && items.length > 1), listed) : []).concat(USER && !SIGN.me ? [signRow_(false)] : [], ROW_END_)
    .concat([mine ? '' : allowsPart_(), USER ? '' : signRow_(false)].filter(Boolean).flatMap(x => [x, ROW_END_]));
  const parts = busy ? [] : (picked ? [card_(picked, [], false, true), ROW_END_] : [])
    .concat(!picked && listed ? [dk[1]].concat([...new Set(items.map(x => x.kind).concat(items.length ? [] : ownLists_().filter(k => STUFF.filters.some(x => x.value === kindSay_({ kind: k })))))].map(newPart_), dk[2]) : [])
    .concat(picked || coming ? [] : [...new Set(shown.map(x => x.kind))].map(newPart_))
    /* WHILE MAKING, THE MAKING ALONE (one end, one row): the kind's existing records are not offered beside its fields; a pick would drop the make from the path. because: site.form */
    .concat(picked || coming || STUFF.make ? [] : shown.map(x => card_(x, same, false, false, shown.length === 1)));
  const html = screen_(path, row, parts); /* choices:panes */
  if (s.innerHTML !== html) s.innerHTML = html; /* ONE WHOLE REDRAW, only when the screen differs. (pills) because: site.form */
}
/* THE SITE'S MARK, the root of every path (form). because: site.form */
const MARK_ = () => pill_('mark', { on: true, text: '@f.' }); /* ONE FONT (owner, 4 Dec): the root pill is words in the one font, as every pill; mark.svg is only the icons. because: site.form */ /* filled, as every path pill (owner, 4 Dec). because: site.form *//* EACH READS BEST IN THEIR OWN LANGUAGE (owner, 3 Dec: in his settings, not on every screen): a person's language is a fact about them,
   chosen once. It starts as the browser's (navigator.languages, js/shared-country.js lang_); the choice is offered only in a person's own
   settings (the handle chosen, js/sign.js signRow_) and kept on their record (`setLanguage`); a guest reads in the device's language, which
   already chose (form: no pill for what is already done). Each pill is the locale named in itself by CLDR (Intl.DisplayNames: "português (Brasil)"),
   the one read now pressed. because: should.now (only what they need now), persons */
const langName_ = l => { try { return new Intl.DisplayNames([l], { type: 'language' }).of(l) || l; } catch (e) { return l; } };
const langPart_ = () => { const ls = ['en'].concat(Object.keys(typeof WORDS_LANG === 'object' ? WORDS_LANG : {}).filter(l => l !== 'en')); if (ls.length < 2) return '';
  const now = lang_();
  return pill_('row', { data: { toggles: true }, html: ls.map(l => pill_('lang', { do: 'lang', data: { l }, attrs: { lang: l }, on: l === now, text: langName_(l) })) }); };
const langSet_ = l => { langPick_ = l;
  if (USER) { USER.language = l.toLowerCase(); api({ action: 'setLanguage', personId: USER.personId || '', language: l }).catch(() => {}); }
  else try { localStorage.setItem('familyLang', l); } catch (e) { /* no storage: this visit only */ }
  paint(); };
/* A CARER LETS A CHILD SEE ONLY WHAT IS CHOSEN (persons: a child chooses within what those who look after them allow): with Find's choices
   made, each of their children (payload `family`, relation child) is a chip that keeps those choices as the child's limits; a child with
   limits also has one that lifts them. The same choose-and-narrow as Find; no screen of its own. because: word:choose */
const carerKids_ = () => (USER && Array.isArray(DATA.family) ? DATA.family : []).filter(c => c.relation === 'child');
const allowsPart_ = () => { const kids = carerKids_(); if (!kids.length) return '';
  const b = (c, how) => pill_('choice', { do: 'allow', data: { c: c.personId, how }, text: { w: 'allows-' + how, vars: { name: c.title || c.handle || '' } } });
  const row = kids.flatMap(c => (STUFF.filters.length ? [b(c, 'only')] : []).concat((c.allows || []).length ? [b(c, 'all')] : [])); /* the pills. because: site.form */
  return row.length ? pill_('row', { html: row }) : ''; };
const allowSet_ = el => { const c = carerKids_().find(k => k.personId === el.dataset.c); if (!c) return;
  const allows = el.dataset.how === 'only' ? STUFF.filters.map(f => ({ field: f.field, value: f.value })) : [];
  api({ action: 'childAllows', personId: USER.personId || '', childId: c.personId, allows: JSON.stringify(allows) })
    .then(d => { if (d && d.success) { c.allows = d.allows || []; paint(); } }).catch(() => {}); };
const go = () => paint();
const DO_ = {
  /* ONE WAY TO MAKE, ONE WAY TO CHANGE (view.js newPart_, changePills_). because: should.oneway+site.form */
  make: el => { STUFF.make = el.dataset.k; MAKE_.got = {}; paint(); }, unmake: () => { STUFF.make = ''; MAKE_.got = {}; paint(); },
  'make-v': el => makeSet_(el.dataset.f, el.dataset.v), change: el => { MAKE_.change = MAKE_.change === el.dataset.f ? '' : el.dataset.f; paint(); },
  'change-v': el => changeSet_(el.dataset.f, el.dataset.v),
  'sign-guest': () => { SIGN.step = 'guest'; paint(); },
  'sign-restart': () => { SIGN.step = ''; SIGN.pin = []; SIGN.open = true; STUFF.filters = []; STUFF.pick = ''; paint(); }, /* back to the first pills: the site's pill alone. because: site.form */
  'sign-me': () => { SIGN.me = true; paint(); },
  'sign-unme': () => { SIGN.me = false; paint(); },
  pick: el => { STUFF.pick = el.dataset.k; STUFF.make = ''; paint(); }, /* the pill says what the person chose. because: site.form */
  unpick: () => { STUFF.pick = ''; paint(); },
  'sign-digit': el => signDigit_(el.dataset.d),
  'sign-undigit': el => { if (!SIGN.busy) { SIGN.pin.splice(Number(el.dataset.i), 1); SIGN.said = ''; paint(); } }, /* that digit tapped again: that digit gone. because: should.word (one mould) */
  allow: el => allowSet_(el),
  lang: el => langSet_(el.dataset.l),
  signout: () => signOut_(),
  filter: el => { STUFF.pick = ''; STUFF.make = ''; STUFF.filters.push({ field: el.dataset.f, value: el.dataset.v }); paint(); },
  unfilter: el => { STUFF.pick = ''; STUFF.make = ''; STUFF.filters.splice(Number(el.dataset.i), 1); paint(); },
  /* the child's answer, checked against the card's own key and kept on their own record when signed in (learn.js learnKeep_). because: should.grow */
  answer: el => { const x = stuffItemsBuild_().find(r => learnKeyOf_(r) === el.dataset.k), g = x && learnGiven_(el, x);
    if (!g) return; LEARN.tried[el.dataset.k] = g; learnKeep_(el.dataset.k, x); paint(); },
  'dk-did': el => dkDid_(el.dataset.k),
  'dk-item': el => dkItem_(el.dataset.k),
  'item-open': itemOpen_,
  'item-set': itemSetPerson_,
  'answer-clear': el => { delete LEARN.strokes[el.dataset.k]; paint(); },
  'answer-forget': el => learnForget_(el.dataset.k),
};
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-do]'); if (el && DO_[el.dataset.do]) { ADDR_TAP_ = true; STORE.said = null; /* ONE REPLY PER ACTION: the last one goes on the next tap. because: site.form */ asked_(() => DO_[el.dataset.do](el)); } });
/* THE PATH IS THE ADDRESS (site.form, owner 4 Dec: one address per thing): the pills chosen, after the site's pill, are the page's address;
   a tap that changes them is a new address (so back is the path before), and an address opened or gone back to is that path, chosen.
   because: site.form */
let ADDR_TAP_ = false;
function pathAddr_() { const p = new URLSearchParams(); STUFF.filters.forEach(f => p.append(f.field, f.value)); if (STUFF.pick) p.set('_pick', STUFF.pick); if (STUFF.make) p.set('_make', STUFF.make); if (USER && SIGN.me) p.set('_me', '1'); const q = p.toString(); return q ? '#' + q : ''; }
function addrWrite_() { const a = pathAddr_(), tap = ADDR_TAP_; ADDR_TAP_ = false; if (a === (location.hash || '')) return;
  try { history[tap ? 'pushState' : 'replaceState'](null, '', a || location.pathname + location.search); } catch (e) { /* a page with no history keeps its path */ } }
function addrRead_() { const p = new URLSearchParams(String(location.hash || '').slice(1)); STUFF.filters = []; STUFF.pick = ''; STUFF.make = ''; SIGN.me = false;
  /* THE SCREEN FROM THE ADDRESS ALONE (form): what is chosen, the record, the new record being made and a person's own settings. because: site.form */
  p.forEach((v, k) => { if (k === '_pick') STUFF.pick = v; else if (k === '_make') STUFF.make = v; else if (k === '_me') SIGN.me = !!USER; else STUFF.filters.push({ field: k, value: v }); }); }
window.addEventListener('popstate', () => { addrRead_(); paint(); });
document.addEventListener('DOMContentLoaded', () => { if (factless_()) return; addrRead_(); paint(); load(); });
/* ONE TYPING BEHAVIOUR (owner, 4 Dec): every answer box is typed as written (no autocorrect, autocapitalise or spellcheck), and Enter sends its form. because: should.oneway */
document.addEventListener('focusin', e => { const t = e.target; if (!t || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
  t.setAttribute('autocorrect', 'off'); t.setAttribute('autocapitalize', 'off'); t.setAttribute('autocomplete', t.getAttribute('autocomplete') || 'off'); t.spellcheck = false; });
document.addEventListener('keydown', e => { const t = e.target; if (e.keyCode !== 13 || e.shiftKey || e.defaultPrevented || !t || t.tagName !== 'TEXTAREA' || !t.form) return; /* because: world:standards (Enter is key 13) */
  e.preventDefault(); t.form.requestSubmit ? t.form.requestSubmit() : t.form.submit(); });
