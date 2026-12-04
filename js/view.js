/* @family. — js/view.js THE ONE VIEW RULE (root plan, 1 Dec): every menu is Find's one question, asked by `nextFacet` — the field that best
   splits what is left, its answers by share — and every record's card part not drawn by its kind is its field, shown as `sees_` allows
   (access.js). Names come from the schema and words. because: word:derive (least work: a copy is work that helps nobody) */

/* THE NEXT QUESTION, or nothing — ONE PRINCIPLE (owner, 24 Nov): GENERAL BEFORE SPECIFIC. The first facet in the door's one fixed order (facetOrder_) that splits the list. */
function nextFacet(items) {
  const asked = STUFF.filters.map(f => f.field);
  /* NO FIXED DOOR STEP (owner, 30 Nov): the doors are a question like any other, asked when the rule picks them. */
  /* ONE NEXT QUESTION, THE ONE THAT SPLITS WHAT IS LEFT MOST (owner, 30 Nov): the entropy of its answers over the remaining cards, per answer
     the eye must read (bits / chips: seventy question numbers carry more bits than practice-or-paper, but each chip says far less).
     A question must apply to every card left (year, month, day, sub-part wait until past papers are chosen) and have two answers or more;
     only when none applies to all is the best-covered one asked, its entropy weighted by how many cards it covers. facetOrder_ breaks a tie. */
  /* A FINER QUESTION WAITS FOR THE ONE IT NESTS IN (rule 2, counted on what is left): B nests in A when each B answer sits inside one A answer
     and A has fewer answers, so Learning is asked before Questions and a strand before its sub-topics; entropy chooses among the rest. */
  const wt = writingWeights_(items), whole = wt.reduce((a, b) => a + b, 0);
  /* the first, middle and last card are tried before the whole list. because: should.now */
  const live = [], probe = [0, items.length >> 1, items.length - 1].map(i => items[i]).filter(Boolean);
  const scan = full => facetOrder_().forEach((facet, rank) => {
    if (asked.indexOf(facet.field) !== -1 || live.some(c => c.facet === facet)) return;
    /* a facet that must answer every card is tried on three first: most fail there, and the long count is spared (a phone's main thread) */
    if (!full && probe.some(x => !facetOwn_(facet, x).length)) return;
    /* COUNTED IN THINGS, NOT CARDS (517, owner 1 Dec): a writing's verses weigh one writing between them (writingWeights_), so the Bible's verses do not pick the first question. */
    const n = new Map(), per = []; let covered = 0, k = 0;
    /* because: word:derive (least work: code does it, not a person) */
    for (const x of items) { const l = [...new Set(facetOwn_(facet, x).map(spellKey_))], w = wt[k++]; per.push(l); if (!l.length) continue; covered += w; l.forEach(v => n.set(v, (n.get(v) || 0) + w)); }
    /* A QUESTION ONLY WHERE IT SPLITS: it sorts more than one card. because: should.now+persons */
    if (n.size < 2 || covered < 2 || facetWhy_(items, facet) || !facetValues(items, facet).length) return;
    let h = 0; n.forEach(c => { const p = c / covered; h -= p * Math.log2(p); });
    if (!full && Math.abs(covered - whole) > 1e-6) return;
    live.push({ facet, rank, per, size: n.size, covered, h });
  });
  const things = c => /[a-z]Ids?$/.test(c.facet.field); /* see WHAT IT IS FOR BEFORE WHICH ONE, below. because: persons */
  scan(false);
  if (!live.some(c => !things(c))) scan(true);
  const nests = (B, A) => { if (A.size >= B.size) return false; const up = new Map();
    for (let i = 0; i < items.length; i++) { if (!B.per[i].length) continue; if (A.per[i].length !== 1) return false;
      for (const v of B.per[i]) { if (up.has(v) && up.get(v) !== A.per[i][0]) return false; up.set(v, A.per[i][0]); } }
    return up.size > 0; };
  /* WHAT IT IS FOR BEFORE WHICH ONE (owner, 3 Dec: topic before paper): a facet answered by records (its field names an id: paperId) waits
     while any facet of words (a topic, a level) still splits; a person chooses what to learn, and a paper is a thing made for that end,
     so it is chosen after it. because: persons (a thing belongs with the end it was made for) */
  const words = live.filter(c => !things(c)), pool = words.length ? words : live;
  const best = { all: null, some: null };
  pool.filter(B => !pool.some(A => A !== B && nests(B, A))).forEach(c => {
    const all = Math.abs(c.covered - whole) < 1e-6, score = (all ? c.h : c.h * c.covered / whole) / c.size, slot = all ? 'all' : 'some';
    if (!best[slot] || score > best[slot].score + 1e-9) best[slot] = { facet: c.facet, score };
  });
  if (best.all) return best.all.facet;
  if (best.some) return best.some.facet;
  return null;
}

