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
/* STROKES IN HAND, per card: lists of points in 0..1000 across the surface. because: persons */
LEARN.strokes = {};
const learnLine_ = s => s.map(p => p.join(',')).join(' ');
/* THE STROKES AS SENT: `x,y x,y;x,y …` in 0..1000, short enough for one answer (settings `answerTextMax`). because: persons */
const learnInk_ = t => (LEARN.strokes[t] || []).map(learnLine_).join(';').slice(0, SHARED_SETTINGS.answerTextMax);
const learnForm_ = x => (learnAsk_(x) || {}).form || {};
/* THE DRAWN KEY (`drawn`, written by tools/lib/qgen-draw.js ofDraw), or null. because: learn */
const learnDrawKey_ = x => { const f = learnForm_(x).drawn; try { return f && x[f] ? JSON.parse(x[f]) : null; } catch (_) { return null; } };
/* THE GRID OF THE FIGURE, from its own faint lines: the first and last line each way and how many squares lie between. because: learn */
function learnGrid_(svg) {
  const vb = (String(svg).match(/viewBox="([^"]+)"/) || [])[1], V = vb ? vb.split(/\s+/).map(Number) : null;
  const xs = [], ys = [];
  (String(svg).match(/<line [^>]*stroke-opacity[^>]*>/g) || []).forEach(l => { const n = k => Number((l.match(new RegExp(k + '="([^"]+)"')) || [])[1]);
    if (n('x1') === n('x2')) xs.push(n('x1')); else if (n('y1') === n('y2')) ys.push(n('y1')); });
  if (!V || xs.length < 2 || ys.length < 2) return null; /* because: learn */
  const x0 = Math.min(...xs), sq = (Math.max(...xs) - x0) / (xs.length - 1), yb = Math.max(...ys);
  return { V, at: p => [(p[0] / 1000 * V[2] + V[0] - x0) / sq, (yb - (p[1] / 1000 * V[3] + V[1])) / sq] }; /* because: learn */
}
/* THE ONE DRAWING MARKER, on the grid in squares, half a square the tolerance: each piece of the key must be found in the strokes. because: learn */
const learnNear_ = (p, S) => Math.min(...S.map(s => Math.min(...s.map((a, i) => { const b = s[i + 1] || a, dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy,
  u = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0; return Math.hypot(a[0] + u * dx - p[0], a[1] + u * dy - p[1]); }))));
const LEARN_PIECE = {
  point: (it, S) => (it.at || []).every(p => learnNear_(p, S) <= 0.5), /* because: learn */
  /* a path of segments (`at`, no `as`): each one inked along its length */
  line: (it, S) => !it.as ? (it.at || []).every(g => [0, 0.25, 0.5, 0.75, 1].every(u => learnNear_([g[0][0] + u * (g[1][0] - g[0][0]), g[0][1] + u * (g[1][1] - g[0][1])], S) <= 0.5)) /* because: learn */
    : S.some(s => { const a = s[0], b = s[s.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < (it.min || 1)) return false;
    const off = p => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L;
    if (s.some(p => off(p) > 0.5)) return false; /* straight, not a scribble */ /* because: learn */
    if (it.as === 'direction') { const d = [it.to[2] - it.to[0], it.to[3] - it.to[1]], D = it.rel === 'perp' ? [-d[1], d[0]] : d; /* because: learn */
      const sin = Math.abs(D[0] * (b[1] - a[1]) - D[1] * (b[0] - a[0])) / (Math.hypot(D[0], D[1]) * L);
      return sin * L <= 0.5 && off(it.thru) <= 0.5; } /* because: learn */
    return (it.at || []).every(p => off(p) <= 0.5); }), /* because: learn */
};
const learnPieceKnown_ = it => it && LEARN_PIECE[it.is] && (it.is !== 'line' || !it.as || it.as === 'direction' || it.as === 'through');
/* CAN THE CODE MARK IT: a drawn key on a grid figure whose every piece the marker knows, or else a typed key. because: learn */
function learnMarkable_(x) {
  const A = learnAsk_(x), K = A && learnDrawKey_(x);
  if (!A) return false;
  if (K || x[learnForm_(x).drawn]) return !!K && (K.frame || {}).is === 'grid' && !!learnGrid_(x[learnForm_(x).figure]) && (K.pieces || []).length > 0 && K.pieces.every(learnPieceKnown_);
  return x[A.key] != null;
}
function learnDrawOk_(x, ink) {
  const K = learnDrawKey_(x), G = learnGrid_(x[learnForm_(x).figure]);
  const S = String(ink).split(';').filter(Boolean).map(s => s.split(' ').map(p => G.at(p.split(',').map(Number))));
  return S.length > 0 && K.pieces.every(it => LEARN_PIECE[it.is](it, S));
}
function learnPad_(x, t, done) {
  const F = learnForm_(x), fig = F.figure && x[F.figure] ? '<div class="ans-fig">' + learnHtml_(x[F.figure]) + '</div>' : '';
  const lines = (done != null ? String(done).split(';').filter(Boolean).map(s => s.split(' ').map(p => p.split(',').map(Number))) : LEARN.strokes[t] || [])
    .map(s => '<polyline points="' + esc(learnLine_(s)) + '"/>').join('');
  return '<div class="ans-draw' + (fig ? ' on-fig' : '') + '">' + fig + '<svg class="ans-pad" viewBox="0 0 1000 1000" preserveAspectRatio="none" role="img" aria-label="Drawing space"' /* because: learn */
    + (done != null ? '' : ' data-k="' + esc(t) + '"') + '>' + lines + '</svg></div>';
}
/* A HABIT IS ASKED, NOT TICKED (owner, 1 Dec: one mould; the person states a fact): a repeating item occurrence in hand (an last begun of its rrule,
   the cycle of an 8h repeat, the day, week, month or year of a daily, weekly, monthly or yearly repeat) is the question did-you (words.json), answered in the same
   area as a question and kept by learnKeep_ as the own fact of the person; the site stores nothing of its own. Its key is the record and the occurrence. because: persons, once */
