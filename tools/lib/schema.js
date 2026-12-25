/* @family. — tools/lib/schema.js THE ONE SCHEMA, READ-ONLY VALIDATOR (docs/schema-plan.md step 2). Loads data/settings/schema.json and checks
   one task or person row against it: every field declared once with its type (minutes, money, datetime, text, url/file, ref, list, word from a
   master list, repeat, entry, object), the required core fields, and allowed values. It never changes a row; it only says what is wrong:
   validate(row, kind) -> [{ field, rule, value }]. Field names are read as the schema's snake_case (madeBy -> made_by).
   Rules: unknown (a field the schema does not declare), type, required, allowed (a word not in its master list), empty (a declared field
   stored as "" or null: absent would do), min, pattern. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const { colName: snake, libTitle } = require('./names.js'); /* the one field<->column rule (js/shared-names.js) */

function load(over) {
  const S = over || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'));
  const lists = {};
  const DL = require('./derived-lists.js').lists(S);
  Object.keys(S.lists || {}).filter(k => k !== '_about').forEach(k => {
    const L = DL[k];
    if (Array.isArray(L)) lists[k] = new Set(L);
    else if (L && L.source === 'data/settings/settings.json#subjectsRegister') {
      try { lists[k] = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).subjectsRegister.value.subjects || {}).map(s => s.toLowerCase())); } catch (e) { lists[k] = null; }
    } else if (L && L.source === 'data/settings/settings.json#iscedLevels') {
      /* a level is '<isced>:<stage>', an isced number, or a stage word (any country), or a register level name */
      try {
        const I = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).iscedLevels.value, set = new Set(Object.keys(I.levels || {}));
        Object.keys(I.stages || {}).forEach(c => I.stages[c].forEach(s => { set.add(s.stage.toLowerCase()); set.add(s.isced + ':' + s.stage.toLowerCase()); }));
        try { const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).subjectsRegister.value.subjects || {};
          Object.keys(R).forEach(s => (R[s].levels || []).forEach(l => set.add(l.toLowerCase()))); } catch (e) { /* register absent: stages only */ }
        lists[k] = set;
      } catch (e) { lists[k] = null; }
    } else lists[k] = null; /* open list (category: derived from use) */
  });
  const kinds = {};
  Object.keys(S.kinds).forEach(k => { const K = S.kinds[k], base = K.is ? S.kinds[K.is] : null;
    kinds[k] = Object.assign({}, base ? base.details : {}, K.details); });
  return { S, lists, kinds, idRe: new RegExp(S.types.id.pattern), urlRe: new RegExp(S.types.url.pattern) };
}

const ISO = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const num = v => typeof v === 'number' && isFinite(v);