/* ANY OTHER PART IS A FIELD (the one card rule, docs/root-plan.md): its value as a line, in plain words, if the viewer may see it (`sees_`, access.js).
   THE SCHEMA SAYS HOW (task, 1 Dec): a yes/no, an id or an internal key (a name ending Id/Ids, or a leading _) is the machine's, never a line;
   a field's name is its words.json `field-<name>`, else its own name in words; a sum in pence (its schema `unit`, else a name ending Pence) is
   money in the settings' currency (fmtMoney_); a date or moment is said in the place's locale (Intl, locale_). because: world:standards */
const fieldDef_ = (k, p) => ((((KINDS_()[k] || {}).list || {}).fields) || []).find(d => d.f === p) || {};
const fieldInner_ = p => /^_|(^id|Ids?)$/.test(p);
/* A MACHINE'S VALUE IS NEVER A LINE (least-noticing): an id-like name (…_id, kind), a yes/no spelled as words, a hash, a width×height, a dotted
   code (dfe.ma.g…), a hyphen slug (phys-forces), a code:ref (aqa-8700:P1Q1), or a list of field names (the record's or any schema's) — known by the name's and the value's shape, never a field list. because: word:notice (a person can notice only a few things at once) */
const fieldMachine_ = (p, v, r) => { const s = String(v).trim();
  return /(^|_)ids?$|^kind$/i.test(p) || /[a-z]Ids?$/.test(p) || /^(true|false)$/i.test(s) || /^[0-9a-f]{8,}$/i.test(s) || /^\d+x\d+$/.test(s)
    || /^[a-z]+(\.[a-z0-9-]+){2,}(\s+[a-z]+(\.[a-z0-9-]+){2,})*$/.test(s) || (!!r && s.split(/\s+/).every(w => w in r))
    || /^[a-z0-9]+(-[a-z0-9]+)+([,\s]+[a-z0-9]+(-[a-z0-9]+)+)*$/.test(s) || /^[a-z0-9-]+:[^\s:]+([,\s]+[a-z0-9-]+:[^\s:]+)*$/i.test(s)
    || (/^[a-z_]+([,\s]+[a-z_]+)*$/.test(s) && s.split(/[,\s]+/).some(w => fieldNames_().has(w) || (!!r && w in r && w !== p))); };
/* Every field name any kind's schema declares: a value that is only these names ("html lead answer") lists fields, a machine's note. */
let fieldNames__ = null;
const fieldNames_ = () => fieldNames__ || (fieldNames__ = new Set(Object.values(KINDS_()).flatMap(d => (((d || {}).list || {}).fields || []).map(f => f.f)).filter(Boolean)));
const fieldUnit_ = (k, p) => fieldDef_(k, p).unit || (/Pence$/.test(p) ? 'pence' : '');
const fieldWords_ = (k, p) => { const w = typeof WORDS_FILE === 'object' && WORDS_FILE['field-' + p]; if (typeof w === 'string') return w;
  const s = String(p).replace(fieldUnit_(k, p) === 'pence' ? /Pence$/ : /$^/, '').replace(/_/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().trim();
  return s.charAt(0).toUpperCase() + s.slice(1); };
const fieldSay_ = (k, p, v) => {
  if (fieldUnit_(k, p) === 'pence' && v !== '' && !isNaN(v)) return fmtMoney_(Number(v) / Math.pow(10, minorUnit_())); /* because: world:standards */
  /* a date the records hold day-first (dd/mm/yyyy, the sheets' own) is the same date, written the one way. because: persons+world:cldr (a person reads best in their own language) */
  const dm = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(v).trim());
  const m = dm ? [, dm[3], ('0' + dm[2]).slice(-2), ('0' + dm[1]).slice(-2)] : /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(String(v));
  if (!m) return String(v);
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)));
  return fmtWhen_(d, Object.assign({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }, m[4] ? { hour: '2-digit', minute: '2-digit' } : {})); }; /* because: world:standards */