function learnHabit_(x) {
  const K = KINDS_()[x.kind] || {}, id = x[[].concat((K.sheet || {}).id || 'id')[0]] || x.id || x.title, r = String(x.repeat || '').toLowerCase();
  if (!id || learnAsk_(x)) return null;
  const now = new Date().toISOString().slice(0, ISO_MIN_LEN), m = dkMin_(now), s = dkMin_(x.start);
  let occ = null;
  if (s != null && x.rrule) { const o = dkOccur_(x, s, m); occ = o.length ? dkIso_(o[o.length - 1]) : null; } /* because: events */
  else if (dkRep_(x)) occ = dkOn_(now.replace('T', ' ')); /* because: events */
  else if (r === 'daily') occ = now.slice(0, ISO_DAY_LEN);
  else if (r === 'weekly') { const d = new Date(now.slice(0, ISO_DAY_LEN)); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); occ = 'w' + d.toISOString().slice(0, ISO_DAY_LEN); } /* because: world:standards */
  else if (r === 'monthly') occ = now.slice(0, 'YYYY-MM'.length); /* because: world:standards */
  else if (r === 'yearly') occ = now.slice(0, 'YYYY'.length); /* because: world:standards */
  return occ ? { t: 'habit:' + x.kind + ':' + id + '@' + occ, q: text_('did-you', { what: String(x.title || x.name || '') }) } : null; /* because: persons */
}
/* A CARD'S ANSWER KEY: a question's wire id, else its habit occurrence's. because: once */
const learnKeyOf_ = x => learnWire_(x) || (learnHabit_(x) || {}).t || '';
/* THE ANSWER PART OF A CARD, ONE MOULD FOR EVERY QUESTION (owner, 1 Dec): a typing box and a drawing surface, then what was given and whether it holds. because: learn */
function learnAnswerPart_(x) {
  const A = learnAsk_(x), H = !A && learnHabit_(x), t = H ? H.t : learnWire_(x);
  if ((!A && !H) || !t) return '';
  if (H) { const tr = LEARN.tried[t], k = ' data-k="' + esc(t) + '"'; /* because: persons */
    return '<div class="ans"><p>' + esc(H.q) + '</p>' + (!tr ? '<p><input type="text" class="ans-box" aria-label="Answer"' + k + '></p>' + learnPad_(x, t)
      + '<p><button type="button" data-do="answer-clear"' + k + '>Clear</button> <button type="button" data-do="answer"' + k + '>Check</button></p>'
      : (tr.typed ? '<p>' + esc(tr.typed) + '</p>' : '') + (tr.ink ? learnPad_(x, t, tr.ink) : '')) + '</div>'; }
  /* ANSWERABLE ONLY WHOLE: a record whose words (`lib_has`: its text, its figure) are not all in hand is not yet asked. because: true-now */
  if (String(x.lib_has || '').split(/\s+/).filter(Boolean).some(f => x[f] == null || x[f] === '')) return '';
  const tr = LEARN.tried[t], k = ' data-k="' + esc(t) + '"';
  if (!tr) return '<div class="ans"><p><input type="text" class="ans-box" aria-label="Answer"' + k + '></p>' + learnPad_(x, t)
    + '<p><button type="button" data-do="answer-clear"' + k + '>Clear</button> <button type="button" data-do="answer"' + k + '>Check</button></p></div>'; /* because: learn */
  const ok = learnMarkOf_(x, tr.given, tr.ok == null ? 'sent' : tr.ok ? 'right' : 'wrong');
  return '<div class="ans">' + (tr.typed ? '<p>' + esc(tr.typed) + '</p>' : '') + (tr.ink ? learnPad_(x, t, tr.ink) : '') + '<p>' + (ok == null ? esc(text_('cant-mark-yet')) : ok ? '✓' : '✗') + '</p></div>'
    + (x[A.key] == null ? '' : '<div class="ans-key">' + learnHtml_(x[A.key]) + '</div>'); /* because: learn */
}
/* WHAT THE PRESS GAVE: the typed words and the strokes, marked by code — the drawing against the drawn key where there is one, else the words. because: learn */
function learnGiven_(el, x) {
  const t = el.dataset.k, box = document.querySelector('.ans-box[data-k="' + CSS.escape(t) + '"]'), typed = box ? String(box.value).trim() : '', ink = learnInk_(t);
  if (!typed && !ink) return null;
  const given = [typed, ink].filter(Boolean).join('\n'); /* because: learn */
  return { typed, ink, given, ok: learnMarkOf_(x, given, 'sent') }; /* because: learn */
}
/* A GIVEN ANSWER MARKED BY CODE, never by a person: a stored verdict stands, but one kept unmarked (`sent`) is marked on read once a marker
   for its key exists; null while none does — no verdict is made up. The answer is `typed\nink`, as learnGiven_ sends it. because: true-now, learn */
