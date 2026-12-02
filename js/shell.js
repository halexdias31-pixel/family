/* @family. — js/shell.js THE SHELL (owner, 1 Dec: chop the trunk): every kind's records from the payload (its own name or its sheet's tab,
   kinds.json), as `sees_` allows (access.js); the next question by `nextFacet` and each card's fields by `fieldPart_` (view.js). Nothing else. because: should (least work: time spent on work that helps nobody is taken from what should asks) */
const STUFF = { filters: [], at: 0, list: false, span: null, pick: '', make: '' };
/* A PERSON NOTICES ONLY A FEW THINGS AT ONCE (persons; settings.json `notice.few`, Cowan 2001): no view shows more chips or cards than that.
   EVERY CHOICE IS ABOUT THE THINGS THEMSELVES (should, 2 Dec): never a More or a page. A row of more than a few is grouped by what its values
   share (`share`: the end of a kind, the concept of a topic in its web, the month of a date), each group said by that; with no share, or one only, by an
   order that means something to a person (names A–Z, numbers, dates) into a few runs said first – last. A group, chosen, is the row again,
   smaller (`span`); never a run across things unlike. because: should+persons */
const FEW_ = () => (SHARED_SETTINGS.notice || {}).few || 1;
const cutOf_ = l => { const n = FEW_(), size = Math.ceil(l.length / n), out = []; for (let i = 0; i < l.length; i += size) out.push(l.slice(i, i + size)); return out; };
const byName_ = (say) => (a, b) => String(say(a)).localeCompare(String(say(b)), undefined, { numeric: true, sensitivity: 'base' });
/* THE GROUPS: shared first (groups of groups, cut in their own order, said by their names when two or three, else first – last); else A–Z runs. because: should+persons */
const groupsOf_ = (l, say, share) => { if (Array.isArray(share)) { let first = null; for (const sh of share) { const r = groupsOf_(l, say, sh); if (r.shared && !r.cut) return r; if (r.shared && !first) first = r; } if (first) return first; return groupsOf_(l, say, null); }
  const g = new Map(); if (share) l.forEach(v => { const h = share(v); if (!h) return; if (!g.has(h.k)) g.set(h.k, { say: h.say, at: h.at, vals: [] }); g.get(h.k).vals.push(v); });
  const all = [...g.values()], none = l.filter(v => !share || !share(v));
  if (all.length > 1 && !none.length) { all.sort((x, y) => (x.at || 0) - (y.at || 0) || String(x.say).localeCompare(String(y.say))); /* because: should+persons */
    return Object.assign(all.length <= FEW_() ? all : Object.assign(cutOf_(all).map(r => ({ say: r.length <= 3 ? r.map(x => x.say).join(' · ') : r[0].say + ' – ' + r[r.length - 1].say, vals: [].concat(...r.map(x => x.vals)) })), { cut: true }), { shared: true }); } /* because: should+persons */
  return cutOf_(l.slice().sort(byName_(say))).map(r => ({ say: r.length > 1 ? say(r[0]) + ' – ' + say(r[r.length - 1]) : say(r[0]), vals: r })); };
/* THE ROW NOW: the chosen group of this row (`of`), else the whole; a few or fewer are themselves, else their groups. */
const rowOf_ = (of, l, key, say, share) => { const s = STUFF.span && STUFF.span.of === of ? l.filter(v => STUFF.span.keys.indexOf(key(v)) !== -1) : l;
  return s.length > FEW_() ? { runs: groupsOf_(s, say, share) } : { some: s }; };