/* ONE VALUE against one field spec; pushes faults with the given field path. */
function checkValue(M, spec, v, field, out) {
  const t = typeof spec === 'string' ? spec : spec.type, bad = (rule) => out.push({ detail: field, rule, value: v });
  if (v === '' || v == null) return bad('empty');
  switch (t) {
    case 'id': if (typeof v !== 'string') return bad('type'); if (!M.idRe.test(v)) bad('pattern'); return;
    case 'text': case 'notes': if (typeof v !== 'string') bad('type'); return;
    case 'number': if (!num(v)) return bad('type'); if (spec.min != null && v < spec.min) bad('min'); return;
    case 'minutes': if (!num(v) || v % 1) return bad('type'); if (v < 0) bad('min'); return;
    case 'money': if (!num(v)) return bad('type'); if (Math.abs(v * 100 - Math.round(v * 100)) > 1e-6) bad('pattern'); return;
    case 'datetime': if (typeof v !== 'string' || !ISO.test(v)) bad('type'); return;
    case 'date': if (typeof v !== 'string' || v.length !== 10 || !ISO.test(v)) bad('type'); return;
    case 'bool': if (typeof v !== 'boolean') bad('type'); return;
    case 'url': if (typeof v !== 'string') return bad('type'); if (!M.urlRe.test(v)) bad('pattern'); return;
    case 'file': if (typeof v !== 'string' || /\s/.test(v)) bad('type'); return;
    case 'ref':
      if (typeof v !== 'string') return bad('type');
      if (spec.also && spec.also.indexOf(v) !== -1) return;
      if (!(M.idRe.test(v) || /^\$[a-z]+$/.test(v))) bad('pattern'); return;
    case 'word': {
      if (typeof v !== 'string' || !v.trim()) return bad('type');
      const L = spec.from ? M.lists[spec.from] : spec.values ? new Set(namedValues_(spec.values)) : null;
      if (L && !L.has(v.toLowerCase())) bad('allowed'); return; }
    case 'list':
      if (!Array.isArray(v)) return bad('type');
      v.forEach(x => checkValue(M, Object.assign({}, spec, { type: spec.of }), x, field + '[]', out)); return;
    case 'object':
      if (!v || typeof v !== 'object' || Array.isArray(v)) return bad('type');
      if (spec.details) Object.keys(v).forEach(k => spec.details[k] ? checkValue(M, spec.details[k], v[k], field + '.' + k, out) : out.push({ detail: field + '.' + k, rule: 'unknown', value: v[k] }));
      else Object.keys(v).forEach(k => { if (spec.keys && spec.keys.indexOf(k) === -1) out.push({ detail: field + '.' + k, rule: 'unknown', value: v[k] });
        else if (spec.of) checkValue(M, spec.of, v[k], field + '.' + k, out); });
      return;
    case 'repeat': case 'entry': {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return bad('type');
      const F = M.S.types[t].details;
      Object.keys(v).forEach(k => F[k] ? checkValue(M, F[k], v[k], field + '.' + k, out) : out.push({ detail: field + '.' + k, rule: 'unknown', value: v[k] }));
      if (t === 'repeat' && (v.every == null || v.unit == null)) bad('required');
      return; }
    default: bad('type');
  }
}

/* ONE ROW (a plain object of fields) as a task or person. */
function validate(M, row, kind) {
  const F = M.kinds[kind || 'task'], out = [], seen = {};
  if (!F) return [{ detail: '(kind)', rule: 'unknown', value: kind }];
  Object.keys(row).forEach(k0 => { const k = snake(k0); seen[k] = 1;
    if (!F[k]) return out.push({ detail: k, rule: 'unknown', value: row[k0] });
    checkValue(M, F[k], row[k0], k, out); });
  Object.keys(F).forEach(k => { if (F[k].required && !seen[k]) out.push({ detail: k, rule: 'required', value: undefined }); });
  return out;
}

/* A LEDGER `things` ROW [id, kind, words, goal, set, time, fields] as the plain object the schema reads: id, title (fields.title or the
   words cell), when (fields.when or the time cell), the rest from the fields json. Not a task/person row: null. */
function ledgerRow(r) {
  const kind = r[1]; if (kind !== 'task' && kind !== 'person') return null;
  let f = {}; try { f = JSON.parse(r[6] || '{}') || {}; } catch (e) { f = { '(fields)': r[6] }; }
  const o = Object.assign({ id: r[0] }, f);
  if (o.title == null && r[2]) { let w = r[2]; try { w = JSON.parse(w); } catch (e) { /* plain text */ } o.title = w; }
  if ((o.title == null || o.title === '') && o.content) o.title = libTitle(o.content, (o.activity || 'item') + ' ' + o.id); /* a library item: its title derived, once (js/shared-names.js) */
  if (o.when == null && r[5]) { let w = r[5]; try { w = JSON.parse(w); } catch (e) { /* plain text */ } if (w !== '') o.when = w; }
  return { kind, row: o };
}

/* COUNTS by field and rule over many rows, with up to `n` anonymised examples each (shape only: letters a, digits 9). */
const shape = v => v === undefined ? '(absent)' : JSON.stringify(v).replace(/[A-Za-z]/g, 'a').replace(/[0-9]/g, '9').slice(0, 40);
function tally(M, rows, n) {
  const by = {}; let bad = 0;
  rows.forEach(({ kind, row }) => { const f = validate(M, row, kind); if (f.length) bad++;
    f.forEach(x => { const k = kind + '\t' + x.detail.replace(/\[\]/g, '[]') + '\t' + x.rule, e = by[k] || (by[k] = { n: 0, ex: [] }); e.n++;
      const s = shape(x.value); if (e.ex.length < (n || 3) && e.ex.indexOf(s) === -1) e.ex.push(s); }); });
  return { rows: rows.length, bad, by };
}
function total(t) { return Object.keys(t.by).reduce((n, k) => n + t.by[k].n, 0); }