function learnMarkOf_(x, given, verdict) {
  if (verdict === 'right' || verdict === 'wrong') return verdict === 'right';
  if (!learnMarkable_(x)) return null;
  const g = String(given || ''), ink = g.split('\n').pop();
  return learnDrawKey_(x) ? /^\d+,\d+/.test(ink) && learnDrawOk_(x, ink) : !!g.trim() && learnCheck_(x, g.split('\n')[0]);
}
/* A FINGERTIP OR PEN ON THE SURFACE: each press a stroke, drawn as it goes, kept across repaints. because: persons */
let learnPen_ = null;
document.addEventListener('pointerdown', e => { const pad = e.target.closest && e.target.closest('.ans-pad[data-k]'); if (!pad) return;
  e.preventDefault(); const t = pad.dataset.k, s = []; (LEARN.strokes[t] = LEARN.strokes[t] || []).push(s);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); pad.appendChild(line);
  learnPen_ = { pad, s, line, id: e.pointerId }; try { pad.setPointerCapture(e.pointerId); } catch (_) { /* none */ } learnPenAt_(e); });
const learnPenAt_ = e => { const P = learnPen_; if (!P || e.pointerId !== P.id) return; const r = P.pad.getBoundingClientRect(); if (!r.width || !r.height) return;
  P.s.push([Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * 1000), Math.round(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * 1000)]); /* because: learn */
  P.line.setAttribute('points', learnLine_(P.s)); };
document.addEventListener('pointermove', e => { if (learnPen_) { e.preventDefault(); learnPenAt_(e); } }, { passive: false });
['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { if (learnPen_ && e.pointerId === learnPen_.id) learnPen_ = null; })); /* because: learn */
/* AN ANSWER KEPT ON THE PERSON'S OWN RECORD (`persons`: what is known about a person belongs to them): signed in, one press is one row of
   their submissions (the backend's `submitAnswer`, read back by them, those who look after them, those who teach them, and the admins); a guest's answer stays in the page. because: persons */
function learnKeep_(t, x) {
  const tr = LEARN.tried[t];
  if (!USER || !USER.personId || !tr) return;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8).padEnd(3, '0'); /* the backend's SUBMISSION_ID shape. because: once */
  api({ action: 'submitAnswer', personId: USER.personId, sent: Date.now(),
    items: [{ id, key: t, answer: tr.given, verdict: tr.ok == null ? 'sent' : tr.ok ? 'right' : 'wrong', at: Date.now(), label: x.name || x.title || t }] }).catch(() => null); /* because: persons */
}
