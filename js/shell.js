/* @family. — js/shell.js THE SHELL (owner, 1 Dec: chop the trunk): every kind's records from the payload (its own name or its sheet's tab,
   kinds.json), as `sees_` allows (access.js); the next question by `nextFacet` and each card's fields by `fieldPart_` (view.js). Nothing else. because: small */
const STUFF = { filters: [], at: 0, list: false };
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
  /* the library and the questions (learn.js), as any kind's records. because: learn */
  learnRows_().forEach(r => { const x = Object.assign({}, seenRow_(r, r.kind), { kind: r.kind }); if (sees_(x)) out.push(x); });
  /* WHAT SERVES THE SAME END BELONGS TOGETHER: the records grouped by their kind's end (tools/kinds.js `endsOf`, derived), so the kinds'
     chips and the cards come end by end; within an end, as they came. because: persons */
  const at = x => (ITEM_KINDS.ends || []).indexOf((ITEM_KINDS.endOf || {})[x.kind]);
  return out.map((x, i) => [at(x), i, x]).sort((a, b) => a[0] - b[0] || byTime_(a[2], b[2]) || a[1] - b[1]).map(e => e[2]);
}
/* THE QUESTIONS Find may ask, in kinds.json's facet order (because: derived); a record answers by its field (the kind's own label for `kindLabel`). */
const facetOrder_ = () => (ITEM_KINDS.facets || []).slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
/* A FACET'S FIELD ON A ROW: its own name, else that name as the rows spell columns (examBoard is exam_board, topic is topics), else the column it reads (`read.col`). because: derived */
const facetCol_ = (f, x) => { const s = String(f.field).replace(/[A-Z]/g, c => '_' + c.toLowerCase());
  return [f.field, s, s + 's', f.read && f.read.by === 'row' ? f.read.col : null].find(c => c && x[c] != null && x[c] !== ''); };
/* a word means one thing: a comma-joined value ("Maths, English") is that many values, in every facet. because: proper-names */
const facetOwn_ = (f, x) => { const c = facetCol_(f, x), w = f.field === 'kindLabel' ? kindOf_(x).label || x.kind : x[c];
  const v = typeof w === 'string' && f.field !== 'kindLabel' ? w.split(',').map(t => t.trim()) : w;
  return (Array.isArray(v) ? v : [v]).filter(s => s != null && s !== '' && typeof s !== 'object').map(String); };
/* A TOPIC'S PLACE: a value that is a linked topic (js/topic-order.js, tools/topic-order.js) sorts by its concept's place in its web, before
   the unlinked, which keep their share order. because: learn */