/* THE FIELDS THAT HOLD SEVERAL VALUES (type `list`), over the given kinds (all when none): the one statement of which details are lists. A list
   is an array end to end (library build, Ledger, site); no reader splits a string at commas (tools/checks/real-lists.js). */
function listFields(M, kinds) {
  const m = M || load(), out = new Set();
  (kinds || Object.keys(m.kinds)).forEach(k => Object.keys(m.kinds[k] || {}).forEach(f => { const sp = m.kinds[k][f]; if ((typeof sp === 'string' ? sp : sp.type) === 'list') out.add(f); }));
  return [...out].sort();
}

/* A FIELD'S FORM TYPE, DERIVED (step 3b, 13 Dec): the site's form words (js/view.js detailsOf_: text, number, when, titles, repeat, object,
   flag, date) from the schema's one type, so kinds.json `list.details` never restates a declared field's type: a list is titles (tags), money a
   number in GBP, minutes a number, a datetime a when; the rest text. formOf(spec) -> { type, unit? }. */
const FORM_ = { list: 'titles', money: 'number', minutes: 'number', number: 'number', datetime: 'when', date: 'date', repeat: 'repeat', object: 'object', bool: 'flag' };
function formOf(spec) { const t = typeof spec === 'string' ? spec : spec.type, o = { type: FORM_[t] || 'text' }; if (t === 'money') o.unit = 'GBP'; return o; }
/* EACH KIND'S `list.details` WITH ITS TYPES FROM THE SCHEMA: an entry naming a field the schema declares (by its column name) takes the derived
   type (and unit) unless it says its own (an override, counted by tools/checks/schema.js). Returns how many entries took a type. */
function formFields(kinds, M) {
  const F = (M || load()).kinds.task; let n = 0;
  Object.values(kinds || {}).forEach(K => ((K && K.list && Array.isArray(K.list.details)) ? K.list.details : []).forEach(d => {
    const sp = d && F[snake(d.f)]; if (!sp || d.type !== undefined) return; Object.assign(d, formOf(sp)); n++; }));
  return n;
}

/* WHO EACH KIND IS FOR, FROM THE SCHEMA ALONE (docs/schema-plan.md step 5): data/settings/schema.json `sees.audience` laid on kinds.json as
   it is read (tools/lib/kinds-src.js): a kind's or activity's `audience`, a stored kind's `see.who` (seeWhoOf: the words the site and backend
   read, taskMaySee_). kinds.json never says either (tools/checks/schema.js). */
const AUDIENCE_WORDS = { self: 'self', parent: 'family', tutor: 'staff', signedIn: 'signedIn', anyone: 'anyone', guest: 'anyone', owner: 'owner' };
function seeWhoOf(aud, at) {
  const w = (aud || []).map(a => { if (!AUDIENCE_WORDS[a]) throw new Error((at || '') + ': audience "' + a + '" is not one of ' + Object.keys(AUDIENCE_WORDS).join(', ')); return AUDIENCE_WORDS[a]; });
  if (w.indexOf('owner') !== -1) return 'owner';
  if (w.indexOf('anyone') !== -1) return 'anyone';
  if (w.indexOf('signedIn') !== -1) return 'signedIn';
  return w.concat('admin').join(', ');
}
/* A STEP DECLARED ON ITS FIELD (schema.json `find`): laid on kinds.json as it is read, a task field's among the site's facets (everything is a
   task: every record may carry it), another kind's among that kind's, so every reader (the Finder, the field rules, the audiences) sees one list. */
