/* @family. — js/learn.js THE LIBRARY AND THE QUESTIONS AS KINDS (owner, 1 Dec: the one axiom, `learn`). The papers, the textbooks and the
   questions are records like any other, drawn by the one view rule (view.js) and the one access rule (access.js); nothing here draws a screen.
   Where they come from is each kind's own fact (kinds.json `sheet.lib`): the index (question `slices`, built by tools/split-library.js) when
   the viewer is first shown anything, a slice of questions once the cards left in view fit in the bytes of one slice, and the words of a record
   (`lib_has`) only when its card is on the screen. because: learn */
const LEARN = { asked: false, index: null, books: [], slices: {}, words: {}, flying: new Set(), tried: {} };
const libOf_ = k => (((KINDS_()[k] || {}).sheet || {}).lib || {});
/* THE KIND THAT OWNS A FILE OF THE INDEX: the kind whose lib `name` is that file's key (index.slim). because: derived */
const libKindNamed_ = name => Object.keys(KINDS_()).find(k => libOf_(k).name === name);
const learnGet_ = f => fetch(f + (window.LOAD ? '?t=' + window.LOAD : '')).then(r => (r.ok ? r.json() : null)).catch(() => null);
/* THE INDEX AND THE BOOKS, once a visit. because: small */
function learnLoad_() {
  const f = libOf_('question').slices;
  if (LEARN.asked || !f) return;
  LEARN.asked = true;
  learnGet_(f).then(ix => {
    LEARN.index = ix || null;
    const slim = (ix && ix.slim) || {};
    return Promise.all(Object.keys(slim).map(n => learnGet_(slim[n]).then(rows => { const k = libKindNamed_(n);
      if (k && Array.isArray(rows)) LEARN.books = LEARN.books.concat(rows.map(r => Object.assign({}, r, { kind: k }))); })));
  }).then(() => paint());
}
/* A ROW'S ID ON THE WIRE: its kind's prefix and its key columns joined by `#` (the backend's libIdOf_), or the row it is the same as. because: once */
const learnWire_ = x => { const L = libOf_(x.kind); if (!L.prefix) return '';
  return L.prefix + ':' + (x.same_as || [].concat(L.key || []).map(c => String(x[c] == null ? '' : x[c])).join('#')); };