const topicAt_ = v => (typeof TOPIC_ORDER === 'object' && TOPIC_ORDER[v]) || null;
const byTopic_ = (a, b) => { const x = topicAt_(a), y = topicAt_(b); return !x || !y ? (x ? -1 : y ? 1 : 0) : x[0] - y[0] || x[1] - y[1]; };
const facetValues = (items, f) => [...new Set([].concat(...items.map(x => facetOwn_(f, x))))].sort(byTopic_);
const facetWhy_ = () => '';
const writingWeights_ = items => items.map(() => 1);
const kept_ = items => items.filter(x => STUFF.filters.every(f => facetOwn_({ field: f.field }, x).indexOf(f.value) !== -1));
/* A CARD: its name, then every other field as `fieldPart_` draws it. */
/* A record's own `html` is drawn as itself (learnHtml_), and an asked record's key waits for the child's answer (learn.js). because: learn */
const cardHides_ = x => { const A = learnAsk_(x); return ['html'].concat(((KINDS_()[x.kind] || {}).card || {}).hide || []).concat(A && !LEARN.tried[learnWire_(x)] ? [A.key, A.accept] : []); };
/* PLAY (kinds.json `card.link`, media): the record's link opened in its own site's official player, in its own tab; nothing is downloaded. because: lawful */
const playPart_ = x => { const f = ((KINDS_()[x.kind] || {}).card || {}).link, u = f && String(x[f] || '');
  return u && /^https?:\/\//i.test(u) ? '<p><a class="play" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(text_('play')) + '</a></p>' : ''; }; /* because: lawful */
/* A CARD (view.js cardFace_): its heading and next times; a tap opens the rest. because: least-noticing */
/* A FIELD WHOSE VALUE IS MARKUP (a figure's <svg>, a record's own html) IS DRAWN AS ITSELF on the card's face, made safe as `html` is (learnHtml_);
   a value said as markup is a picture, never a line of text. Known by the value, not a field list. because: persons, true-now */
const cardMarkup_ = v => typeof v === 'string' && /^\s*<(svg|[a-z][a-z0-9]*[\s>])/i.test(v);
const cardPics_ = x => Object.keys(x).filter(p => p !== 'html' && cardMarkup_(x[p]) && cardHides_(x).indexOf(p) === -1 && sees_({ kind: x.kind }, p));
const card_ = (x, same) => { const pics = cardPics_(x), f = cardFace_(x, same, cardHides_(x).concat(pics)), rest = cardRest_(x, cardHides_(x).concat(pics), same).filter(b => b.text !== f.head), h = esc(f.head) + f.when.map(w => ' · <time>' + esc(w) + '</time>').join('');
  return '<article class="card">' + (rest.length ? '<details><summary><h3>' + h + '</h3></summary>' + rest.map(b => '<p>' + esc(b.text) + '</p>').join('') + '</details>' : '<h3>' + h + '</h3>')
    + (x.html ? '<div class="words">' + learnHtml_(x.html) + '</div>' : '') /* because: learn */
    + pics.map(p => '<figure class="fig">' + learnHtml_(x[p]) + '</figure>').join('') /* because: persons, true-now */
    + learnAnswerPart_(x) + playPart_(x) + actsPart_(x) + '</article>'; };
/* A CHIP SAYS A PROPER NAME, NEVER AN ID: among every record the viewer holds that answers this facet with this value, the one name they
   share (a paper's id is its paper's name; a question carries no name of its own); else the value as it is. Chosen chips alike. because: proper-names */
const chipName_ = (all, f, v) => { const ns = [...new Set(all.filter(x => (x.name || x.title) && facetOwn_(f, x).indexOf(v) !== -1).map(x => x.name || x.title))];
  return ns.length === 1 ? ns[0] : v; };
function paint() {
  const s = document.getElementById('s-stuff');
  if (!s) return;
  const asking = !USER && SIGN.step !== 'guest';
  if (!asking) learnLoad_();
  const all = asking ? [] : stuffItemsBuild_(), items = kept_(all), f = items.length > 1 ? nextFacet(items) : null;
  learnWant_(items);
  const shown = items.slice(0, 50); /* because: small */
  learnWords_(shown);
  const same = cardSame_(shown); /* because: least-noticing */
  /* ONE QUESTION AT A TIME (least-noticing; persons: a person does one thing now, for its end): once every card in view asks an answer, the
     current one alone with its box, and Next to the one after; the list a tap away. because: least-noticing, persons */
  const one = !STUFF.list && items.length > 1 && items.every(x => learnAsk_(x)) ? items[STUFF.at % items.length] : null;
  if (one) learnWords_([one]);
  s.innerHTML = signRow_()
    + (STUFF.filters.length ? '<p class="chips">' + STUFF.filters.map((x, i) => '<button type="button" data-do="unfilter" data-i="' + i + '">' + esc(chipName_(all, { field: x.field }, x.value)) + ' ×</button>').join(' ') + '</p>' : '')
    + (f ? '<p class="chips"><b>' + esc(f.label || f.field) + '</b> ' + facetValues(items, f).map(v => '<button type="button" data-do="filter" data-f="' + esc(f.field) + '" data-v="' + esc(v) + '">' + esc(chipName_(all, f, v)) + '</button>').join(' ') + '</p>' : '')
    /* the first screenful only, so a phone draws at once. because: small */
    /* a kind's typed-in record (view.js newPart_), offered where its records are. because: persons */
    + [...new Set(shown.map(x => x.kind))].map(newPart_).join('')
    + (one ? '<p class="chips">' + (STUFF.at + 1) + ' / ' + items.length + ' <button type="button" data-do="next">' + esc(text_('next')) + ' ›</button> <button type="button" data-do="list">' + esc(text_('list')) + '</button></p>' + card_(one, same)
      : shown.map(x => card_(x, same)).join(''));
}
const go = () => paint();
const DO_ = {
  'sign-guest': () => { SIGN.step = 'guest'; paint(); },
  'sign-restart': () => { SIGN.step = ''; SIGN.pin = []; paint(); },
  'sign-digit': el => signDigit_(el.dataset.d),
  signout: () => signOut_(),
  next: () => { STUFF.at++; paint(); },
  list: () => { STUFF.list = true; paint(); },
  filter: el => { STUFF.at = 0; STUFF.list = false; STUFF.filters.push({ field: el.dataset.f, value: el.dataset.v }); paint(); },
  unfilter: el => { STUFF.at = 0; STUFF.list = false; STUFF.filters.splice(Number(el.dataset.i), 1); paint(); },
  /* the child's answer, checked against the card's own key and kept on their own record when signed in (learn.js learnKeep_). because: learn */
  answer: el => { const box = document.querySelector('.ans-box[data-k="' + CSS.escape(el.dataset.k) + '"]'), x = stuffItemsBuild_().find(r => learnWire_(r) === el.dataset.k);
    if (!box || !x || !String(box.value).trim()) return; LEARN.tried[el.dataset.k] = { given: box.value, ok: learnCheck_(x, box.value) }; learnKeep_(el.dataset.k, x); paint(); },
};
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-do]'); if (el && DO_[el.dataset.do]) DO_[el.dataset.do](el); });
document.addEventListener('DOMContentLoaded', () => { paint(); load().then(kindAsks_); });