function findInto(j, S) {
  const K = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).kinds) || {};
  Object.keys(K).forEach(k => Object.entries(K[k].details || {}).filter(([, d]) => d && d.find).forEach(([fd, d]) => {
    const f = Object.assign({ detail: fd }, typeof d.find === 'object' ? d.find : {});
    if (k === 'task') { j.site = j.site || {}; (j.site.facets = j.site.facets || []).push(f); return; }
    const T = (j.kinds || {})[k]; if (!T) throw new Error('schema.json ' + k + ' declares a step, no such kind'); (T.facets = T.facets || []).push(f); }));
  return j;
}
function audienceInto(j, S) {
  const SS = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).sees || {}), P = SS.public || {}, A0 = SS.audience || {};
  /* SHARED WITH EVERYONE (sees.public) is the audience anyone, said once there. */
  const A = { kinds: Object.assign({}, A0.kinds, Object.fromEntries((P.kinds || []).map(k => [k, ['anyone']]))), stored: Object.assign({}, A0.stored, Object.fromEntries((P.stored || []).map(k => [k, ['anyone']]))), details: A0.details };
  Object.keys(A.kinds || {}).forEach(k => { const K = (j.kinds || {})[k] || (j.activities || {})[k]; if (!K) throw new Error('schema.json sees.audience.kinds names ' + k + ', no kind or activity'); K.audience = A.kinds[k].slice(); });
  Object.keys(A.stored || {}).forEach(k => { const K = (j.stored || {})[k]; if (!K) throw new Error('schema.json sees.audience.stored names ' + k + ', no stored kind'); K.see = Object.assign({ who: seeWhoOf(A.stored[k], k) }, K.see || {}); });
  const facets = [].concat(((j.site || {}).facets) || [], ...Object.values(j.kinds || {}).map(K => (K && K.facets) || []), ...Object.values(j.activities || {}).map(K => (K && K.facets) || []));
  Object.keys(A.details || {}).forEach(f => { const on = facets.filter(x => x && x.detail === f); if (!on.length) throw new Error('schema.json sees.audience.details names ' + f + ', no facet'); on.forEach(x => { x.audience = A.details[f].slice(); }); });
  return j;
}
/* WHO MAY POST EACH ACTION OR ITEM DOOR, FROM THE SCHEMA ALONE (step 5): data/settings/schema.json can.posts laid on kinds.json as it is read:
   an action's, an item door's or a verb's `roles`. kinds.json never says it (tools/checks/schema.js). */
function canInto(j, S) {
  const C = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).can || {}).posts || {}, P = j.posts || {};
  Object.keys(C).filter(r => r !== '_about').forEach(role => C[role].forEach(name => {
    const on = [];
    if (name.indexOf(':') === -1) on.push(...(P.actions || []).filter(a => a && a.name === name));
    else { const [k, v] = name.split(':'); if ((P.items || {})[name]) on.push(P.items[name]); const K = (j.kinds || {})[k] || (j.activities || {})[k]; if (K && K.verbs && K.verbs[v]) on.push(K.verbs[v]); }
    if (!on.length) throw new Error('schema.json can.posts names ' + name + ', no action, item door or verb');
    on.forEach(x => { x.roles = role; });
  }));
  return j;
}

/* A FIELD'S OWN FORM IS THE SCHEMA'S (kind is just a detail, 13 Dec): a kind's own schema field that carries a form part (label, def, chars,
   max, step, or a word's `values`) is laid on as the kind's declared field ({ label, options, def, chars, min, max, step, say }), the shape
   the generic save (items.gs taskSave_), askProps_, travelModeDetail_ and notifyCellOn_ read; kinds.json no longer says it kind by kind. */
const FORM_PARTS_ = ['label', 'def', 'chars', 'max', 'step'];
/* A WORD'S VALUES NAMED BY A LIST, NOT COPIED (owner, 22 Dec): "languages" is English and every language settings.json words.languages has. */
const namedValues_ = v => v === 'languages' ? ['en'].concat(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).words.value.languages || []) : v;
function fieldsInto(j, S) {
  const SK = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).kinds) || {};
  Object.keys(SK).forEach(k => { const own = SK[k].details || {}, K = (j.kinds || {})[k]; if (!K) return;
    Object.keys(own).forEach(f => { const v = own[f]; if (!v || typeof v !== 'object' || !(FORM_PARTS_.some(p => v[p] !== undefined) || (v.type === 'word' && Array.isArray(namedValues_(v.values))))) return;
      const o = {}; Object.keys(v).filter(p => p !== 'type' && p !== 'show').forEach(p => { o[p === 'values' ? 'options' : p] = p === 'values' ? namedValues_(v[p]) : v[p]; });
      K.details = Object.assign(K.details || {}, { [f]: o }); }); });
  return j;
}
/* WHICH OF A KIND'S FIELDS A VIEWER MAY BE SENT IS THE SCHEMA'S (13 Dec): a kind's own schema fields marked `show`, in the schema's order, laid on
   as its sheet's `show` (backend items.gs reads it by indexOf); kinds.json no longer lists them. */