/* A QUESTION WITH ITS PAPER'S CARD (kinds.json question `joined`): each joined field the question does not hold itself; null is none. because: once */
function learnJoin_(r, card) {
  const J = libOf_('question').joined || {}, o = Object.assign({}, r);
  if (card) (J.fields || []).forEach(f => { if (o[f] === undefined && card[f] != null) o[f] = card[f]; });
  Object.keys(o).forEach(f => { if (o[f] === null) delete o[f]; });
  return o;
}
/* EVERY LEARNING RECORD HELD SO FAR: the papers, the books, the questions of each slice in hand, each with its words if they came. because: derived */
function learnRows_() {
  const ix = LEARN.index;
  if (!ix) return [];
  const J = libOf_('question').joined || {}, cards = new Map((ix.cards || []).map(c => [c[J.by], c]));
  const on = r => String(r.active) !== 'False'; /* because: learn */
  const out = (ix.cards || []).filter(on).map(c => Object.assign({}, c, { kind: J.kind }));
  LEARN.books.filter(on).forEach(r => out.push(r));
  Object.values(LEARN.slices).forEach(s => (s.rows || []).forEach(r => { if (on(r) && KINDS_()[r.kind]) out.push(learnJoin_(r, cards.get(r[J.by]))); }));
  return out.map(x => Object.assign(x, LEARN.words[learnWire_(x)] || {}));
}
/* THE SLICES THE CARDS LEFT IN VIEW NEED, fetched once they fit in the largest one's bytes (never more at once than one slice). because: small */
function learnWant_(items) {
  const ix = LEARN.index;
  if (!ix || !ix.at) return;
  const want = [...new Set(items.map(x => ix.at[x.paper_id]).filter(i => i != null))].filter(i => !LEARN.slices[i]);
  const big = Math.max(0, ...(ix.slices || []).map(s => s.bytes)), sum = want.reduce((a, i) => a + ix.slices[i].bytes, 0);
  if (!want.length || sum > big) return;
  want.forEach(i => { LEARN.slices[i] = { rows: [] }; learnGet_(ix.slices[i].file).then(d => { LEARN.slices[i] = d || { rows: [] }; paint(); }); });
}
/* THE WORDS OF THE CARDS ON SCREEN: a generated set's from its public file (index.gen), the rest asked of the backend, one kind a call. because: small */
function learnWords_(shown) {
  const ix = LEARN.index || {}, need = shown.filter(x => String(x.lib_has || '').trim() && learnWire_(x) && !LEARN.words[learnWire_(x)] && !LEARN.flying.has(learnWire_(x)));
  const got = (ids, items) => { ids.forEach(t => { LEARN.flying.delete(t); LEARN.words[t] = (items || {})[t] || {}; }); paint(); };
  const ask = [];
  need.forEach(x => { const t = learnWire_(x); LEARN.flying.add(t); const g = (ix.gen || {})[x.paper_id];
    if (g) learnGet_(g).then(w => got([t], { [t]: (w || {})[x.row_id] })); else ask.push(t); });
  [...new Set(ask.map(t => t.split(':')[0]))].forEach(pre => {
    const ids = ask.filter(t => t.split(':')[0] === pre), kind = Object.keys(KINDS_()).find(k => libOf_(k).prefix === pre);
    api({ action: 'item', door: 'get', kind, ids }).then(d => got(ids, d && d.items)).catch(() => got(ids, {}));
  });
}
/* ANSWERING (kinds.json question `answer`): the child's words against the stored key, tags and case and spacing aside. because: learn */
const learnAsk_ = x => (KINDS_()[x.kind] || {}).answer || null;
const learnPlain_ = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').toLowerCase().replace(/[\s.]+/g, ' ').trim(); /* because: learn */
function learnCheck_(x, given) {
  const A = learnAsk_(x);
  const keys = [x[A.key]].concat(String(x[A.accept] == null ? '' : x[A.accept]).split(A.or)).map(learnPlain_).filter(Boolean);
  return keys.indexOf(learnPlain_(given)) !== -1;
}
/* A RECORD'S OWN HTML, without what could run: no script, frame or handler. because: lawful */
function learnHtml_(h) {
  const t = document.createElement('template');
  t.innerHTML = String(h || '');
  t.content.querySelectorAll('script,iframe,object,embed,style,link,meta').forEach(n => n.remove());
  t.content.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
  return t.innerHTML;
}
/* THE ANSWER PART OF A CARD: the field to fill, then what was given and whether it holds. because: learn */
function learnAnswerPart_(x) {
  const A = learnAsk_(x), t = learnWire_(x);
  if (!A || x[A.key] == null || !t) return '';
  /* ANSWERABLE ONLY WHOLE: a record whose words (`lib_has`: its text, its figure) are not all in hand is not yet asked. because: true-now */
  if (String(x.lib_has || '').split(/\s+/).filter(Boolean).some(f => x[f] == null || x[f] === '')) return '';
  const tr = LEARN.tried[t];
  if (!tr) return '<p class="ans"><input type="text" class="ans-box" aria-label="Answer" data-k="' + esc(t) + '"> <button type="button" data-do="answer" data-k="' + esc(t) + '">Check</button></p>'; /* because: learn */
  return '<p class="ans">' + esc(tr.given) + ' ' + (tr.ok ? '✓' : '✗') + '</p><div class="ans-key">' + learnHtml_(x[A.key]) + '</div>'; /* because: learn */
}
/* A TYPED ANSWER KEPT ON THE PERSON'S OWN RECORD (`persons`: what is known about a person belongs to them): signed in, one press is one row of
   their submissions (the backend's `submitAnswer`, read back by them, those who look after them, those who teach them, and the admins); a guest's answer stays in the page. because: persons */
function learnKeep_(t, x) {
  const tr = LEARN.tried[t];
  if (!USER || !USER.personId || !tr) return;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8).padEnd(3, '0'); /* the backend's SUBMISSION_ID shape. because: once */
  api({ action: 'submitAnswer', personId: USER.personId, sent: Date.now(),
    items: [{ id, key: t, answer: tr.given, verdict: tr.ok ? 'right' : 'wrong', at: Date.now(), label: x.name || x.title || t }] }).catch(() => null); /* because: persons */
}