const runPart_ = (of, runs, key) => runs.map(r => '<button type="button" data-do="span" data-of="' + esc(of) + '" data-keys="' + esc(JSON.stringify(r.vals.map(key))) + '">' + esc(r.say) + '</button>').join(' ');
/* WHAT A FACET'S VALUES SHARE: a kind its end (ITEM_KINDS.endOf, tools/kinds.js), a topic its concept's web and place (js/topic-order.js), a date its month. */
const shareOf_ = (f, items) => { const ends = ITEM_KINDS.ends || [];
  if (f.field === 'kindLabel') { const end = {}, kinds = {}; items.forEach(x => { const e = (ITEM_KINDS.endOf || {})[x.kind]; end[kindSay_(x)] = e; (kinds[e] = kinds[e] || new Set()).add(kindSay_(x)); });
    return v => end[v] ? { k: end[v], at: ends.indexOf(end[v]), say: endSay_(end[v], [...kinds[end[v]]]) } : null; }
  return v => { const t = topicAt_(v); if (t && t[2]) return { k: t[0] + ':' + t[2], at: t[0] * 1e4 + t[1], say: t[2] }; /* because: should+persons */
    const m = /^(\d{4})-(\d\d)/.exec(String(v)); return m ? { k: m[0], at: Number(m[1] + m[2]), say: new Date(m[0] + '-01T12:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) } : null; }; }; /* because: should+persons */
/* AN END'S NAME: the root's own words for it (ITEM_KINDS.endSay, tools/kinds.js), else its kinds' own names. because: should */
const endSay_ = (e, kinds) => (ITEM_KINDS.endSay || {})[e] || kinds.join(' · ');
/* A TIMED CARD'S SHARE: its day (Today, Tomorrow, else its weekday and date), else its month, the grain that splits them into a few. because: should+persons */
const dayOf_ = t => { const d = new Date(t.slice(0, 'YYYY-MM-DD'.length) + 'T12:00'), n = Math.round((d - new Date(new Date().toISOString().slice(0, 'YYYY-MM-DD'.length) + 'T12:00')) / 864e5); /* because: world:standards */
  return n === 0 ? text_('today') : n === 1 ? text_('tomorrow') : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
const timeShare_ = (grain) => x => { const t = timeOf_(x); if (!/^\d{4}-\d\d-\d\d/.test(t)) return { k: '~', at: 9e15, say: text_('no-time') };
  const k = t.slice(0, grain); return { k, at: Date.parse(t.slice(0, 'YYYY-MM-DD'.length)), say: grain > 'YYYY-MM'.length ? dayOf_(t) : new Date(k + '-01T12:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) }; }; /* because: world:standards */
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
  /* the library and the questions (learn.js), as any kind's records. because: word:child+word:become (should asks that a child taught grows as much as possible) */
  learnRows_().forEach(r => { const x = Object.assign({}, seenRow_(r, r.kind), { kind: r.kind }); if (sees_(x)) out.push(x); });
  /* WHAT SERVES THE SAME END BELONGS TOGETHER: the records grouped by their kind's end (tools/kinds.js `endsOf`, derived), so the kinds'
     chips and the cards come end by end; within an end, as they came. because: persons */
  const at = x => (ITEM_KINDS.ends || []).indexOf((ITEM_KINDS.endOf || {})[x.kind]);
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
const schoolOwn_ = (f, x) => { const all = schoolWords_(x), exams = all.filter(v => schoolSense_(v) === 'exam');
  if (f.school !== 'stage') return all.filter(v => schoolSense_(v) === f.school);
  const chosen = STUFF.filters.map(c => c.value).filter(e => exams.indexOf(e) !== -1);
  const st = [...new Set(all.filter(v => schoolSense_(v) === 'stage').concat(...exams.map(examStages_)))];
  return chosen.length ? st.filter(v => chosen.some(e => examStages_(e).indexOf(v) !== -1)) : st; };
/* A KIND'S NAME, ONE CASING: the kind's label (else its key) in sentence case, wherever it is said. because: word:word (the site uses each word in one sense only) */
const kindSay_ = x => { const s = String(kindOf_(x).label || x.kind || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
/* A RECORD IS ABOUT ITS FIRST TOPIC: a facet marked `primary` (facets.json) is answered by the first value of its list only, the topic the
   record is written for; the rest are mentions, never a chip that opens it. because: word:shows (a false thing shown makes a person know less) */
const facetOwn_ = (f, x) => { if (f.school) return schoolOwn_(f, x);
  const c = facetCol_(f, x), w = f.field === 'kindLabel' ? kindSay_(x) : x[c];
  const v = typeof w === 'string' && f.field !== 'kindLabel' ? w.split(',').map(t => t.trim()) : w;
  const l = (Array.isArray(v) ? v : [v]).filter(s => s != null && s !== '' && typeof s !== 'object').map(String);
  return f.primary ? l.slice(0, 1) : l; };
const facetDef_ = field => (ITEM_KINDS.facets || []).find(f => f.field === field) || { field };
/* A TOPIC'S PLACE: a value that is a linked topic (js/topic-order.js, tools/topic-order.js) sorts by its concept's place in its web, before
   the unlinked, which keep their share order. because: word:child+word:become (should asks that a child taught grows as much as possible) */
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
const kept_ = items => items.filter(x => STUFF.filters.every(f => facetOwn_(facetDef_(f.field), x).some(v => spellKey_(v) === spellKey_(f.value))));
/* A CARD: its name, then every other field as `fieldPart_` draws it. */
/* A record's own `html` is drawn as itself (learnHtml_), and an asked record's key waits for the child's answer (learn.js). because: word:child+word:become (should asks that a child taught grows as much as possible) */
const cardHides_ = x => { const A = learnAsk_(x); return ['html'].concat(((KINDS_()[x.kind] || {}).card || {}).hide || []).concat(A && !LEARN.tried[learnWire_(x)] ? [A.key, A.accept] : []); };
/* PLAY (kinds.json `card.link`, media): the record's link opened in its own site's official player, in its own tab; nothing is downloaded. because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
const playPart_ = x => { const f = ((KINDS_()[x.kind] || {}).card || {}).link, u = f && String(x[f] || '');
  return u && /^https?:\/\//i.test(u) ? '<p><a class="play" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(text_('play')) + '</a></p>' : ''; }; /* because: word:law (the law where persons are sets who looks after a child and what may be agreed) */
/* A CARD (view.js cardFace_): its heading and next times; a tap chooses it (card_). because: word:notice (a person can notice only a few things at once) */
/* A FIELD WHOSE VALUE IS MARKUP (a figure's <svg>, a record's own html) IS DRAWN AS ITSELF on the card's face, made safe as `html` is (learnHtml_);
   a value said as markup is a picture, never a line of text. Known by the value, not a field list. because: persons+should */
const cardMarkup_ = v => typeof v === 'string' && /^\s*<(svg|[a-z][a-z0-9]*[\s>])/i.test(v);
const cardPics_ = x => Object.keys(x).filter(p => p !== 'html' && cardMarkup_(x[p]) && cardHides_(x).indexOf(p) === -1 && sees_(x, p));
/* A RECORD'S OWN WORDS ARE ITS FACE (a Library chapter's text): the fields its \`lib_has\` names, once arrived, drawn as words, never a line
   of metadata; an asked record keeps its words to its answer box. because: word:child+word:become (should asks that a child taught grows as much as possible), least-noticing */
const cardWords_ = x => (learnAsk_(x) ? [] : String(x.lib_has || '').split(/\s+/).filter(p => p && p !== 'html' && typeof x[p] === 'string' && x[p].trim() && cardHides_(x).indexOf(p) === -1));
/* A RECORD'S KEY for choosing it: its kind and id (else its title). */
const pickKey_ = x => x.kind + ':' + (x.id || x.title || x.name || '');
/* ONE WAY TO CHANGE WHAT IS SHOWN (should: the site changes what it shows only as what follows from a person's choice): a card's face is its
   heading and next times; tapping it chooses it, as a chip is chosen, and the view becomes that one record (`whole`): every field the viewer
   may see and every act they may do, as ordinary lines. Nothing opens in place. because: word:notice, persons (a person can notice only a few things at once) */
const card_ = (x, same, bare, whole) => { const pics = cardPics_(x).filter(p => cardWords_(x).indexOf(p) === -1), hid = cardHides_(x).concat(pics, cardWords_(x)), f = cardFace_(x, same, hid), rest = cardRest_(x, hid, same).filter(b => b.text !== f.head), h = esc(f.head) + f.when.map(w => ' · <time>' + esc(w) + '</time>').join('');
  /* ACTS ONLY ON THE CHOSEN RECORD: what can be done to it is shown once it is chosen. because: word:end, persons (a person does things for an end) */
  const acts = whole ? actsPart_(x) : '', deep = rest.length || actsPart_(x);
  /* ONE QUESTION ASKED (`bare`): its place, n / N, says which it is; no heading says it again. because: word:notice (a person can notice only a few things at once) */
  return '<article class="card">' + (bare ? '' : whole ? '<h3>' + h + '</h3>' + rest.map(b => '<p class="line">' + esc(b.text) + '</p>').join('') + acts
      : deep ? '<h3><button type="button" data-do="pick" data-k="' + esc(pickKey_(x)) + '">' + h + '</button></h3>' : '<h3>' + h + '</h3>')
    + (x.html ? '<div class="words">' + learnHtml_(x.html) + '</div>' : '') /* because: word:child+word:become (should asks that a child taught grows as much as possible) */
    + cardWords_(x).map(p => '<div class="words">' + (cardMarkup_(x[p]) ? learnHtml_(x[p]) : String(x[p]).split(/\n{2,}|\n/).map(t => '<p>' + esc(t) + '</p>').join('')) + '</div>').join('') /* because: word:child+word:become (should asks that a child taught grows as much as possible) */
    + pics.map(p => '<figure class="fig">' + learnHtml_(x[p]) + '</figure>').join('') /* because: persons+should */
    + learnAnswerPart_(x) + playPart_(x) + '</article>'; };
/* A CHIP SAYS A PROPER NAME, NEVER AN ID: among every record the viewer holds that answers this facet with this value, the one name they
   share (a paper's id is its paper's name; a question carries no name of its own); else the value as it is. Chosen chips alike. because: word:word (the site uses each word in one sense only) */
const chipName_ = (all, f, v) => { if (f.field === 'kindLabel' || !fieldMachine_(f.field, v)) return v; /* the kind row says kinds only, and a value that is already words (a subject) is itself, never one record's name standing for it (Greek is not 'Paper 1: Listening'). because: should */ const ns = [...new Set(all.filter(x => (x.name || x.title) && facetOwn_(facetDef_(f.field), x).indexOf(v) !== -1).map(x => x.name || x.title))];
  return ns.length === 1 ? ns[0] : v; };
/* NO FACTS, NO SITE (owner, 2 Dec): with no brute fact (js/shared.js FACTS, from data/settings/axioms.json) the page is a black screen,
   nothing in it and nothing loaded; tools/black-screen.js proves it. because: should */
const factless_ = () => { if (typeof FACTS !== 'undefined' && FACTS.length) return false;
  document.documentElement.style.background = document.body.style.background = '#000'; document.body.replaceChildren(); document.title = ''; return true; };
function paint() {
  if (factless_()) return;
  const s = document.getElementById('s-stuff');
  if (!s) return;
  /* SIGNED OUT IS A GUEST: the questions and library show at once; only typing a PIN hides them. because: word:uses (the site helps each person who uses it) */
  const asking = !USER && SIGN.step === 'pin';
  if (!asking) { learnLoad_(); learnSeed_(); }
  const all = asking ? [] : stuffItemsBuild_(), items = joinedOf_(kept_(all)), f = items.length > FEW_() ? nextFacet(items) : null; /* NO QUESTION WHEN ALL FIT: what is in view, a few or fewer, is shown, never asked about; the question would cost notice and save none. because: word:notice (a person can notice only a few things at once) */
  learnWant_(items);
  /* ONLY THE FIRST QUESTION UNTIL ONE IS ANSWERED: before any choice the person sees the question alone, never records they did not ask for. because: word:notice (a person can notice only a few things at once) */
  /* MORE CARDS THAN A FEW: the next question instead; with none left, their runs. because: should+persons */
  const cards = f ? { some: items.length > FEW_() ? [] : items } : rowOf_('cards', items, pickKey_, x => cardFace_(x, [], cardHides_(x)).head, cardShare_), shown = cards.some || []; /* because: word:notice (a person can notice only a few things at once) */
  learnWords_(shown);
  const same = cardSame_(shown); /* because: word:notice (a person can notice only a few things at once) */
  /* ONE QUESTION AT A TIME (least-noticing; persons: a person does one thing now, for its end): once every card in view asks an answer, the
     current one alone with its box, and Next to the one after; the list a tap away. because: word:notice (a person can notice only a few things at once), persons */
  const picked = STUFF.pick ? all.find(x => pickKey_(x) === STUFF.pick) : null; if (STUFF.pick && !picked) STUFF.pick = '';
  const one = !picked && !STUFF.list && items.length > 1 && items.every(x => learnAsk_(x)) ? items[STUFF.at % items.length] : null;
  if (one) learnWords_([one]);
  /* THE SITE'S NAME only where a person meets it, signed out and not answering; once signed in, or at work on a question, they know where they are. because: word:notice (notices only a few things at once; does one thing now) */
  const logo = document.querySelector('#topbar .logo'); if (logo) logo.hidden = !!USER || !!one;
  s.innerHTML = signRow_(!!one)
    + (STUFF.filters.length ? '<p class="chips">' + STUFF.filters.map((x, i) => '<button type="button" data-do="unfilter" data-i="' + i + '">' + esc(chipName_(all, { field: x.field }, x.value)) + ' ×</button>').join(' ') + '</p>' : '')
    + allowsPart_()
    /* THE CHOSEN RECORD IS A CHIP, underlined, ×: the view is that one record and what follows from it. because: word:choice */
    + (picked ? '<p class="chips"><button type="button" data-do="unpick" aria-pressed="true">' + esc(cardFace_(picked, [], cardHides_(picked)).head) + ' ×</button></p>' + card_(picked, [], false, true) : '')
    + (STUFF.span ? '<p class="chips"><button type="button" data-do="unspan" aria-pressed="true">' + esc(STUFF.span.say) + ' ×</button></p>' : '')
    + (!picked && f ? (r => '<p class="chips"><b>' + esc(f.label || f.field) + '</b> ' + (r.runs ? runPart_(f.field, r.runs, spellKey_)
      : r.some.map(v => '<button type="button" data-do="filter" data-f="' + esc(f.field) + '" data-v="' + esc(v) + '">' + esc(chipName_(all, f, v)) + '</button>').join(' ')) + '</p>')(rowOf_(f.field, facetValues(items, f), spellKey_, v => chipName_(all, f, v), shareOf_(f, items))) : '')
    /* the first screenful only, so a phone draws at once. because: should (least work: time spent on work that helps nobody is taken from what should asks) */
    /* a kind's typed-in record (view.js newPart_), offered where its records are. because: persons */
    + (picked ? '' : [...new Set(shown.map(x => x.kind))].map(newPart_).join(''))
    + (picked ? '' : one ? '<p class="chips"><span>' + (STUFF.at + 1) + ' / ' + items.length + '</span> <button type="button" data-do="next">' + esc(text_('next')) + ' ›</button> <button type="button" data-do="list">' + esc(text_('list')) + '</button></p>' + card_(one, same, true)
      : cards.runs ? '<p class="chips">' + runPart_('cards', cards.runs, pickKey_) + '</p>' : shown.map(x => card_(x, same)).join(''));
}
/* A CARER LETS A CHILD SEE ONLY WHAT IS CHOSEN (persons: a child chooses within what those who look after them allow): with Find's choices
   made, each of their children (payload `family`, relation child) is a chip that keeps those choices as the child's limits; a child with
   limits also has one that lifts them. The same choose-and-narrow as Find; no screen of its own. because: word:choose */
const carerKids_ = () => (USER && Array.isArray(DATA.family) ? DATA.family : []).filter(c => c.relation === 'child');
const allowsPart_ = () => { const kids = carerKids_(); if (!kids.length) return '';
  const b = (c, how) => '<button type="button" data-do="allow" data-c="' + esc(c.personId) + '" data-how="' + how + '">' + esc(text_('allows-' + how, { name: c.title || c.handle || '' })) + '</button>';
  const row = kids.map(c => (STUFF.filters.length ? b(c, 'only') : '') + ((c.allows || []).length ? ' ' + b(c, 'all') : '')).join(' ').trim();
  return row ? '<p class="chips">' + row + '</p>' : ''; };
const allowSet_ = el => { const c = carerKids_().find(k => k.personId === el.dataset.c); if (!c) return;
  const allows = el.dataset.how === 'only' ? STUFF.filters.map(f => ({ field: f.field, value: f.value })) : [];
  api({ action: 'childAllows', personId: USER.personId || '', childId: c.personId, allows: JSON.stringify(allows) })
    .then(d => { if (d && d.success) { c.allows = d.allows || []; paint(); } }).catch(() => {}); };
const go = () => paint();
const DO_ = {
  'sign-guest': () => { SIGN.step = 'guest'; paint(); },
  'sign-restart': () => { SIGN.step = ''; SIGN.pin = []; SIGN.open = true; paint(); },
  'sign-me': () => { SIGN.me = true; paint(); },
  'sign-unme': () => { SIGN.me = false; paint(); },
  pick: el => { STUFF.pick = el.dataset.k; STUFF.make = ''; paint(); },
  unpick: () => { STUFF.pick = ''; paint(); },
  make: el => { STUFF.make = el.dataset.k; paint(); },
  unmake: () => { STUFF.make = ''; paint(); },
  'sign-digit': el => signDigit_(el.dataset.d),
  allow: el => allowSet_(el),
  signout: () => signOut_(),
  /* NEXT ONLY MOVES ON: the site never asks a wrong answer again by itself; the person's own past answers stay on their cards. because: should (a person chooses their own way) */
  next: () => { STUFF.at++; paint(); },
  list: () => { STUFF.list = true; paint(); },
  span: el => { STUFF.span = { of: el.dataset.of, keys: JSON.parse(el.dataset.keys), say: el.textContent }; paint(); },
  unspan: () => { STUFF.span = null; paint(); },
  filter: el => { STUFF.pick = ''; STUFF.make = ''; STUFF.at = 0; STUFF.span = null; STUFF.list = false; STUFF.filters.push({ field: el.dataset.f, value: el.dataset.v }); paint(); },
  unfilter: el => { STUFF.pick = ''; STUFF.make = ''; STUFF.at = 0; STUFF.span = null; STUFF.list = false; STUFF.filters.splice(Number(el.dataset.i), 1); paint(); },
  /* the child's answer, checked against the card's own key and kept on their own record when signed in (learn.js learnKeep_). because: word:child+word:become (should asks that a child taught grows as much as possible) */
  answer: el => { const x = stuffItemsBuild_().find(r => learnKeyOf_(r) === el.dataset.k), g = x && learnGiven_(el, x);
    if (!g) return; LEARN.tried[el.dataset.k] = g; learnKeep_(el.dataset.k, x); paint(); },
  'answer-clear': el => { delete LEARN.strokes[el.dataset.k]; paint(); },
};
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-do]'); if (el && DO_[el.dataset.do]) DO_[el.dataset.do](el); });
document.addEventListener('DOMContentLoaded', () => { if (factless_()) return; paint(); load().then(kindAsks_); });