function showInto(j, S) {
  const SK = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).kinds) || {};
  Object.keys(SK).forEach(k => { const K = (j.kinds || {})[k], F = SK[k].details || {}, show = Object.keys(F).filter(f => F[f] && F[f].show === true);
    if (K && K.sheet && show.length) K.sheet.show = show; });
  return j;
}
/* A KIND'S ROW ID IS ITS NAME AND _id (owner, 9 Dec: kind is just a detail; schema.json `ids`): laid on as its sheet's `id` (person_id,
   task_id) where kinds.json does not say one, the column every reader (items.gs, the phone's rows) finds a row by. tools/checks/kind-derived.js */
function idInto(j, S) {
  const SS = S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')), SK = SS.kinds || {}, by = (SS.ids || {}).suffix;
  if (by) Object.keys(SK).forEach(k => { const K = (j.kinds || {})[k]; if (K && K.sheet && K.sheet.id == null) { const { tab, ...rest } = K.sheet; K.sheet = Object.assign(tab !== undefined ? { tab } : {}, { id: k + by }, rest); } }); /* in its place, after the tab, as it was written */
  return j;
}
/* A KIND'S STORED COLUMNS ARE ITS SCHEMA FIELDS MARKED `column`, in that order (owner, 9 Dec: kind is just a detail; was kinds.json task
   sheet.columns): laid on as its sheet's `columns`, the headers a new tab starts from (backend core.gs storeBase_). tools/checks/kind-derived.js */
function columnsInto(j, S) {
  const SK = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).kinds) || {};
  Object.keys(SK).forEach(k => { const K = (j.kinds || {})[k], F = SK[k].details || {}, cols = Object.keys(F).filter(f => F[f] && typeof F[f].column === 'number').sort((a, b) => F[a].column - F[b].column);
    if (K && K.sheet && !K.sheet.columns && cols.length) { const { tab, id, owner, ...rest } = K.sheet; K.sheet = Object.assign({}, tab !== undefined ? { tab } : {}, id !== undefined ? { id } : {}, owner !== undefined ? { owner } : {}, { columns: cols }, rest); } });
  return j;
}
/* A LIST'S OWN STORE AND NEEDS ARE THE KIND'S (owner, 9 Dec: kind is just a detail; was kinds.json task list.store, list.need): a list kind
   is kept in its sheet's tab (list.store.tab), and needs the schema's `required` fields (list.need). tools/checks/kind-derived.js */
function listInto(j, S) {
  const SK = ((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8'))).kinds) || {};
  Object.keys(SK).forEach(k => { const K = (j.kinds || {})[k], F = SK[k].details || {}; if (!K || !K.list) return;
    if (!K.list.store && K.sheet && K.sheet.tab) K.list.store = { tab: K.sheet.tab };
    /* A LIST'S FIELDS ARE THE SCHEMA'S (owner, 14 Dec: one schema; was kinds.json task list.details): each schema field with a `form` (its place `at`,
       its list name `f` when it differs from the column name, and what the form asks), in that order. */
    if (!K.list.details) { const fs2 = Object.keys(F).filter(f => F[f] && F[f].form).sort((a, b) => F[a].form.at - F[b].form.at); if (fs2.length) K.list.details = fs2.map(f => { const { at, f: name, ...rest } = F[f].form; return Object.assign({ f: name || f }, rest); }); }
    if (!K.list.need) { const need = Object.keys(F).filter(f => F[f] && F[f].required === true); if (need.length) K.list.need = need; } });
  return j;
}
module.exports = { listInto, columnsInto, idInto, findInto, showInto, fieldsInto, canInto, AUDIENCE_WORDS, seeWhoOf, audienceInto, formOf, formFields, listFields, load, validate, checkValue, ledgerRow, tally, total, shape, snake };