const fieldPart_ = p => (r, live, k) => { const v = r && r[p]; return v == null || v === '' || typeof v === 'boolean' || fieldInner_(p) || fieldMachine_(p, v, r) || fieldDef_(k, p).type === 'flag'
  || (Array.isArray(v) && !v.length) || fieldNested_(v) || !sees_(Object.assign({}, r, { kind: k }), p) ? null
  : { type: 'text', text: fieldWords_(k, p) + ': ' + (Array.isArray(v) ? v.map(x => fieldSay_(k, p, x)).join(', ') : fieldSay_(k, p, v)) }; };

/* A NESTED VALUE IS ITS OWN PILLS (form: each named thing a pill saying itself): an object's fields, and each object in a list, drawn by the
   same rule as the record's own (ids, machines and, to a child, prices never), so no pill says "[object Object]", "null" or JSON. because: site.form+should.word */
const fieldNested_ = v => v != null && typeof v === 'object' && (!Array.isArray(v) || v.some(x => x != null && typeof x === 'object'));
const fieldParts_ = (p, r, k) => { const v = r && r[p];
  if (!fieldNested_(v) || fieldInner_(p) || !sees_(Object.assign({}, r, { kind: k }), p)) { const b = fieldPart_(p)(r, null, k); return b ? [b] : []; }
  return [].concat(v).filter(x => x != null && x !== '').flatMap(x => typeof x === 'object' && !Array.isArray(x)
    ? Object.keys(x).flatMap(q => fieldParts_(q, Object.assign({}, x, { kind: k }), k))
    : fieldParts_(p, Object.assign({}, r, { [p]: x }), k)); };

/* A KIND'S OWN ROWS, ASKED (kinds.json `ask.from`): each ask's answer followed down its `path` (a string on the way is read as JSON, a list is
   opened), else — refused — the same `mine` path on the viewer's own record; the rows land as DATA[<kind>s], drawn like any kind's. Signed in only. because: persons (what is known about a person is shown only to them and those who look after them) */
const askPath_ = (v, path) => (path || []).reduce((vs, p) => [].concat(...vs.map(x => { if (typeof x === 'string') { try { x = JSON.parse(x); } catch (e) { return []; } }
  const y = x && typeof x === 'object' ? x[p] : null; return y == null ? [] : Array.isArray(y) ? y : [y]; })), [v]);
const KIND_ASKED_ = {};
/* `flat` (kinds.json): the rows read as tasks with no parts (js/shared-time.js dkFlat_). EACH ASK'S WHOLE ANSWER, by its action (the Docket's readings read the plans and cycle of the cell it sent). because: word:derive (least work: a copy is work that helps nobody) */
const KIND_ANSWER_ = {};
function kindAsks_() {
  if (!USER) return Promise.resolve();
  const K = (typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {}, mine = a => (a.mine ? askPath_(USER, a.mine) : []);
  return Promise.all(Object.keys(K).filter(k => K[k].ask).map(k => Promise.all([].concat(K[k].ask.from || []).map(a =>
    api(Object.assign({ action: a.action, personId: USER.personId || '' }, a.body || {})).then(d => (d && (d.success || d.ok) ? (KIND_ANSWER_[a.action] = d, askPath_(d, a.path)) : mine(a))).catch(() => mine(a)).then(r => (a.flat ? dkFlat_(r) : r))))
    .then(ls => { DATA[k + 's'] = KIND_ASKED_[k] = [].concat(...ls).filter(r => r && typeof r === 'object'); }))).then(() => { kindMake_(); paint(); });
}
/* A KIND'S ROWS READ FROM THE PAYLOAD (kinds.json `rows`): the map at `from` opened level by level, each level's key kept as the named field of
   `open`; each row wears the fields `take` of the record whose wire id (learn.js learnWire_) is its `of.field`, while that record is in hand —
   worked out on each draw, never stored. because: word:derive (least work: a copy is work that helps nobody) */
function kindRows_(R) {
  let at = [[askPath_(DATA, R.from)[0], {}]]; /* because: word:derive (least work: a copy is work that helps nobody) */
  (R.open || []).forEach(f => { at = [].concat(...at.map(([v, o]) => (v && typeof v === 'object' ? Object.keys(v).map(n => [v[n], Object.assign({}, o, { [f]: n })]) : []))); });
  const nm = R.named ? Object.assign({}, R.named, { map: askPath_(DATA, R.named.from)[0] }) : null;
  const of = R.of || {}, by = of.field ? new Map(learnRows_().map(x => [learnWire_(x), x])) : new Map();
  return at.filter(([v]) => v && typeof v === 'object').map(([v, o]) => { const r = Object.assign({}, v, o), x = by.get(r[of.field]);
    (of.take || []).forEach(f => { if (x && x[f] != null && r[f] == null) r[f] = x[f]; });
    /* `named`: the field `as` read from the map at `from` by this row's `field` (whose answer it is, as the backend names them to this viewer). because: persons (what is known about a person is shown only to them and those who look after them) */
    if (nm && r[nm.as] == null && nm.map && nm.map[r[nm.field]] != null) r[nm.as] = nm.map[r[nm.field]]; return r; });
}
/* A RECORD'S TIME (kinds.json `order`: its first field that holds one); a list of times gives its next from now, else its last. because: word:time (things are in a place at a time, and change takes time) */
function timeOf_(x) {
  const now = new Date().toISOString().slice(0, 'YYYY-MM-DDTHH:MM'.length), K = ((typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {})[x && x.kind] || {};
  for (const f of [].concat(K.order || [])) { const v = x[f];
    if (Array.isArray(v) && v.length) { const s = v.map(String).sort(); return s.find(t => t >= now) || s[s.length - 1]; }
    if (v != null && v !== '' && typeof v !== 'object') return String(v); }
  return '';
}
/* IN TIME: a timed record before an untimed one, the timed by their time. because: word:time (things are in a place at a time, and change takes time) */
const byTime_ = (a, b) => { const x = timeOf_(a), y = timeOf_(b); return x && y ? (x < y ? -1 : x > y ? 1 : 0) : x ? -1 : y ? 1 : 0; };
/* A KIND'S ACTS (kinds.json `do`): on a record that has its `when` field and not its `unless`, for a viewer who `may_` its `who`, a form whose
   inputs are its `ask`, shown on the record once it is chosen (shell.js card_), (a `from` kind's records as choices), sent as its `action` with the record's `send` fields and its fixed `set`; the kind's rows asked again. because: persons */
const ACT_ROWS_ = {}, ACT_POOLS_ = {};
/* A RECORD'S PROPER NAME (its name, title or handle), never its id: one word, one sense. because: word:name */
const nameOf_ = r => r.name || r.title || r.handle || '';
/* A CHOICE AMONG RECORDS: the same chip row as Find, each a word to tap; the chosen one alone, filled; tapped again it is not chosen; the hidden box carries its value. because: word:choice */
function actChips_(key, q, v) {
  const pool = ACT_POOLS_[key + ':' + q.f] || [], on = pool.find(r => String(r[q.value]) === String(v)), b = r => ' data-act-key="' + esc(key) + '" data-f="' + esc(q.f) + '" data-v="' + esc(r ? r[q.value] : '') + '"';
  return '<p class="chips" data-chips="' + esc(q.f) + '"><input type="hidden" name="' + esc(q.f) + '" value="' + esc(on ? on[q.value] : '') + '">'
    + (on ? '<button type="button" data-choose aria-pressed="true"' + b(null) + '>' + esc(nameOf_(on)) + '</button>'
      : pool.map(r => '<button type="button" data-choose' + b(r) + '>' + esc(nameOf_(r)) + '</button>').join(' ')) + '</p>';
}
document.addEventListener('click', e => {
  const t = e.target && e.target.closest && e.target.closest('[data-choose]'), row = t && t.closest('[data-chips]'), x = t && ACT_ROWS_[t.dataset.actKey];
  if (!row || !x) return;
  const a = [].concat((ITEM_KINDS.kinds[x.kind] || {}).do || [])[Number(row.closest('form').dataset.i)], q = (a.ask || []).find(q => q.f === t.dataset.f);
  if (q) row.outerHTML = actChips_(t.dataset.actKey, q, t.dataset.v);
});
/* AN ACTION (form, owner 3 Dec: Book, Cancel, Check, Save, Did and a new record change the world once): its pill sits beside the thing it
   acts on, in a row of its own kept out of the path and next-choice rows (data-acts: shell.js oneRow_ never joins it to them); what the
   site then says (…, Saved, or the error) is the one pill after it. because: site.form */
const actPill_ = label => '<p class="chips" data-acts><button type="submit">' + esc(label) + '</button> <output></output></p>';
function actsPart_(x) {
  const K = ((typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {})[x.kind] || {};
  return [].concat(K.do || []).map((a, i) => {
    if (!USER || !x[a.when] || [].concat(a.unless || []).some(f => x[f]) || (a.who && !may_(a.who))) return '';
    const key = x.kind + ':' + i + ':' + (x.id || x.title); ACT_ROWS_[key] = x;
    const field = q => { const pool = q.from ? stuffItemsBuild_().filter(r => r.kind === q.from && r[q.value] && nameOf_(r)) : [];
      return pool.length ? (ACT_POOLS_[key + ':' + q.f] = pool, actChips_(key, q, '')) : '<label>' + esc(q.label || q.f) + ' <input name="' + esc(q.f) + '" type="' + esc(q.input || 'text') + '"></label>'; };
    return '<form class="act" data-act="' + esc(key) + '" data-i="' + i + '">'
      + (a.ask || []).map(field).join(' ') + actPill_(a.label || a.action) + '</form>';
  }).join('');
}
/* ONE REPLY PILL (owner, 4 Dec): every answer the site gives to a thing a person sent (waiting, saved, refused, not
   saved) is shown by this one function, in the pill, in words from the word list; the backend's answer is saved when it says ok or success.
   because: should.oneway+should.word */
/* choices:reply */
function reply_(out, sent, then) {
  out.className = 'pill'; out.textContent = '…';
  return sent.then(d => { const ok = !!(d && (d.ok || d.success)); out.textContent = ok ? text_('saved') : String((d && d.error) || text_('not-saved')); if (ok && then) then(d); })
    .catch(() => { out.textContent = text_('not-saved'); });
}
document.addEventListener('submit', e => {
  const form = e.target, x = form && form.dataset && ACT_ROWS_[form.dataset.act];
  if (!x) return;
  e.preventDefault();
  const a = [].concat((ITEM_KINDS.kinds[x.kind] || {}).do || [])[Number(form.dataset.i)], body = { action: a.action, personId: USER.personId || '' }, out = form.querySelector('output');
  Object.assign(body, a.set || {});
  Object.keys(a.send || {}).forEach(k => { body[k] = x[a.send[k]]; });
  (a.ask || []).forEach(q => { const v = form.elements[q.f] && String(form.elements[q.f].value).trim(); if (v) body[q.f] = v; });
  reply_(out, api(body), () => kindAsks_());
});
/* A KIND MADE FROM OTHERS (kinds.json `make`): each row of a named kind that has its `when` field becomes this kind's row, its fields
   copied by `map` (this field: that one) and `set`, after the kind's own asked rows; nothing is stored twice. because: word:derive (least work: a copy is work that helps nobody) */
function kindMake_() {
  const K = (typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {}, rows = k => DATA[k + 's'] || DATA[(K[k].sheet || {}).tab] || [];
  Object.keys(K).filter(k => K[k].make).forEach(k => { DATA[k + 's'] = [].concat(KIND_ASKED_[k] || [], ...[].concat(K[k].make).map(m => (K[m.kind] ? [].concat(rows(m.kind)) : [])
    .filter(r => r && r[m.when]).map((r, i) => Object.assign({ id: m.kind + '-' + (r.id || r[[].concat((K[m.kind].sheet || {}).id || [])[0]] || i) }, m.set || {}, /* its own key, so each is chosen alone. because: should.word */ ...Object.keys(m.map || {}).map(f => (r[m.map[f]] != null ? { [f]: r[m.map[f]] } : {})))))); });
}
/* A NEW RECORD TYPED IN (kinds.json `new`, task 1 Dec): a kind kept in the items store (its `sheet`) offers, to a viewer who `may_` its `who`,
   a choice that shows its `ask` inputs, sent as the one action \`item\` (mode write) with a fresh id; a `unit: pence` input is typed in the currency's
   whole units. The writer is its person (items.gs itemWrite_). because: persons */
function newPart_(k) {
  const K = KINDS_()[k] || {}, a = K.new;
  if (!USER || !a || !K.sheet || (a.who && !may_(a.who))) return '';
  /* CHOSEN, NOT OPENED: its label is a choice; chosen, it is a filled pill (tapped again, not chosen) and its form follows. because: word:choice */
  if (STUFF.make !== k) return '<p class="chips" data-acts><button type="button" data-do="make" data-k="' + esc(k) + '">' + esc(a.label) + '</button></p>';
  return '<p class="chips" data-acts><button type="button" data-do="unmake" aria-pressed="true">' + esc(a.label) + '</button></p><form class="act" data-new="' + esc(k) + '">' + (a.ask || []).map(q => '<label>' + esc(q.label || q.f)
    + ' <input name="' + esc(q.f) + '" type="' + esc(q.input || 'text') + '"' + (q.unit === 'pence' ? ' step="any"' : '') + '></label>').join(' ')
    + actPill_(a.label) + '</form>';
}
document.addEventListener('submit', e => {
  const form = e.target, k = form && form.dataset && form.dataset.new, K = k && KINDS_()[k];
  if (!K) return;
  e.preventDefault();
  const item = { [[].concat(K.sheet.id)[0]]: newId_(K.new.idPrefix) }, out = form.querySelector('output'); /* because: persons (a person means things by marks) */
  (K.new.ask || []).forEach(q => { const v = String(form.elements[q.f].value).trim(); if (v) item[q.f] = q.unit === 'pence' ? String(Math.round(Number(v) * Math.pow(10, minorUnit_()))) : v; });
  reply_(out, api({ action: 'item', mode: 'write', kind: k, item }), () => { form.reset(); kindAsks_(); });
});
/* A CARD SERVES ITS KIND'S END, AND NOTHING MORE ON ITS FACE (least-noticing): its heading, and for a kind with time (its `order`, or a field
   the schema types date, time or moment) the next actual occurrences, worked from the rule; every other field waits behind a tap. A field
   the occurrences are worked from (RFC 5545's words) is never a line: the events are said, not the rule. because: word:notice (a person can notice only a few things at once) */
/* the heading is the kind's first needed field (`list.need`), else the record's proper name; a field is part of the rule by its schema (`rule`). */
const cardHead_ = x => { const n = (((KINDS_()[x.kind] || {}).list || {}).need || [])[0]; return n && x[n] ? n : x.name ? 'name' : x.title ? 'title' : x.full_name ? 'full_name' : 'id'; }; /* because: word:word (the site uses each word in one sense only) */
const cardRule_ = k => ((((KINDS_()[k] || {}).list || {}).fields) || []).filter(d => d.rule).map(d => d.f); /* because: word:time (things are in a place at a time, and change takes time) */
const cardTimes_ = k => { const K = KINDS_()[k] || {}; /* because: word:time (things are in a place at a time, and change takes time) */
  return [].concat(K.order || [], (((K.list || {}).fields) || []).filter(d => /^(date|time|moment)$/.test(d.type)).map(d => d.f)); };
/* THE NEXT OCCURRENCES of a timed record, in time order (from now): a rule's events (shared.js dkOccur_), a daily HH:MM its next today or
   tomorrow, a date or list of dates its next ones; else its last. The two next are shown (now, and what follows). because: word:time (things are in a place at a time, and change takes time) */
const CARD_NEXT_ = 2; /* because: word:time (things are in a place at a time, and change takes time) */
function cardNext_(x) {
  const now = dkMin_(new Date().toISOString().slice(0, ISO_MIN_LEN)), day = DK_DAY_MIN, d0 = Math.floor(now / day) * day, got = [];
  if (x.start != null) dkOccur_(x, now, now + 400 * day).forEach(m => got.push(m)); /* because: word:time (things are in a place at a time, and change takes time) */
  else cardTimes_(x.kind).forEach(f => [].concat(x[f] == null ? [] : x[f]).forEach(v => { const hm = /^(\d\d):(\d\d)$/.exec(String(v)); /* because: world:standards */
    const m = hm ? d0 + +hm[1] * 60 + +hm[2] : dkMin_(v); if (m != null) got.push(hm && m < now ? m + day : m); })); /* because: world:standards */
  const s = [...new Set(got)].sort((a, b) => a - b), next = s.filter(m => m >= now); /* because: word:time (things are in a place at a time, and change takes time) */
  return (next.length ? next : s.slice(-1)).slice(0, CARD_NEXT_).map(m => ({ m, today: Math.floor(m / day) === Math.floor(now / day) }));
}
const cardWhen_ = o => fmtWhen_(o.m * 6e4, Object.assign({ hour: '2-digit', minute: '2-digit', timeZone: 'UTC' },
  o.today ? {} : { weekday: 'short', day: 'numeric', month: 'short' })); /* because: world:standards */
/* THE FACE: the heading and its times (`· 14:00`); THE REST: every other field, as `fieldPart_` draws it, the heading's and the rule's never. */
/* WHAT IS THE SAME ON EVERY CARD IN VIEW CARRIES NOTHING (least-noticing): those fields are dropped from each card (the chips already say them),
   and a card whose heading is one of them is titled by the shortest field that differs, as `fieldPart_` says it (Question: 3). because: word:notice (a person can notice only a few things at once) */
const cardSame_ = xs => { if (xs.length < 2) return [];
  return Object.keys(xs[0]).filter(p => xs[0][p] != null && typeof xs[0][p] !== 'object' && xs.every(x => String(x[p]) === String(xs[0][p]))); };
/* NO TWO SIBLINGS SAY ONE NAME (owner, 3 Dec: Hiring was a row of identical Lesson pills): cards in view whose headings are alike are each
   named further by what tells them apart, who, what and when, the fields that differ among them, as `fieldPart_` says them (never a price:
   a price is no name). Set by paint for the cards it draws. because: should.word (each word in one sense only: a thing's own word) */
let CARD_TWINS_ = new Map();
const cardTwins_ = (xs, head) => { const by = new Map(), out = new Map();
  xs.forEach(x => { const h = head(x); by.set(h, (by.get(h) || []).concat([x])); });
  by.forEach((g, h) => { if (g.length < 2) return; /* one alone is its own name. because: should.word (each word in one sense only: a thing's own word) */
    const ps = [...new Set([].concat(...g.map(x => Object.keys(x))))].filter(p => fieldDef_(g[0].kind, p).unit !== 'pence' && !/pence$/i.test(p)
      && cardHides_(g[0]).indexOf(p) === -1 && g.some(x => String(x[p]) !== String(g[0][p])));
    /* the fewest fields, in order, that make every name in the group its own. because: should.now (fewest things) */
    const say = (x, n) => [h].concat(ps.slice(0, n).map(p => fieldPart_(p)(x, null, x.kind)).filter(Boolean).map(b => b.text)).join(' · ');
    let n = 1; while (n < ps.length && new Set(g.map(x => say(x, n))).size < g.length) n++;
    if (ps.length) g.forEach(x => out.set(x, say(x, n))); });
  return out; };
/* THE FACE: its heading (a twin's named further), and its times. because: should.word (each word in one sense only: a thing's own word) */
const cardFace_ = (x, same, hide) => { const t = cardTimes_(x.kind).length ? cardNext_(x) : [], h = cardHead_(x);
  let head = (h === 'id' ? '' : x[h]) || (x.learner ? lessonHeading_(x.learner, x.subject) : '') || kindSay_(x); /* a lesson sent without its heading is headed as the backend heads it (shared-names.js). because: persons */ /* an id is never a heading: it means nothing to a person. because: persons */
  if (same && (same.indexOf(h) !== -1 || !x[h])) { const d = Object.keys(x).filter(p => same.indexOf(p) === -1 && [].concat(hide || []).indexOf(p) === -1)
    .map(p => fieldPart_(p)(x, null, x.kind)).filter(Boolean).sort((a, b) => a.text.length - b.text.length)[0]; if (d) head = d.text; } /* because: word:notice (a person can notice only a few things at once) */
  if (CARD_TWINS_.has(x)) head = CARD_TWINS_.get(x); /* because: should.word (each word in one sense only: a thing's own word) */
  return { head, when: t.map(cardWhen_) }; };
const cardRest_ = (x, hide, same) => { const timed = cardTimes_(x.kind), off = [].concat(hide, same || [], cardHead_(x), timed.length ? timed.concat(cardRule_(x.kind)) : []);
  return Object.keys(x).filter(p => off.indexOf(p) === -1).flatMap(p => fieldParts_(p, x, x.kind)); };
/* the keeper's settled way (data/settings/settings.json choices): choices:order. because: keeper */
